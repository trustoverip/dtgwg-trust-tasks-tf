package tsp

import (
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"

	tsp "github.com/affinidi/affinidi-tsp-go"
	tt "github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/trusttasks"
)

// BindingURI is the binding's stable identifier (bindings/tsp/0.3 §1), which
// requires TSP 1.0. The envelope type is still the tsp/0.1 one.
const BindingURI = "https://trusttasks.org/binding/tsp/0.3"

// TSPVersion is the one TSP version this binding seals and opens: TSP 1.0
// (YTSP-BAA), through affinidi-tsp-go v0.2. A MAJOR other than 1 — the drafts
// Rev 3 YTSP-AAC and Rev 2 YTSP-AAB — is refused [FailUnsupportedTSPVersion];
// an unknown 1.x MINOR is not a version refusal (TSP 1.0 §3.1).
const TSPVersion = "1.0"

// EnvelopeType is the type member of the envelope object a TSP message carries
// (§1, §2). A TSP VID is a framework VID, so — unlike DIDComm — no identifier is
// transformed on the way in or out.
const EnvelopeType = "https://trusttasks.org/binding/tsp/0.1/envelope"

// Transport is the [tt.TransportHandler] for one TSP exchange: Peer is the VID
// TSP authenticated as the sender, Local the VID that opened the message (§3).
type Transport struct {
	Local string
	Peer  string
}

// BindingURI implements [tt.TransportHandler].
func (Transport) BindingURI() string { return BindingURI }

// DeriveParties implements [tt.TransportHandler].
func (t Transport) DeriveParties() tt.TransportContext {
	ctx := tt.TransportContext{}
	if t.Peer != "" {
		ctx.Issuer = &t.Peer
	}
	if t.Local != "" {
		ctx.Recipient = &t.Local
	}
	return ctx
}

// Failure classifies why a TSP message was refused before a document could be
// produced.
type Failure uint8

const (
	// FailNotForThisReceiver: not a TSP message this VID can open — bad framing,
	// wrong receiver, a failed signature, a payload that does not decrypt, or an
	// ESSR sender field that does not match the envelope.
	FailNotForThisReceiver Failure = iota
	// FailNotSealed: the message opened but is signed-only, not sealed. §2
	// requires the payload sealed as well as signed.
	FailNotSealed
	// FailNotFinalRecipient: a routed or nested message this VID only relays
	// (§5.2); the document is not opened here.
	FailNotFinalRecipient
	// FailWrongEnvelopeType: the envelope object's type is not [EnvelopeType].
	FailWrongEnvelopeType
	// FailInvalidBody: the payload is not a Trust Task envelope object, or its
	// document is not a Trust Task document.
	FailInvalidBody
	// FailUnsupportedTSPVersion: the message is framed in a TSP MAJOR other
	// than 1 — a peer still on a draft (Rev 3 YTSP-AAC, Rev 2 YTSP-AAB). TSP
	// has no version negotiation, so the peer has to upgrade. MINOR never gates
	// a message (TSP 1.0 §3.1): a 1.x message that fails to open is
	// FailNotForThisReceiver.
	FailUnsupportedTSPVersion
	// FailSenderNotAllowed: the sender the message names is not on the
	// consumer's [Consumer.AllowedSenders]. Refused before the sender is
	// resolved or the message opened, so nothing about it is authenticated.
	FailSenderNotAllowed
)

func (f Failure) String() string {
	switch f {
	case FailNotForThisReceiver:
		return "notForThisReceiver"
	case FailNotSealed:
		return "notSealed"
	case FailNotFinalRecipient:
		return "notFinalRecipient"
	case FailWrongEnvelopeType:
		return "wrongEnvelopeType"
	case FailInvalidBody:
		return "invalidBody"
	case FailUnsupportedTSPVersion:
		return "unsupportedTspVersion"
	case FailSenderNotAllowed:
		return "senderNotAllowed"
	}
	return fmt.Sprintf("Failure(%d)", uint8(f))
}

// EnvelopeError is a TSP message refused by [UnpackTrustTask]. None of these can
// be answered with a trust-task-error: TSP has no anonymous sender, so a refusal
// here leaves nothing authenticated to reply about (§4).
type EnvelopeError struct {
	Failure Failure
	// Sender is the authenticated sender where authentication got that far, else
	// empty. Detail may name VIDs and is for logs, not the wire.
	Sender string
	Detail string
	cause  error
}

func (e *EnvelopeError) Error() string {
	return fmt.Sprintf("tsp: %s: %s", e.Failure, e.Detail)
}

func (e *EnvelopeError) Unwrap() error { return e.cause }

// PackTrustTask seals document into a Direct TSP message from sender to receiver
// (§2, §5.1), returning the wire bytes.
//
// The message payload is the envelope object {"type": EnvelopeType, "document":
// document} ([Envelope]), sealed to receiver (TSP 1.0, HPKE-Base) and signed
// from sender's VID. receiver must carry an encryption key.
//
// document is marshalled with encoding/json; pass a *tt.Document[P] or any value
// that serialises to a Trust Task document. To request a delivery receipt, build
// the envelope yourself and use [PackEnvelope].
func PackTrustTask(document any, sender *tsp.PrivateIdentity, receiver *tsp.Identity) ([]byte, error) {
	env, err := NewEnvelope(document)
	if err != nil {
		return nil, err
	}
	return PackEnvelope(env, sender, receiver)
}

// PackEnvelope is [PackTrustTask] for an [Envelope] the caller built — the way
// to send a deliveryId, which requests an end-to-end delivery receipt (binding
// tsp/0.3 §2.1):
//
//	env, _ := tsp.NewEnvelope(doc)
//	env, err := env.WithDeliveryID(deliveryID)
//	wire, err := tsp.PackEnvelope(env, alice, bob)
func PackEnvelope(envelope *Envelope, sender *tsp.PrivateIdentity, receiver *tsp.Identity) ([]byte, error) {
	return sealDirect(envelope, sender, receiver)
}

// sealDirect seals envelope Direct from sender to receiver.
func sealDirect(envelope *Envelope, sender *tsp.PrivateIdentity, receiver *tsp.Identity) ([]byte, error) {
	if envelope == nil {
		return nil, errors.New("tsp: no envelope to seal")
	}
	if err := requireEncryptionKey(receiver, "receiver"); err != nil {
		return nil, err
	}
	body, err := envelope.Bytes()
	if err != nil {
		return nil, err
	}
	return seal(sender, receiver, &tsp.SCS{Data: body})
}

func requireEncryptionKey(id *tsp.Identity, role string) error {
	if id == nil || len(id.EncryptionKey) == 0 {
		return fmt.Errorf("tsp: %s has no encryption key; this binding seals every message (§2)", role)
	}
	return nil
}

func seal(sender *tsp.PrivateIdentity, receiver *tsp.Identity, payload tsp.Payload) ([]byte, error) {
	packed, err := tsp.Pack(sender, receiver, payload, &tsp.PackOptions{
		Scheme: tsp.SchemeHPKEBase,
		Rand:   rand.Reader,
	})
	if err != nil {
		return nil, fmt.Errorf("tsp: seal: %w", err)
	}
	return packed.Message, nil
}

// AdvertisedSender is the sender VID a TSP message names, read without verifying
// anything. Unauthenticated until [UnpackTrustTask] opens the message — use it
// only to decide whether to open it (for an allowlist, or to resolve the
// sender's identity first). Empty when the bytes are not a TSP 1.x message: a
// draft-version message (see [TSPVersion]) names no sender here.
func AdvertisedSender(wire []byte) string {
	env, err := tsp.Peek(wire)
	if err != nil {
		return ""
	}
	return env.Sender
}

// Unpacked is a Trust Task document taken out of a TSP message.
type Unpacked struct {
	// Document is the document as JSON — exactly as the sender serialised it,
	// which is what a proof over it was computed on.
	Document json.RawMessage
	// Transport is the authenticated sender and the opening recipient.
	Transport Transport
	// DeliveryID is the envelope's deliveryId, or "" when the producer
	// requested no delivery receipt (binding tsp/0.3 §2.1). An id that is not
	// a string of 1 to [MaxDeliveryIDLen] characters was dropped, not refused.
	// It is beside the document, never in it: [Consume] does not hand it to the
	// pipeline, so it is no part of the item-11 record. [Unpacked.DeliveryReceipt]
	// builds the receipt it asks for.
	DeliveryID string
}

// UnpackTrustTask opens a Direct TSP message addressed to recipient and takes
// out the Trust Task document. sender is the resolved public identity whose
// signature and ESSR sender field are checked; it must be the identity the
// message names.
//
// It returns an *EnvelopeError for anything that stops before a document is in
// hand. A message in a TSP draft version is refused [FailUnsupportedTSPVersion]
// whatever sender is passed, nil included.
func UnpackTrustTask(wire []byte, recipient *tsp.PrivateIdentity, sender *tsp.Identity) (*Unpacked, error) {
	// A message in a TSP MAJOR other than 1 — a peer still on a draft — is
	// told apart from its version marker, before any key is used or the sender
	// identity is needed (its sender cannot be read with [AdvertisedSender]), so
	// an operator sees "upgrade the peer" rather than a failed decryption.
	if _, err := tsp.Peek(wire); tsp.KindOf(err) == tsp.KindVersion {
		return nil, &EnvelopeError{
			Failure: FailUnsupportedTSPVersion,
			Detail:  err.Error(),
			cause:   err,
		}
	}

	msg, err := tsp.Open(recipient, sender, wire)
	if err != nil {
		// Every other open failure — bad framing, wrong receiver, wrong sender key,
		// failed signature or AEAD — is "not for this receiver to act on", and
		// none leaves an authenticated document to reply about.
		return nil, &EnvelopeError{
			Failure: FailNotForThisReceiver,
			Detail:  err.Error(),
			cause:   err,
		}
	}

	// The receiver VID on the wire is the one the sender wrote: the seal proves
	// only that the message was encrypted to this recipient's key. A message
	// naming another VID is not for this consumer, whose identity it would
	// otherwise become (and so the issuer of every answer). An empty receiver
	// is the NULL-VID form, opened as recipient.
	if msg.Receiver != "" && msg.Receiver != recipient.VID {
		return nil, &EnvelopeError{
			Failure: FailNotForThisReceiver,
			Sender:  msg.Sender,
			Detail:  "the message is not addressed to this receiver",
		}
	}

	// §2: the payload MUST be sealed, not merely signed.
	if !msg.Scheme.Confidential() {
		return nil, &EnvelopeError{
			Failure: FailNotSealed,
			Sender:  msg.Sender,
			Detail:  fmt.Sprintf("message is %s, not HPKE-sealed", msg.Scheme),
		}
	}

	scs, ok := msg.Payload.(*tsp.SCS)
	if !ok {
		// A routed/nested layer this VID only relays, or a TSP control message.
		fail := FailInvalidBody
		if _, isHop := msg.Payload.(*tsp.HOP); isHop {
			fail = FailNotFinalRecipient
		}
		return nil, &EnvelopeError{
			Failure: fail,
			Sender:  msg.Sender,
			Detail:  fmt.Sprintf("payload %T is not a Trust Task envelope", msg.Payload),
		}
	}

	env, err := ParseEnvelope(scs.Data)
	if err != nil {
		if e, ok := AsEnvelopeError(err); ok {
			e.Sender = msg.Sender
		}
		return nil, err
	}
	if !isTrustTaskDocument(env.Document()) {
		return nil, &EnvelopeError{
			Failure: FailInvalidBody,
			Sender:  msg.Sender,
			Detail:  "envelope carries no Trust Task document",
		}
	}

	return &Unpacked{
		Document:   env.Document(),
		Transport:  Transport{Local: recipient.VID, Peer: msg.Sender},
		DeliveryID: env.DeliveryID(),
	}, nil
}

// isTrustTaskDocument reports whether raw is a JSON object with string id and
// type members — the minimum a Trust Task document carries (SPEC §4.1).
func isTrustTaskDocument(raw json.RawMessage) bool {
	var probe struct {
		ID   *string `json:"id"`
		Type *string `json:"type"`
	}
	if err := json.Unmarshal(raw, &probe); err != nil {
		return false
	}
	return probe.ID != nil && probe.Type != nil
}

// NewURNUUID returns a fresh urn:uuid: identifier (UUID version 4), for response
// and error documents. It is [tt.NewURNUUID], kept here so callers of this
// module need not import the core for it; it panics when crypto/rand fails.
func NewURNUUID() string { return tt.NewURNUUID() }

// AsEnvelopeError reports whether err is an [EnvelopeError], and returns it.
func AsEnvelopeError(err error) (*EnvelopeError, bool) {
	var e *EnvelopeError
	if errors.As(err, &e) {
		return e, true
	}
	return nil, false
}
