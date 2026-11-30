package tsp_test

import (
	"context"
	"encoding/json"
	"errors"
	"os"
	"strings"
	"testing"
	"time"

	atsp "github.com/affinidi/affinidi-tsp-go"
	tt "github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/trusttasks"
	"github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/tsp"
)

// ── fixtures/tsp/envelopes.json ─────────────────────────────────────────────

type envelopeVectors struct {
	Encode []struct {
		Name       string          `json:"name"`
		Document   json.RawMessage `json:"document"`
		DeliveryID *string         `json:"deliveryId"`
		Envelope   string          `json:"envelope"`
	} `json:"encode"`
	DeliveryIDs []struct {
		DeliveryID string `json:"deliveryId"`
		Expect     string `json:"expect"`
	} `json:"deliveryIds"`
	Decode []struct {
		Name       string          `json:"name"`
		Payload    string          `json:"payload"`
		Expect     string          `json:"expect"`
		Document   json.RawMessage `json:"document"`
		DeliveryID *string         `json:"deliveryId"`
	} `json:"decode"`
}

func loadEnvelopeVectors(t *testing.T) envelopeVectors {
	t.Helper()
	raw, err := os.ReadFile("../../fixtures/tsp/envelopes.json")
	if err != nil {
		t.Fatal(err)
	}
	var v envelopeVectors
	if err := json.Unmarshal(raw, &v); err != nil {
		t.Fatal(err)
	}
	if len(v.Encode) == 0 || len(v.DeliveryIDs) == 0 || len(v.Decode) == 0 {
		t.Fatal("empty vector set")
	}
	return v
}

func TestEnvelopeVectorsEncode(t *testing.T) {
	for _, c := range loadEnvelopeVectors(t).Encode {
		t.Run(c.Name, func(t *testing.T) {
			env, err := tsp.NewEnvelope(c.Document)
			if err != nil {
				t.Fatal(err)
			}
			if c.DeliveryID != nil {
				if env, err = env.WithDeliveryID(*c.DeliveryID); err != nil {
					t.Fatal(err)
				}
			}
			got, err := env.Bytes()
			if err != nil {
				t.Fatal(err)
			}
			// Member order is not significant: compare the parsed values.
			if !jsonEqual(got, json.RawMessage(c.Envelope)) {
				t.Fatalf("envelope:\n got %s\nwant %s", got, c.Envelope)
			}
		})
	}
}

func TestEnvelopeVectorsDeliveryIDs(t *testing.T) {
	env := tsp.EnvelopeFromDocument(rustTSP10Document)
	for _, c := range loadEnvelopeVectors(t).DeliveryIDs {
		got, err := env.WithDeliveryID(c.DeliveryID)
		switch c.Expect {
		case "ok":
			if err != nil || got.DeliveryID() != c.DeliveryID {
				t.Errorf("%d characters: %v", len([]rune(c.DeliveryID)), err)
			}
		case "invalidDeliveryId":
			var invalid *tsp.InvalidDeliveryIDError
			if !errors.As(err, &invalid) {
				t.Errorf("%d characters: err = %v, want InvalidDeliveryIDError", len([]rune(c.DeliveryID)), err)
			} else if invalid.Length != len([]rune(c.DeliveryID)) {
				t.Errorf("length = %d, want %d", invalid.Length, len([]rune(c.DeliveryID)))
			}
		default:
			t.Fatalf("unknown expect %q", c.Expect)
		}
	}
	if env.DeliveryID() != "" {
		t.Fatal("WithDeliveryID changed the envelope it was called on")
	}
}

func TestEnvelopeVectorsDecode(t *testing.T) {
	for _, c := range loadEnvelopeVectors(t).Decode {
		t.Run(c.Name, func(t *testing.T) {
			env, err := tsp.ParseEnvelope([]byte(c.Payload))
			switch c.Expect {
			case "ok":
				if err != nil {
					t.Fatal(err)
				}
				if !jsonEqual(env.Document(), c.Document) {
					t.Fatalf("document:\n got %s\nwant %s", env.Document(), c.Document)
				}
				want := ""
				if c.DeliveryID != nil {
					want = *c.DeliveryID
				}
				if env.DeliveryID() != want {
					t.Fatalf("delivery id = %q, want %q", env.DeliveryID(), want)
				}
			case "invalidBody":
				assertFailure(t, err, tsp.FailInvalidBody)
			case "wrongEnvelopeType":
				assertFailure(t, err, tsp.FailWrongEnvelopeType)
			default:
				t.Fatalf("unknown expect %q", c.Expect)
			}
		})
	}
}

// encoding/json matches member names case-insensitively, so it would read
// "Type" or "DOCUMENT" as the envelope's members. Every other binding reads
// exact names; a case variant of a binding member is refused.
func TestEnvelopeCaseVariantMembersAreInvalidBody(t *testing.T) {
	doc := string(rustTSP10Document)
	for _, payload := range []string{
		`{"Type":"` + tsp.EnvelopeType + `","document":` + doc + `}`,
		`{"type":"` + tsp.EnvelopeType + `","DOCUMENT":` + doc + `}`,
		`{"type":"x","TYPE":"` + tsp.EnvelopeType + `","document":` + doc + `}`,
		`{"type":"` + tsp.EnvelopeType + `","document":` + doc + `,"deliveryid":"dlv-1"}`,
	} {
		_, err := tsp.ParseEnvelope([]byte(payload))
		assertFailure(t, err, tsp.FailInvalidBody)
	}
}

// A Go-sealed envelope with a delivery id is read by the TSP layer as the
// binding's three-member object.
func TestPackEnvelopeSealsTheDeliveryID(t *testing.T) {
	alice, bob := identity(t, "did:example:alice"), identity(t, "did:example:bob")
	env, _ := tsp.NewEnvelope(echoDoc(defaultID, "hi", nil))
	env, err := env.WithDeliveryID("dlv-1")
	if err != nil {
		t.Fatal(err)
	}
	wire, err := tsp.PackEnvelope(env, alice, bob.Public())
	if err != nil {
		t.Fatal(err)
	}
	msg, err := atsp.Open(bob, alice.Public(), wire)
	if err != nil {
		t.Fatal(err)
	}
	var members map[string]json.RawMessage
	if err := json.Unmarshal(msg.Payload.(*atsp.SCS).Data, &members); err != nil {
		t.Fatal(err)
	}
	if len(members) != 3 || string(members["deliveryId"]) != `"dlv-1"` {
		t.Fatalf("envelope = %s", msg.Payload.(*atsp.SCS).Data)
	}
	u, err := tsp.UnpackTrustTask(wire, bob, alice.Public())
	if err != nil {
		t.Fatal(err)
	}
	if u.DeliveryID != "dlv-1" {
		t.Fatalf("delivery id = %q", u.DeliveryID)
	}
}

// ── delivery id through the consumer ────────────────────────────────────────

func (h harness) sealWithDeliveryID(t *testing.T, doc json.RawMessage, deliveryID string) []byte {
	t.Helper()
	env, err := tsp.NewEnvelope(doc)
	if err != nil {
		t.Fatal(err)
	}
	if deliveryID != "" {
		if env, err = env.WithDeliveryID(deliveryID); err != nil {
			t.Fatal(err)
		}
	}
	wire, err := tsp.PackEnvelope(env, h.alice, h.bob.Public())
	if err != nil {
		t.Fatal(err)
	}
	return wire
}

// The delivery id is surfaced beside the outcome and is no part of the item-11
// record: the same document under another delivery id is still a duplicate,
// whose receipt confirms the id it arrived with.
func TestConsumerDeliveryIDIsNotInThePipeline(t *testing.T) {
	h := newHarness(t)
	doc := echoDoc(defaultID, "hello", nil)
	first := h.receive(t, h.sealWithDeliveryID(t, doc, "dlv-1"))
	if first.Outcome.Kind != tt.OutcomeHandled || first.DeliveryID != "dlv-1" {
		t.Fatalf("first: %s, %q", first.Outcome.Kind, first.DeliveryID)
	}
	again := h.receive(t, h.sealWithDeliveryID(t, doc, "dlv-2"))
	if again.Outcome.Kind != tt.OutcomeDuplicate || again.DeliveryID != "dlv-2" {
		t.Fatalf("again: %s, %q", again.Outcome.Kind, again.DeliveryID)
	}
	if len(*h.calls) != 1 {
		t.Fatalf("handler ran %d times", len(*h.calls))
	}

	receipt := again.DeliveryReceipt("urn:uuid:00000000-0000-4000-8000-0000000000f2")
	if receipt == nil || receipt.Payload.Confirms != "dlv-2" || receipt.Type != tsp.ReceiptType ||
		*receipt.Issuer != h.bob.VID || *receipt.Recipient != h.alice.VID {
		t.Fatalf("receipt = %+v", receipt)
	}
	if _, err := time.Parse("2006-01-02T15:04:05Z", *receipt.IssuedAt); err != nil {
		t.Fatalf("issuedAt %q is not whole seconds in UTC", *receipt.IssuedAt)
	}
	// A receipt is sealed with PackTrustTask, which sets no delivery id.
	wire, err := tsp.PackTrustTask(receipt, h.bob, h.alice.Public())
	if err != nil {
		t.Fatal(err)
	}
	back, err := tsp.UnpackTrustTask(wire, h.alice, h.bob.Public())
	if err != nil || back.DeliveryID != "" || back.DeliveryReceipt("x") != nil {
		t.Fatalf("receipt round trip: %v, delivery id %q", err, back.DeliveryID)
	}

	none := h.receive(t, h.seal(t, echoDoc("urn:uuid:00000000-0000-4000-8000-000000000002", "x", nil)))
	if none.DeliveryID != "" || none.DeliveryReceipt("x") != nil {
		t.Fatal("a message without a delivery id built a receipt")
	}
}

func TestDeliveryReceiptClock(t *testing.T) {
	r := tsp.DeliveryReceipt("urn:uuid:r", "dlv", tsp.Transport{Local: "did:example:bob", Peer: "did:example:alice"},
		func() string { return "2026-06-01T12:00:30Z" })
	if r == nil || *r.IssuedAt != "2026-06-01T12:00:30Z" {
		t.Fatalf("receipt = %+v", r)
	}
	if tsp.DeliveryReceipt("urn:uuid:r", "dlv", tsp.Transport{Local: "did:example:bob"}, nil) != nil {
		t.Fatal("a receipt with no authenticated sender")
	}
}

// ── nested and routed carriage ──────────────────────────────────────────────

func TestNestedRoundTripThroughAnIntermediary(t *testing.T) {
	alice, bob, mediator := identity(t, "did:example:alice"), identity(t, "did:example:bob"), identity(t, "did:example:mediator")
	doc := echoDoc(defaultID, "nested", nil)
	env, _ := tsp.NewEnvelope(doc)
	env, _ = env.WithDeliveryID("dlv-nested")
	wire, err := tsp.PackEnvelopeNested(env, alice, bob.Public(), mediator.Public())
	if err != nil {
		t.Fatal(err)
	}
	// On the wire it is addressed to the intermediary, not bob.
	outer, err := atsp.Peek(wire)
	if err != nil || outer.Receiver != mediator.VID || outer.Sender != alice.VID {
		t.Fatalf("outer envelope = %+v, %v", outer, err)
	}
	if containsSub(wire, []byte("dlv-nested")) || containsSub(wire, []byte(bob.VID)) {
		t.Fatal("the inner message leaked through the outer layer")
	}
	// bob cannot open the outer layer; it is not his.
	_, err = tsp.UnpackTrustTask(wire, bob, alice.Public())
	assertFailure(t, err, tsp.FailNotForThisReceiver)
	// Nor is it a Trust Task to the intermediary: it only relays it.
	_, err = tsp.UnpackTrustTask(wire, mediator, alice.Public())
	assertFailure(t, err, tsp.FailNotFinalRecipient)

	// The intermediary opens its layer and forwards the inner Direct message.
	msg, err := atsp.Open(mediator, alice.Public(), wire)
	if err != nil {
		t.Fatal(err)
	}
	hop, ok := msg.Payload.(*atsp.HOP)
	if !ok || len(hop.Hops) != 0 {
		t.Fatalf("payload = %T %+v, want a nested HOP", msg.Payload, msg.Payload)
	}
	u, err := tsp.UnpackTrustTask(hop.Inner, bob, alice.Public())
	if err != nil {
		t.Fatal(err)
	}
	if !jsonEqual(u.Document, doc) || u.Transport.Peer != alice.VID || u.Transport.Local != bob.VID || u.DeliveryID != "dlv-nested" {
		t.Fatalf("unpacked = %+v", u)
	}

	// PackTrustTaskNested is the same without a delivery id.
	wire, err = tsp.PackTrustTaskNested(doc, alice, bob.Public(), mediator.Public())
	if err != nil {
		t.Fatal(err)
	}
	msg, err = atsp.Open(mediator, alice.Public(), wire)
	if err != nil {
		t.Fatal(err)
	}
	if u, err = tsp.UnpackTrustTask(msg.Payload.(*atsp.HOP).Inner, bob, alice.Public()); err != nil || u.DeliveryID != "" {
		t.Fatalf("nested without a delivery id: %v %+v", err, u)
	}
}

func TestRoutedRoundTripThroughARelay(t *testing.T) {
	alice, bob, relay := identity(t, "did:example:alice"), identity(t, "did:example:bob"), identity(t, "did:example:relay")
	doc := echoDoc(defaultID, "routed", nil)
	wire, err := tsp.PackTrustTaskRouted(doc, alice, bob.Public(), relay.Public(), []string{bob.VID})
	if err != nil {
		t.Fatal(err)
	}
	outer, err := atsp.Peek(wire)
	if err != nil || outer.Receiver != relay.VID {
		t.Fatalf("outer envelope = %+v, %v", outer, err)
	}
	msg, err := atsp.Open(relay, alice.Public(), wire)
	if err != nil {
		t.Fatal(err)
	}
	hop, ok := msg.Payload.(*atsp.HOP)
	if !ok || len(hop.Hops) != 1 || hop.Hops[0] != bob.VID {
		t.Fatalf("payload = %T %+v, want a HOP routed to bob", msg.Payload, msg.Payload)
	}
	// The consumer opens the innermost Direct message as a direct one.
	h := harness{alice: alice, bob: bob, consumer: tsp.NewConsumer(bob), calls: &[]string{}}
	h.consumer.Now = func() time.Time { return fixedNow }
	r := h.receive(t, hop.Inner)
	if r.Outcome.Kind != tt.OutcomeHandled || r.Transport.Peer != alice.VID {
		t.Fatalf("outcome = %s, transport %+v", r.Outcome.Kind, r.Transport)
	}

	env, _ := tsp.NewEnvelope(doc)
	env, _ = env.WithDeliveryID("dlv-routed")
	wire, err = tsp.PackEnvelopeRouted(env, alice, bob.Public(), relay.Public(), []string{bob.VID})
	if err != nil {
		t.Fatal(err)
	}
	msg, err = atsp.Open(relay, alice.Public(), wire)
	if err != nil {
		t.Fatal(err)
	}
	u, err := tsp.UnpackTrustTask(msg.Payload.(*atsp.HOP).Inner, bob, alice.Public())
	if err != nil || u.DeliveryID != "dlv-routed" {
		t.Fatalf("routed envelope: %v %+v", err, u)
	}

	if _, err := tsp.PackTrustTaskRouted(doc, alice, bob.Public(), relay.Public(), nil); err == nil {
		t.Fatal("a routed message with no onward route packed")
	}
	noKey := &atsp.Identity{VID: relay.VID, SigKeyType: atsp.SigKeyEd25519, SigningKey: relay.SigningKey}
	if _, err := tsp.PackTrustTaskNested(doc, alice, bob.Public(), noKey); err == nil {
		t.Fatal("nested to an intermediary with no encryption key packed")
	}
}

// ── allowlist and resolver ──────────────────────────────────────────────────

type countingResolver struct {
	inner atsp.VidResolver
	calls int
}

func (r *countingResolver) Resolve(ctx context.Context, vid string) (*atsp.Identity, error) {
	r.calls++
	return r.inner.Resolve(ctx, vid)
}

func TestConsumerAllowedSenders(t *testing.T) {
	h := newHarness(t)
	carol := identity(t, "did:example:carol")
	static, err := atsp.NewStaticResolver(h.alice.Public(), carol.Public())
	if err != nil {
		t.Fatal(err)
	}
	resolver := &countingResolver{inner: static}
	h.consumer.Resolver = resolver
	h.consumer.AllowedSenders = []string{h.alice.VID}

	handler := func(_ context.Context, d *tt.Document[echo], _ tt.ResolvedParties) (*tt.Document[echo], error) {
		*h.calls = append(*h.calls, d.Payload.Text)
		return tt.RespondWith[echo, echo](d, tsp.NewURNUUID(), echo{Text: "ok"}, nil), nil
	}

	// Allowed, resolved through the consumer's resolver.
	r, err := tsp.Receive(context.Background(), h.consumer, h.seal(t, echoDoc(defaultID, "hi", nil)), nil, echoSpec, decodeEcho, handler)
	if err != nil || r.Outcome.Kind != tt.OutcomeHandled {
		t.Fatalf("allowed sender: %v", err)
	}
	if resolver.calls != 1 {
		t.Fatalf("resolver calls = %d", resolver.calls)
	}

	// Not allowed: refused before resolution or the caller's identity is used.
	fromCarol, err := tsp.PackTrustTask(echoDoc("urn:uuid:00000000-0000-4000-8000-0000000000c1", "x", nil), carol, h.bob.Public())
	if err != nil {
		t.Fatal(err)
	}
	for _, sender := range []*atsp.Identity{nil, carol.Public()} {
		_, err = tsp.Receive(context.Background(), h.consumer, fromCarol, sender, echoSpec, decodeEcho, handler)
		assertFailure(t, err, tsp.FailSenderNotAllowed)
	}
	if resolver.calls != 1 || len(*h.calls) != 1 {
		t.Fatalf("resolver calls = %d, handler calls = %d", resolver.calls, len(*h.calls))
	}

	// Consume checks the authenticated sender of an already-unpacked message.
	u, err := tsp.UnpackTrustTask(fromCarol, h.bob, carol.Public())
	if err != nil {
		t.Fatal(err)
	}
	_, err = tsp.Consume(context.Background(), h.consumer, u, echoSpec, decodeEcho, handler)
	e := assertFailure(t, err, tsp.FailSenderNotAllowed)
	if e.Sender != carol.VID {
		t.Fatalf("sender = %q", e.Sender)
	}

	// A non-nil empty allowlist allows nobody.
	h.consumer.AllowedSenders = []string{}
	_, err = tsp.Receive(context.Background(), h.consumer, h.seal(t, echoDoc("urn:uuid:00000000-0000-4000-8000-0000000000c2", "x", nil)), h.alice.Public(), echoSpec, decodeEcho, handler)
	assertFailure(t, err, tsp.FailSenderNotAllowed)

	// A draft-version message is refused as such before the allowlist.
	_, err = tsp.Receive(context.Background(), h.consumer, mustHex(t, fixtureMessageNamed(t, "tsp-rev-3-affinidi-tsp-go").Wire), nil, echoSpec, decodeEcho, handler)
	assertFailure(t, err, tsp.FailUnsupportedTSPVersion)
}

func TestConsumerResolverFailure(t *testing.T) {
	h := newHarness(t)
	static, _ := atsp.NewStaticResolver()
	h.consumer.Resolver = static
	_, err := tsp.Receive(context.Background(), h.consumer, h.seal(t, echoDoc(defaultID, "hi", nil)), nil, echoSpec, decodeEcho,
		func(context.Context, *tt.Document[echo], tt.ResolvedParties) (*tt.Document[echo], error) {
			t.Fatal("handler ran for an unresolved sender")
			return nil, nil
		})
	e := assertFailure(t, err, tsp.FailNotForThisReceiver)
	if !strings.Contains(e.Detail, h.alice.VID) {
		t.Fatalf("detail = %q", e.Detail)
	}
	// No resolver and no sender: nothing to open the message with.
	h.consumer.Resolver = nil
	_, err = tsp.Receive(context.Background(), h.consumer, h.seal(t, echoDoc(defaultID, "hi", nil)), nil, echoSpec, decodeEcho,
		func(context.Context, *tt.Document[echo], tt.ResolvedParties) (*tt.Document[echo], error) {
			return nil, nil
		})
	assertFailure(t, err, tsp.FailNotForThisReceiver)
}

// ── core options carried through ────────────────────────────────────────────

func TestConsumerRecognizedExtensions(t *testing.T) {
	critical := func(m map[string]any) {
		m["payload"] = map[string]any{"text": "x", "ext": map[string]any{"org.example.a": 1}, "extCritical": []string{"org.example.a"}}
	}
	h := newHarness(t)
	if code := codeOf(t, h.receive(t, h.seal(t, echoDoc(defaultID, "x", critical)))); code != "unsupportedExtension" {
		t.Fatalf("unrecognized: code = %q", code)
	}
	h = newHarness(t)
	h.consumer.RecognizedExtensions = []string{"org.example.a"}
	if r := h.receive(t, h.seal(t, echoDoc(defaultID, "x", critical))); r.Outcome.Kind != tt.OutcomeHandled {
		t.Fatalf("recognized: outcome = %s, reply %s", r.Outcome.Kind, r.Reply)
	}
}

// trusttasks.DeliveryFrom reaches a handler run through Receive: a withheld
// response is not recorded, and the duplicate is handed back as a re-delivery.
func TestConsumerWithheldResponse(t *testing.T) {
	h := newHarness(t)
	var redeliveries []bool
	handler := func(ctx context.Context, d *tt.Document[echo], _ tt.ResolvedParties) (*tt.Document[echo], error) {
		delivery := tt.DeliveryFrom(ctx)
		if delivery == nil {
			t.Fatal("no Delivery on the handler's context")
		}
		redeliveries = append(redeliveries, delivery.Redelivery())
		delivery.WithholdResponse()
		return tt.RespondWith[echo, echo](d, tsp.NewURNUUID(), echo{Text: "token"}, nil), nil
	}
	doc := echoDoc(defaultID, "grant", nil)
	for i := range 2 {
		r, err := tsp.Receive(context.Background(), h.consumer, h.seal(t, doc), h.alice.Public(), echoSpec, decodeEcho, handler)
		if err != nil {
			t.Fatal(err)
		}
		if r.Outcome.Kind != tt.OutcomeHandled || r.Reply == nil {
			t.Fatalf("delivery %d: outcome = %s", i, r.Outcome.Kind)
		}
	}
	if len(redeliveries) != 2 || redeliveries[0] || !redeliveries[1] {
		t.Fatalf("redeliveries = %v, want [false true]", redeliveries)
	}
}
