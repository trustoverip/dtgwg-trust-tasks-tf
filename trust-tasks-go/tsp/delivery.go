package tsp

import (
	"bytes"
	"encoding/json"
	"fmt"
	"strings"
	"unicode/utf8"

	tt "github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/trusttasks"
)

// MaxDeliveryIDLen is the longest delivery id the binding allows, in
// characters: Unicode scalar values, as JSON Schema's maxLength counts them —
// not UTF-8 bytes and not UTF-16 code units (binding tsp/0.3 §2.1: a
// deliveryId is a string of 1 to 256 characters).
const MaxDeliveryIDLen = 256

// ReceiptType is the Type URI of the messaging/receipt 0.1 Trust Task: the
// delivery receipt a deliveryId requests (binding tsp/0.3 §2.1).
const ReceiptType = "https://trusttasks.org/spec/messaging/receipt/0.1"

// InvalidDeliveryIDError is a delivery id the binding does not allow: not a
// valid UTF-8 string of 1 to [MaxDeliveryIDLen] characters. Returned by
// [Envelope.WithDeliveryID].
type InvalidDeliveryIDError struct {
	// Length is the refused id's length, in characters.
	Length int
}

func (e *InvalidDeliveryIDError) Error() string {
	return fmt.Sprintf("tsp: a delivery id is 1 to %d characters (got %d)", MaxDeliveryIDLen, e.Length)
}

func deliveryIDOK(id string) bool {
	n := utf8.RuneCountInString(id)
	return n >= 1 && n <= MaxDeliveryIDLen && utf8.ValidString(id)
}

// Envelope is the binding's envelope object without the TSP seal (§2): the
// plaintext a TSP message carries, {"type": EnvelopeType, "document": …},
// plus — §2.1 — an optional deliveryId requesting an end-to-end delivery
// receipt.
//
// [PackTrustTask] and [UnpackTrustTask] build and open it and seal it too. An
// application whose own TSP stack seals and opens messages needs only the
// envelope: [Envelope.Bytes] is the plaintext to seal, and [ParseEnvelope]
// reads the plaintext an open returned. They are the code the pack and unpack
// functions use, so the bytes cannot drift from theirs. Its type is always
// [EnvelopeType]: an Envelope is built around a document here or parsed from a
// payload whose type was checked. Envelopes are immutable.
type Envelope struct {
	document   json.RawMessage
	deliveryID string
}

// NewEnvelope wraps a Trust Task document — a *tt.Document[P], a
// json.RawMessage, or any value that marshals to one — marshalled with
// encoding/json. It fails only when the document does not marshal.
func NewEnvelope(document any) (*Envelope, error) {
	raw, err := marshalNoEscape(document)
	if err != nil {
		return nil, fmt.Errorf("tsp: marshal document: %w", err)
	}
	return &Envelope{document: raw}, nil
}

// EnvelopeFromDocument wraps a document already held as JSON, unchanged — a
// received document being forwarded, say. Nothing about it is checked until
// [Envelope.Bytes].
func EnvelopeFromDocument(document json.RawMessage) *Envelope {
	return &Envelope{document: bytes.Clone(document)}
}

// WithDeliveryID returns a copy of e that requests an end-to-end delivery
// receipt (binding tsp/0.3 §2.1), replacing any delivery id e had.
//
// The id is the producer's to choose under messaging/receipt: unique among its
// deliveries to this recipient, never reused for another recipient, not
// derived from the content, and kept on a retry of the same delivery. An
// envelope carrying a receipt must not have one. It fails with an
// *[InvalidDeliveryIDError] when the id is not valid UTF-8 of 1 to
// [MaxDeliveryIDLen] characters (counted with utf8.RuneCountInString).
func (e *Envelope) WithDeliveryID(deliveryID string) (*Envelope, error) {
	if !deliveryIDOK(deliveryID) {
		return nil, &InvalidDeliveryIDError{Length: utf8.RuneCountInString(deliveryID)}
	}
	return &Envelope{document: e.document, deliveryID: deliveryID}, nil
}

// DeliveryID is the delivery id the producer requested a receipt with, or ""
// for none (binding tsp/0.3 §2.1). It is not the document id, not a threadId,
// and never an input to the SPEC §7.2 pipeline or its item-11 record.
func (e *Envelope) DeliveryID() string { return e.deliveryID }

// Document is the carried document as received — what a proof is verified
// over. The caller must not modify it.
func (e *Envelope) Document() json.RawMessage { return e.document }

// Bytes is the envelope's JSON serialisation: the plaintext to hand to the TSP
// seal. deliveryId is written only when one is set; without it the bytes are
// what this module has always sealed. Member order is not significant on the
// wire, and a consumer must not depend on it.
func (e *Envelope) Bytes() ([]byte, error) {
	b, err := marshalNoEscape(wireEnvelope{Type: EnvelopeType, Document: e.document, DeliveryID: e.deliveryID})
	if err != nil {
		return nil, fmt.Errorf("tsp: marshal envelope: %w", err)
	}
	return b, nil
}

// MarshalJSON implements json.Marshaler with [Envelope.Bytes].
func (e *Envelope) MarshalJSON() ([]byte, error) { return e.Bytes() }

type wireEnvelope struct {
	Type       string          `json:"type"`
	Document   json.RawMessage `json:"document"`
	DeliveryID string          `json:"deliveryId,omitempty"`
}

// marshalNoEscape marshals v without encoding/json's HTML escaping, as the
// Rust and Dart bindings write it.
func marshalNoEscape(v any) ([]byte, error) {
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	if err := enc.Encode(v); err != nil {
		return nil, err
	}
	return bytes.TrimSuffix(buf.Bytes(), []byte("\n")), nil
}

// ParseEnvelope reads a TSP message payload — the plaintext the seal
// protected — as the binding's envelope object (§2).
//
// It returns an *[EnvelopeError]: [FailInvalidBody] when the payload is not a
// JSON object (a leading byte order mark included) with a string type and a
// document, or names type, document or deliveryId twice — or as a member
// differing from one of them only by case, which encoding/json would have
// read as that member; [FailWrongEnvelopeType] when type is not exactly
// [EnvelopeType]. The document is not parsed. Other members are ignored.
//
// A deliveryId that is not a string of 1 to [MaxDeliveryIDLen] characters is
// dropped, never refused: §2.1 keeps it out of the framework pipeline, so a bad
// one costs the producer its receipt, not the document.
func ParseEnvelope(payload []byte) (*Envelope, error) {
	invalid := func(detail string, cause error) error {
		return &EnvelopeError{Failure: FailInvalidBody, Detail: detail, cause: cause}
	}
	trimmed := bytes.TrimLeft(payload, " \t\r\n")
	if len(trimmed) == 0 || trimmed[0] != '{' || !json.Valid(payload) {
		return nil, invalid("payload is not a JSON envelope object", nil)
	}

	// encoding/json would match "Type" or "DOCUMENT" to the fields and let a
	// later duplicate win; every other binding reads exact names and refuses
	// a duplicate. Walk the members instead.
	dec := json.NewDecoder(bytes.NewReader(payload))
	if _, err := dec.Token(); err != nil {
		return nil, invalid("payload is not a JSON envelope object", err)
	}
	members := map[string]json.RawMessage{}
	for dec.More() {
		tok, err := dec.Token()
		if err != nil {
			return nil, invalid("payload is not a JSON envelope object", err)
		}
		name, _ := tok.(string)
		var value json.RawMessage
		if err := dec.Decode(&value); err != nil {
			return nil, invalid("payload is not a JSON envelope object", err)
		}
		for _, known := range [...]string{"type", "document", "deliveryId"} {
			if name == known {
				if _, dup := members[known]; dup {
					return nil, invalid(fmt.Sprintf("envelope names %q twice", known), nil)
				}
				members[known] = value
			} else if strings.EqualFold(name, known) {
				return nil, invalid(fmt.Sprintf("envelope member %q differs from %q only by case", name, known), nil)
			}
		}
	}

	rawType, ok := members["type"]
	var envType string
	if !ok || len(rawType) == 0 || rawType[0] != '"' || json.Unmarshal(rawType, &envType) != nil {
		return nil, invalid("envelope has no string type", nil)
	}
	document, ok := members["document"]
	if !ok {
		return nil, invalid("envelope has no document", nil)
	}
	if envType != EnvelopeType {
		return nil, &EnvelopeError{Failure: FailWrongEnvelopeType, Detail: fmt.Sprintf("envelope type %q", envType)}
	}
	env := &Envelope{document: document}
	if raw, ok := members["deliveryId"]; ok && len(raw) > 0 && raw[0] == '"' {
		var id string
		if json.Unmarshal(raw, &id) == nil && deliveryIDOK(id) {
			env.deliveryID = id
		}
	}
	return env, nil
}

// ReceiptPayload is the payload of a messaging/receipt 0.1 document.
type ReceiptPayload struct {
	// Confirms is the delivery id exactly as received.
	Confirms string `json:"confirms"`
}

// DeliveryReceipt builds the messaging/receipt 0.1 document answering
// deliveryID, received over transport, or nil when deliveryID is "" (no
// receipt was requested) or either VID is unset. It is for an application
// whose own TSP stack opened the message; [Unpacked.DeliveryReceipt] and
// [Received.DeliveryReceipt] call it.
//
// confirms is the delivery id as received, issuer the local VID, recipient the
// TSP-authenticated sender — never an in-band issuer — and issuedAt clock's
// instant (nil: [tt.SystemClock], whole seconds). id is the new document's id.
//
// Sending it is the caller's: §2.1 makes the receipt a SHOULD, sent once the
// consumer durably holds the message (after the item-11 record has been
// consulted, and again for a duplicate), and it MAY be declined in silence.
// Seal it back to the sender with [PackTrustTask], which sets no deliveryId: a
// receipt must not request a receipt.
func DeliveryReceipt(id, deliveryID string, transport Transport, clock tt.Clock) *tt.Document[ReceiptPayload] {
	if deliveryID == "" || transport.Local == "" || transport.Peer == "" {
		return nil
	}
	if clock == nil {
		clock = tt.SystemClock
	}
	issuer, recipient, issuedAt := transport.Local, transport.Peer, clock()
	return &tt.Document[ReceiptPayload]{
		ID:        id,
		Type:      ReceiptType,
		Issuer:    &issuer,
		Recipient: &recipient,
		IssuedAt:  &issuedAt,
		Payload:   ReceiptPayload{Confirms: deliveryID},
	}
}

// DeliveryReceipt is the receipt for this message's delivery id, or nil when it
// requested none — see the package-level [DeliveryReceipt].
func (u *Unpacked) DeliveryReceipt(id string) *tt.Document[ReceiptPayload] {
	return DeliveryReceipt(id, u.DeliveryID, u.Transport, nil)
}

// DeliveryReceipt is the receipt for this message's delivery id, or nil when it
// requested none — see the package-level [DeliveryReceipt].
func (r *Received[R]) DeliveryReceipt(id string) *tt.Document[ReceiptPayload] {
	return DeliveryReceipt(id, r.DeliveryID, r.Transport, nil)
}
