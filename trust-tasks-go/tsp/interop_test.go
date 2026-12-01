package tsp_test

import (
	"bytes"
	"context"
	"encoding/hex"
	"encoding/json"
	"os"
	"testing"
	"time"

	atsp "github.com/affinidi/affinidi-tsp-go"
	tt "github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/trusttasks"
	"github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/tsp"
)

// The shared TSP vectors, fixtures/tsp/messages.json (see its README): sealed
// TSP messages from other implementations, all from did:example:alice to
// did:example:bob with the parties' fixed keys. HPKE draws a fresh ephemeral
// key on every seal, so none is reproducible byte for byte; a TSP version move
// adds entries there rather than regenerating these.
const messagesFixture = "../../fixtures/tsp/messages.json"

type fixtureParty struct {
	Ed25519Seed   string `json:"ed25519Seed"`
	Ed25519Public string `json:"ed25519Public"`
	X25519Private string `json:"x25519Private"`
	X25519Public  string `json:"x25519Public"`
}

type fixtureMessage struct {
	Name           string          `json:"name"`
	ProducedBy     string          `json:"producedBy"`
	TSPVersionCode string          `json:"tspVersionCode"`
	Sender         string          `json:"sender"`
	Recipient      string          `json:"recipient"`
	Wire           string          `json:"wire"`
	Expect         string          `json:"expect"`
	Payload        string          `json:"payload"`
	Document       json.RawMessage `json:"document"`
	DeliveryID     *string         `json:"deliveryId"`
	Receipt        *struct {
		Type      string          `json:"type"`
		Issuer    string          `json:"issuer"`
		Recipient string          `json:"recipient"`
		Payload   json.RawMessage `json:"payload"`
	} `json:"receipt"`
	Major *int `json:"major"`
}

type messagesFile struct {
	Now      string                  `json:"now"`
	Parties  map[string]fixtureParty `json:"parties"`
	Messages []fixtureMessage        `json:"messages"`
}

func loadMessages(t *testing.T) messagesFile {
	t.Helper()
	raw, err := os.ReadFile(messagesFixture)
	if err != nil {
		t.Fatal(err)
	}
	var f messagesFile
	if err := json.Unmarshal(raw, &f); err != nil {
		t.Fatal(err)
	}
	if len(f.Messages) == 0 {
		t.Fatal("no messages in the fixture")
	}
	return f
}

func fixtureMessageNamed(t *testing.T, name string) fixtureMessage {
	t.Helper()
	for _, m := range loadMessages(t).Messages {
		if m.Name == name {
			return m
		}
	}
	t.Fatalf("no fixture message %q", name)
	return fixtureMessage{}
}

func mustHex(t *testing.T, s string) []byte {
	t.Helper()
	b, err := hex.DecodeString(s)
	if err != nil {
		t.Fatalf("fixture hex: %v", err)
	}
	return b
}

// fixtureIdentity is a party of messages.json with its fixture keys.
func fixtureIdentity(t *testing.T, f messagesFile, vid string) *atsp.PrivateIdentity {
	t.Helper()
	p, ok := f.Parties[vid]
	if !ok {
		t.Fatalf("no fixture party %q", vid)
	}
	id, err := atsp.NewPrivateIdentity(vid, atsp.SigKeyEd25519, mustHex(t, p.Ed25519Seed), atsp.EncKeyX25519, mustHex(t, p.X25519Private))
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(id.SigningKey, mustHex(t, p.Ed25519Public)) || !bytes.Equal(id.EncryptionKey, mustHex(t, p.X25519Public)) {
		t.Fatalf("%s: fixture public keys do not match its private keys", vid)
	}
	return id
}

// fixtureParties are alice and bob with the fixtures' keys.
func fixtureParties(t *testing.T) (alice, bob *atsp.PrivateIdentity) {
	t.Helper()
	f := loadMessages(t)
	return fixtureIdentity(t, f, "did:example:alice"), fixtureIdentity(t, f, "did:example:bob")
}

const rustTSP10 = "tsp-1.0-affinidi-tsp"

// rustTSP10Document is the document the affinidi-tsp 0.5.0 message carries.
var rustTSP10Document = json.RawMessage(`{"id":"urn:uuid:00000000-0000-4000-8000-0000000000a1","type":"https://trusttasks.org/spec/example/echo/0.1","issuedAt":"2026-06-01T12:00:00Z","payload":{"text":"from affinidi-tsp"}}`)

// Every message of the shared fixture is opened or refused as it says, its
// document and delivery id surfaced beside each other, and the receipt built as
// recorded.
func TestSharedTSPMessages(t *testing.T) {
	f := loadMessages(t)
	now, err := time.Parse(time.RFC3339, f.Now)
	if err != nil {
		t.Fatal(err)
	}
	for _, m := range f.Messages {
		t.Run(m.Name, func(t *testing.T) {
			sender := fixtureIdentity(t, f, m.Sender)
			recipient := fixtureIdentity(t, f, m.Recipient)
			wire := mustHex(t, m.Wire)
			switch m.Expect {
			case "unsupportedTspVersion":
				_, err := tsp.UnpackTrustTask(wire, recipient, sender.Public())
				assertFailure(t, err, tsp.FailUnsupportedTSPVersion)
				_, err = tsp.UnpackTrustTask(wire, recipient, nil)
				assertFailure(t, err, tsp.FailUnsupportedTSPVersion)
			case "open":
				if got := tsp.AdvertisedSender(wire); got != m.Sender {
					t.Fatalf("advertised sender = %q", got)
				}
				u, err := tsp.UnpackTrustTask(wire, recipient, sender.Public())
				if err != nil {
					t.Fatal(err)
				}
				if !jsonEqual(u.Document, m.Document) {
					t.Fatalf("document:\n got %s\nwant %s", u.Document, m.Document)
				}
				env, err := tsp.ParseEnvelope([]byte(m.Payload))
				if err != nil {
					t.Fatalf("payload: %v", err)
				}
				want := ""
				if m.DeliveryID != nil {
					want = *m.DeliveryID
				}
				if u.DeliveryID != want || env.DeliveryID() != want {
					t.Fatalf("delivery id = %q / %q, want %q", u.DeliveryID, env.DeliveryID(), want)
				}
				receipt := u.DeliveryReceipt("urn:uuid:00000000-0000-4000-8000-0000000000f1")
				if m.Receipt == nil {
					if receipt != nil {
						t.Fatalf("receipt built for a message that requested none")
					}
				} else {
					if receipt == nil {
						t.Fatal("no receipt")
					}
					payload, _ := json.Marshal(receipt.Payload)
					if receipt.Type != m.Receipt.Type || *receipt.Issuer != m.Receipt.Issuer ||
						*receipt.Recipient != m.Receipt.Recipient || !jsonEqual(payload, m.Receipt.Payload) {
						t.Fatalf("receipt = %+v", receipt)
					}
				}
				c := tsp.NewConsumer(recipient)
				c.Now = func() time.Time { return now }
				r, err := tsp.Receive(context.Background(), c, wire, sender.Public(), echoSpec, decodeEcho,
					func(_ context.Context, d *tt.Document[echo], _ tt.ResolvedParties) (*tt.Document[echo], error) {
						return tt.RespondWith[echo, echo](d, tsp.NewURNUUID(), echo{Text: "ok"}, nil), nil
					})
				if err != nil {
					t.Fatal(err)
				}
				if r.Outcome.Kind != tt.OutcomeHandled || r.DeliveryID != want {
					t.Fatalf("outcome = %s, delivery id %q", r.Outcome.Kind, r.DeliveryID)
				}
			default:
				t.Fatalf("unknown expect %q", m.Expect)
			}
		})
	}
}

func TestSealsTSP10(t *testing.T) {
	if tsp.TSPVersion != "1.0" {
		t.Fatalf("TSPVersion = %q", tsp.TSPVersion)
	}
	alice, bob := fixtureParties(t)
	wire, err := tsp.PackTrustTask(rustTSP10Document, alice, bob.Public())
	if err != nil {
		t.Fatal(err)
	}
	env, err := atsp.Peek(wire)
	if err != nil {
		t.Fatal(err)
	}
	if env.Version != (atsp.Version{Major: 1, Minor: 0}) {
		t.Fatalf("sealed in TSP %v, want 1.0", env.Version)
	}
}

// A TSP 1.0 message sealed by the Rust affinidi-tsp crate opens here, both
// through UnpackTrustTask and through the guarded consumer.
func TestOpensTSP10MessagePackedByRust(t *testing.T) {
	alice, bob := fixtureParties(t)
	wire := mustHex(t, fixtureMessageNamed(t, rustTSP10).Wire)

	if got := tsp.AdvertisedSender(wire); got != alice.VID {
		t.Fatalf("advertised sender = %q, want %q", got, alice.VID)
	}
	unpacked, err := tsp.UnpackTrustTask(wire, bob, alice.Public())
	if err != nil {
		t.Fatal(err)
	}
	if !jsonEqual(unpacked.Document, rustTSP10Document) {
		t.Fatalf("document:\n got %s\nwant %s", unpacked.Document, rustTSP10Document)
	}
	if unpacked.Transport.Peer != alice.VID || unpacked.Transport.Local != bob.VID {
		t.Fatalf("transport = %+v", unpacked.Transport)
	}

	consumer := tsp.NewConsumer(bob)
	consumer.Now = func() time.Time { return fixedNow }
	got, err := tsp.Receive(context.Background(), consumer, wire, alice.Public(), echoSpec, decodeEcho,
		func(_ context.Context, d *tt.Document[echo], _ tt.ResolvedParties) (*tt.Document[echo], error) {
			if d.Payload.Text != "from affinidi-tsp" {
				t.Errorf("payload text = %q", d.Payload.Text)
			}
			return tt.RespondWith[echo, echo](d, "urn:uuid:00000000-0000-4000-8000-0000000000b1", echo{Text: "ok"}, nil), nil
		})
	if err != nil {
		t.Fatal(err)
	}
	if got.Outcome.Kind != tt.OutcomeHandled {
		t.Fatalf("outcome = %v", got.Outcome.Kind)
	}
	// The reply goes back to the Rust peer in TSP 1.0.
	reply, err := tsp.PackReply(bob, alice.Public(), got.Reply)
	if err != nil {
		t.Fatal(err)
	}
	if env, err := atsp.Peek(reply); err != nil || env.Version.Major != 1 {
		t.Fatalf("reply version: %v, %v", env, err)
	}
}

// A peer still on a TSP draft is refused from the version marker, before any key
// is used: with the right sender identity, with none, and through the consumer.
// Its sender cannot be read, so a caller cannot resolve one for it.
func TestRefusesTSPDraftPeers(t *testing.T) {
	alice, bob := fixtureParties(t)
	for _, tc := range []struct{ name, hex string }{
		{"Rev 3 from affinidi-tsp-go d32ca7cd", fixtureMessageNamed(t, "tsp-rev-3-affinidi-tsp-go").Wire},
		{"Rev 2 from vti-tsp-js 0.2", fixtureMessageNamed(t, "tsp-rev-2-vti-tsp-js").Wire},
	} {
		t.Run(tc.name, func(t *testing.T) {
			wire := mustHex(t, tc.hex)
			if got := tsp.AdvertisedSender(wire); got != "" {
				t.Fatalf("advertised sender = %q, want none for a draft", got)
			}
			_, err := tsp.UnpackTrustTask(wire, bob, alice.Public())
			e := assertFailure(t, err, tsp.FailUnsupportedTSPVersion)
			if e.Sender != "" {
				t.Fatalf("sender = %q: nothing is authenticated", e.Sender)
			}
			if atsp.KindOf(err) != atsp.KindVersion {
				t.Fatalf("cause kind = %v, want version", atsp.KindOf(err))
			}
			_, err = tsp.UnpackTrustTask(wire, bob, nil)
			assertFailure(t, err, tsp.FailUnsupportedTSPVersion)

			consumer := tsp.NewConsumer(bob)
			_, err = tsp.Receive(context.Background(), consumer, wire, alice.Public(), echoSpec, decodeEcho,
				func(context.Context, *tt.Document[echo], tt.ResolvedParties) (*tt.Document[echo], error) {
					t.Fatal("handler ran for a draft-version message")
					return nil, nil
				})
			assertFailure(t, err, tsp.FailUnsupportedTSPVersion)
		})
	}
}

// MINOR never gates a message (TSP 1.0 §3.1): a 1.x message with a MINOR this
// binding does not know is opened like any other, so one that then fails to open
// is FailNotForThisReceiver, not a version refusal. Bytes 6..8 are the version
// code, f8 10 00 for 1.0; the last carries MINOR's low bits. The signature
// covers the header, so the bumped message no longer verifies.
func TestUnknownTSPMinorIsNotAVersionRefusal(t *testing.T) {
	alice, bob := fixtureParties(t)
	wire, err := tsp.PackTrustTask(rustTSP10Document, alice, bob.Public())
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(wire[6:9], []byte{0xf8, 0x10, 0x00}) {
		t.Fatalf("version code = % x, want f8 10 00", wire[6:9])
	}
	bumped := bytes.Clone(wire)
	bumped[8] = 0x05
	env, err := atsp.Peek(bumped)
	if err != nil {
		t.Fatalf("a 1.x MINOR must frame: %v", err)
	}
	if env.Version != (atsp.Version{Major: 1, Minor: 5}) {
		t.Fatalf("version = %v, want 1.5", env.Version)
	}
	if got := tsp.AdvertisedSender(bumped); got != alice.VID {
		t.Fatalf("advertised sender = %q, want %q", got, alice.VID)
	}
	_, err = tsp.UnpackTrustTask(bumped, bob, alice.Public())
	assertFailure(t, err, tsp.FailNotForThisReceiver)
	_, err = tsp.Receive(context.Background(), tsp.NewConsumer(bob), bumped, alice.Public(), echoSpec, decodeEcho,
		func(context.Context, *tt.Document[echo], tt.ResolvedParties) (*tt.Document[echo], error) {
			t.Fatal("handler ran for a message that does not verify")
			return nil, nil
		})
	assertFailure(t, err, tsp.FailNotForThisReceiver)
}
