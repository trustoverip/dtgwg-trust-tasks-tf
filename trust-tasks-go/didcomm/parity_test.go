package didcomm

import (
	"context"
	"encoding/json"
	"os"
	"regexp"
	"strings"
	"testing"
	"time"

	tt "github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/trusttasks"
)

// ── Shared vectors: fixtures/didcomm/messages.json ─────────────────────────

type vectorParty struct {
	DID           string `json:"did"`
	Kid           string `json:"kid"`
	X25519Private string `json:"x25519Private"`
	X25519Public  string `json:"x25519Public"`
}

type vectorMessage struct {
	Name       string          `json:"name"`
	Sender     vectorParty     `json:"sender"`
	Recipient  vectorParty     `json:"recipient"`
	JWE        string          `json:"jwe"`
	Expect     string          `json:"expect"`
	Plaintext  string          `json:"plaintext"`
	Document   json.RawMessage `json:"document"`
	DeliveryID *string         `json:"deliveryId"`
	Thid       *string         `json:"thid"`
	Pthid      *string         `json:"pthid"`
	Receipt    json.RawMessage `json:"receipt"`
}

type vectorFile struct {
	Now      string          `json:"now"`
	Messages []vectorMessage `json:"messages"`
}

func loadVectors(t *testing.T) vectorFile {
	t.Helper()
	raw, err := os.ReadFile("../../fixtures/didcomm/messages.json")
	if err != nil {
		t.Fatal(err)
	}
	var f vectorFile
	if err := json.Unmarshal(raw, &f); err != nil {
		t.Fatal(err)
	}
	if len(f.Messages) == 0 {
		t.Fatal("no vectors")
	}
	return f
}

func (m vectorMessage) parties(t *testing.T) (*Identity, ResolveSender) {
	t.Helper()
	recipient, err := NewIdentity(m.Recipient.DID, m.Recipient.Kid, mustHex(t, m.Recipient.X25519Private))
	if err != nil {
		t.Fatal(err)
	}
	return recipient, func(did string) (*PeerKey, error) {
		if did != m.Sender.DID {
			return nil, errUnknownSender(did)
		}
		return NewPeerKey(m.Sender.Kid, mustHex(t, m.Sender.X25519Public))
	}
}

func optional(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func sameOptional(t *testing.T, what string, got string, want *string) {
	t.Helper()
	if g := optional(got); (g == nil) != (want == nil) || (g != nil && *g != *want) {
		t.Errorf("%s = %q, want %v", what, got, want)
	}
}

var wholeSecondsUTC = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$`)

// checkReceipt compares a built receipt with the vector's: type, issuer,
// recipient and payload; its id and issuedAt are the consumer's own.
func checkReceipt(t *testing.T, got, want json.RawMessage) {
	t.Helper()
	if string(want) == "null" || len(want) == 0 {
		if got != nil {
			t.Errorf("receipt = %s, want none", got)
		}
		return
	}
	if got == nil {
		t.Fatal("no receipt built")
	}
	var g map[string]json.RawMessage
	if err := json.Unmarshal(got, &g); err != nil {
		t.Fatal(err)
	}
	var w map[string]json.RawMessage
	if err := json.Unmarshal(want, &w); err != nil {
		t.Fatal(err)
	}
	for _, member := range []string{"type", "issuer", "recipient", "payload"} {
		if !jsonEqual(g[member], w[member]) {
			t.Errorf("receipt %s = %s, want %s", member, g[member], w[member])
		}
	}
	var issuedAt string
	if err := json.Unmarshal(g["issuedAt"], &issuedAt); err != nil || !wholeSecondsUTC.MatchString(issuedAt) {
		t.Errorf("receipt issuedAt = %s, want whole seconds", g["issuedAt"])
	}
	if _, has := g[DeliveryIDHeader]; has {
		t.Error("a receipt carries no delivery id")
	}
	if _, has := g["deliveryId"]; has {
		t.Error("a receipt carries no delivery id")
	}
}

func TestSharedVectorsOpen(t *testing.T) {
	vectors := loadVectors(t)
	now, err := time.Parse(time.RFC3339, vectors.Now)
	if err != nil {
		t.Fatal(err)
	}
	for _, m := range vectors.Messages {
		t.Run(m.Name, func(t *testing.T) {
			if m.Expect != "open" {
				t.Fatalf("expect %q: this test opens every vector", m.Expect)
			}
			recipient, resolve := m.parties(t)

			unpacked, err := UnpackTrustTask([]byte(m.JWE), recipient, resolve)
			if err != nil {
				t.Fatalf("open: %v", err)
			}
			if unpacked.Transport.Peer != m.Sender.DID || unpacked.Transport.Local != m.Recipient.DID {
				t.Errorf("transport = %+v", unpacked.Transport)
			}
			if !jsonEqual(unpacked.Document, m.Document) {
				t.Errorf("document = %s, want %s", unpacked.Document, m.Document)
			}
			sameOptional(t, "deliveryId", unpacked.DeliveryID, m.DeliveryID)
			sameOptional(t, "thid", unpacked.Thid, m.Thid)
			sameOptional(t, "pthid", unpacked.Pthid, m.Pthid)
			checkReceipt(t, unpacked.DeliveryReceipt(NewMessageID()), m.Receipt)

			// The sender authenticates as sender.kid: an allowlist naming it opens
			// the message, one that does not refuses it.
			if _, err := UnpackTrustTaskFrom([]byte(m.JWE), recipient, NewSenderAllowlist(m.Sender.DID), resolve); err != nil {
				t.Errorf("allowlisted open: %v", err)
			}
			_, err = UnpackTrustTaskFrom([]byte(m.JWE), recipient, NewSenderAllowlist("did:example:mallory"), resolve)
			assertFailure(t, err, FailSenderNotAllowed)

			// And through the consumer at the vector's instant: the document is
			// handled, and the delivery id is beside it, not inside it.
			c := NewConsumer(recipient)
			c.Now = func() time.Time { return now }
			var seen []byte
			handler := func(_ context.Context, doc *tt.Document[echo], _ tt.ResolvedParties) (*tt.Document[echo], error) {
				seen, _ = json.Marshal(doc)
				return tt.RespondWith[echo, echo](doc, NewMessageID(), echo{Text: upper(doc.Payload.Text)}, nil), nil
			}
			got, err := Receive(context.Background(), c, []byte(m.JWE), resolve, echoSpec, decodeEcho, handler)
			if err != nil {
				t.Fatalf("receive: %v", err)
			}
			if got.Outcome.Kind != tt.OutcomeHandled {
				t.Fatalf("outcome = %s, reply = %s", got.Outcome.Kind, got.Reply)
			}
			sameOptional(t, "received deliveryId", got.DeliveryID, m.DeliveryID)
			checkReceipt(t, got.DeliveryReceipt(NewMessageID()), m.Receipt)
			if m.DeliveryID != nil && strings.Contains(string(seen), *m.DeliveryID) {
				t.Error("the delivery id reached the pipeline")
			}
		})
	}
}

// ── Unqualified sender kid ─────────────────────────────────────────────────

func TestUnqualifiedSenderKidIsRefused(t *testing.T) {
	for _, kid := range []string{"did:example:alice", "#key-1"} {
		t.Run(kid, func(t *testing.T) {
			alice, alicePub := party(t, "did:example:alice")
			bob, bobPub := party(t, "did:example:bob")
			// The same key, named by a kid that is not a DID URL with a fragment.
			alice.Kid = kid
			wire, err := PackTrustTask(echoDoc(defaultID, "hello", nil), alice, bobPub)
			if err != nil {
				t.Fatal(err)
			}
			if got := AdvertisedSender(wire); got != "" {
				t.Errorf("AdvertisedSender = %q, want none", got)
			}
			resolved := false
			resolve := func(did string) (*PeerKey, error) {
				resolved = true
				return alicePub, nil
			}
			_, err = UnpackTrustTask(wire, bob, resolve)
			assertFailure(t, err, FailUnqualifiedSenderKid)
			_, err = UnpackTrustTaskFrom(wire, bob, NewSenderAllowlist(kid, "did:example:alice"), resolve)
			assertFailure(t, err, FailUnqualifiedSenderKid)
			if resolved {
				t.Error("an unqualified skid was resolved")
			}
		})
	}
}

// ── Sender allowlist ───────────────────────────────────────────────────────

func TestAllowedSendersRefusesBeforeResolving(t *testing.T) {
	h := newHarness(t)
	resolved := 0
	resolve := func(did string) (*PeerKey, error) {
		resolved++
		return h.resolve(did)
	}
	wire := h.seal(t, echoDoc(defaultID, "hello", nil))
	handler := func(_ context.Context, doc *tt.Document[echo], _ tt.ResolvedParties) (*tt.Document[echo], error) {
		return tt.RespondWith[echo, echo](doc, NewMessageID(), echo{Text: "ok"}, nil), nil
	}

	for name, allowed := range map[string]*SenderAllowlist{
		"other sender": NewSenderAllowlist("did:example:carol"),
		"empty":        NewSenderAllowlist(),
	} {
		t.Run(name, func(t *testing.T) {
			h.consumer.AllowedSenders = allowed
			_, err := Receive(context.Background(), h.consumer, wire, resolve, echoSpec, decodeEcho, handler)
			assertFailure(t, err, FailSenderNotAllowed)
			if resolved != 0 {
				t.Fatal("an unlisted sender was resolved")
			}
		})
	}

	h.consumer.AllowedSenders = NewSenderAllowlist("did:example:carol").Allow(h.alice.DID)
	got, err := Receive(context.Background(), h.consumer, wire, resolve, echoSpec, decodeEcho, handler)
	if err != nil {
		t.Fatal(err)
	}
	if got.Outcome.Kind != tt.OutcomeHandled || resolved != 1 {
		t.Fatalf("outcome = %s, resolved %d times", got.Outcome.Kind, resolved)
	}

	_, err = UnpackTrustTaskFrom(wire, h.bob, nil, resolve)
	assertFailure(t, err, FailSenderNotAllowed)
	if got := h.consumer.AllowedSenders.Allowed(); len(got) != 2 || got[0] != "did:example:alice" {
		t.Errorf("Allowed() = %v", got)
	}
}

// ── Case-folded members in the DIDComm plaintext ───────────────────────────

func TestPlaintextCaseFoldedMembersAreRefused(t *testing.T) {
	alice, alicePub := party(t, "did:example:alice")
	bob, bobPub := party(t, "did:example:bob")
	body := string(echoDoc(defaultID, "hello", nil))
	base := `"id":"m-1","type":"` + EnvelopeType + `","from":"did:example:alice","to":["did:example:bob"]`
	for name, plaintext := range map[string]string{
		"body twice":        `{` + base + `,"body":` + body + `,"Body":{}}`,
		"type twice":        `{` + base + `,"TYPE":"urn:other","body":` + body + `}`,
		"thid twice":        `{` + base + `,"thid":"a","Thid":"b","body":` + body + `}`,
		"nested attachment": `{` + base + `,"attachments":[{"id":"x","ID":"y"}],"body":` + body + `}`,
		"lone case variant": `{"id":"m-1","type":"` + EnvelopeType + `","FROM":"did:example:alice","body":` + body + `}`,
		"delivery id twice": `{` + base + `,"delivery_id":"a","Delivery_ID":"b","body":` + body + `}`,
		"lone variant thid": `{` + base + `,"THID":"a","body":` + body + `}`,
	} {
		t.Run(name, func(t *testing.T) {
			wire, err := packAuthcrypt([]byte(plaintext), alice.priv, alice.Kid, bobPub.pub, bob.Kid)
			if err != nil {
				t.Fatal(err)
			}
			_, err = UnpackTrustTask(wire, bob, resolverFor(alice.DID, alicePub))
			e := assertFailure(t, err, FailInvalidBody)
			if e.Sender != alice.Kid {
				t.Errorf("sender = %q", e.Sender)
			}
		})
	}

	// A pair inside the body is the document's: it reaches the core, which
	// answers it malformedRequest (TestConsumerCaseFoldedDuplicateMembers).
	plaintext := `{` + base + `,"body":` + string(echoDoc(defaultID, "x", func(m map[string]any) {
		m["payload"] = map[string]any{"text": "a", "Text": "b"}
	})) + `}`
	wire, err := packAuthcrypt([]byte(plaintext), alice.priv, alice.Kid, bobPub.pub, bob.Kid)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := UnpackTrustTask(wire, bob, resolverFor(alice.DID, alicePub)); err != nil {
		t.Fatalf("a body pair is the core's to answer: %v", err)
	}
}

// ── delivery_id (binding §2.1) ─────────────────────────────────────────────

func TestDeliveryIDRoundTrip(t *testing.T) {
	h := newHarness(t)
	doc := echoDoc(defaultID, "hello", func(m map[string]any) { m["threadId"] = "urn:uuid:thread" })
	wire, err := PackTrustTaskWith(doc, h.alice, h.bobPub, PackOptions{DeliveryID: "dlv-1"})
	if err != nil {
		t.Fatal(err)
	}
	unpacked, err := UnpackTrustTask(wire, h.bob, h.resolve)
	if err != nil {
		t.Fatal(err)
	}
	if unpacked.DeliveryID != "dlv-1" || unpacked.Thid != "urn:uuid:thread" {
		t.Fatalf("deliveryId = %q, thid = %q", unpacked.DeliveryID, unpacked.Thid)
	}
	if !jsonEqual(unpacked.Document, doc) {
		t.Fatal("the delivery id changed the document")
	}

	got := h.receive(t, wire)
	if got.Outcome.Kind != tt.OutcomeHandled || got.DeliveryID != "dlv-1" {
		t.Fatalf("outcome = %s, deliveryId = %q", got.Outcome.Kind, got.DeliveryID)
	}
	receipt := got.DeliveryReceipt("urn:uuid:receipt-1")
	var r tt.Document[map[string]string]
	if err := json.Unmarshal(receipt, &r); err != nil {
		t.Fatal(err)
	}
	if r.ID != "urn:uuid:receipt-1" || r.Type != ReceiptType || *r.Issuer != h.bob.DID || *r.Recipient != h.alice.DID ||
		r.Payload["confirms"] != "dlv-1" || !wholeSecondsUTC.MatchString(*r.IssuedAt) {
		t.Fatalf("receipt = %s", receipt)
	}

	// Without a delivery id there is nothing to confirm.
	plain := h.receive(t, h.seal(t, echoDoc("urn:uuid:other", "hello", nil)))
	if plain.DeliveryID != "" || plain.DeliveryReceipt("x") != nil {
		t.Fatalf("deliveryId = %q", plain.DeliveryID)
	}
}

func TestDeliveryIDBounds(t *testing.T) {
	h := newHarness(t)
	doc := echoDoc(defaultID, "hello", nil)
	// 256 characters is allowed however many bytes or UTF-16 units it takes.
	for _, ok := range []string{"x", strings.Repeat("😀", 256), strings.Repeat("é", 256)} {
		if err := CheckDeliveryID(ok); err != nil {
			t.Errorf("%d bytes: %v", len(ok), err)
		}
		wire, err := PackTrustTaskWith(doc, h.alice, h.bobPub, PackOptions{DeliveryID: ok})
		if err != nil {
			t.Fatal(err)
		}
		u, err := UnpackTrustTask(wire, h.bob, h.resolve)
		if err != nil || u.DeliveryID != ok {
			t.Errorf("round trip of %d bytes: %v", len(ok), err)
		}
	}
	for _, bad := range []string{strings.Repeat("x", 257), strings.Repeat("😀", 257), "\xff"} {
		if CheckDeliveryID(bad) == nil {
			t.Errorf("%d bytes allowed", len(bad))
		}
		if _, err := PackTrustTaskWith(doc, h.alice, h.bobPub, PackOptions{DeliveryID: bad}); err == nil {
			t.Errorf("packed a delivery id of %d bytes", len(bad))
		}
	}
	if CheckDeliveryID("") == nil {
		t.Error("an empty delivery id is allowed")
	}
	if _, err := DeliveryReceipt("r", "", Transport{}, nil); err == nil {
		t.Error("built a receipt for no delivery id")
	}
}

// An inbound delivery_id the binding does not allow is dropped, and the
// document still processes.
func TestInvalidInboundDeliveryIDIsDropped(t *testing.T) {
	for name, header := range map[string]string{
		"number":   `7`,
		"null":     `null`,
		"array":    `["dlv"]`,
		"empty":    `""`,
		"too long": `"` + strings.Repeat("x", 257) + `"`,
	} {
		t.Run(name, func(t *testing.T) {
			h := newHarness(t)
			plaintext := `{"id":"m-1","type":"` + EnvelopeType + `","from":"did:example:alice","to":["did:example:bob"],"delivery_id":` +
				header + `,"body":` + string(echoDoc(defaultID, "hello", nil)) + `}`
			wire, err := packAuthcrypt([]byte(plaintext), h.alice.priv, h.alice.Kid, h.bobPub.pub, h.bob.Kid)
			if err != nil {
				t.Fatal(err)
			}
			got := h.receive(t, wire)
			if got.Outcome.Kind != tt.OutcomeHandled {
				t.Fatalf("outcome = %s, reply = %s", got.Outcome.Kind, got.Reply)
			}
			if got.DeliveryID != "" || got.DeliveryReceipt("r") != nil {
				t.Fatalf("deliveryId = %q", got.DeliveryID)
			}
		})
	}
}

// The delivery id is not the replay key: the same document under another
// delivery id is still a duplicate, and still has a receipt to send.
func TestDeliveryIDIsNotTheReplayKey(t *testing.T) {
	h := newHarness(t)
	doc := echoDoc(defaultID, "hello", nil)
	first, _ := PackTrustTaskWith(doc, h.alice, h.bobPub, PackOptions{DeliveryID: "dlv-1"})
	second, _ := PackTrustTaskWith(doc, h.alice, h.bobPub, PackOptions{DeliveryID: "dlv-2"})
	if got := h.receive(t, first); got.Outcome.Kind != tt.OutcomeHandled {
		t.Fatalf("first = %s", got.Outcome.Kind)
	}
	got := h.receive(t, second)
	if got.Outcome.Kind != tt.OutcomeDuplicate {
		t.Fatalf("second = %s", got.Outcome.Kind)
	}
	if got.DeliveryID != "dlv-2" || got.DeliveryReceipt("r") == nil {
		t.Fatalf("deliveryId = %q", got.DeliveryID)
	}
	if len(*h.calls) != 1 {
		t.Fatalf("handler ran %d times", len(*h.calls))
	}
}

func TestPackReplyWithDeliveryID(t *testing.T) {
	h := newHarness(t)
	wire, err := PackReplyWith(h.alice, h.bobPub, echoDoc(defaultID, "hello", nil), PackOptions{DeliveryID: "dlv-r"})
	if err != nil {
		t.Fatal(err)
	}
	u, err := UnpackTrustTask(wire, h.bob, h.resolve)
	if err != nil || u.DeliveryID != "dlv-r" {
		t.Fatalf("deliveryId = %q, err = %v", u.DeliveryID, err)
	}
	if _, err := PackReplyWith(h.alice, h.bobPub, nil, PackOptions{}); err == nil {
		t.Fatal("packed an empty reply")
	}
}

// ── Withheld response (core v0.15.2), through Receive ─────────────────────

func TestWithheldResponseIsAnsweredAsARedelivery(t *testing.T) {
	h := newHarness(t)
	var redeliveries []bool
	handler := func(ctx context.Context, doc *tt.Document[echo], _ tt.ResolvedParties) (*tt.Document[echo], error) {
		delivery := tt.DeliveryFrom(ctx)
		redeliveries = append(redeliveries, delivery.Redelivery())
		delivery.WithholdResponse()
		return tt.RespondWith[echo, echo](doc, NewMessageID(), echo{Text: "token-" + NewMessageID()}, nil), nil
	}
	doc := echoDoc(defaultID, "grant", nil)
	var responses []string
	for range 2 {
		got, err := Receive(context.Background(), h.consumer, h.seal(t, doc), h.resolve, echoSpec, decodeEcho, handler)
		if err != nil {
			t.Fatal(err)
		}
		if got.Outcome.Kind != tt.OutcomeHandled {
			t.Fatalf("outcome = %s", got.Outcome.Kind)
		}
		responses = append(responses, got.Outcome.Response.Payload.Text)
	}
	if len(redeliveries) != 2 || redeliveries[0] || !redeliveries[1] {
		t.Fatalf("redeliveries = %v", redeliveries)
	}
	if responses[0] == responses[1] {
		t.Fatal("the redelivery was answered from the record")
	}
}

// ── Recognised ext namespaces (SPEC §4.5.2) ───────────────────────────────

func TestRecognizedExtensions(t *testing.T) {
	marked := func(m map[string]any) {
		m["payload"] = map[string]any{
			"text":        "hello",
			"ext":         map[string]any{"org.example.a": 1},
			"extCritical": []string{"org.example.a"},
		}
	}
	h := newHarness(t)
	got := h.receive(t, h.seal(t, echoDoc(defaultID, "hello", marked)))
	if code := codeOf(t, got); code != "unsupportedExtension" {
		t.Fatalf("code = %q", code)
	}
	if len(*h.calls) != 0 {
		t.Fatal("handler ran")
	}

	h = newHarness(t)
	h.consumer.RecognizedExtensions = []string{"org.example.a"}
	got = h.receive(t, h.seal(t, echoDoc(defaultID, "hello", marked)))
	if got.Outcome.Kind != tt.OutcomeHandled {
		t.Fatalf("outcome = %s, reply = %s", got.Outcome.Kind, got.Reply)
	}
}
