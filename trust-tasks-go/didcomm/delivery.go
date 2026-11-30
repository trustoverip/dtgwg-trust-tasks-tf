package didcomm

import (
	"encoding/json"
	"fmt"
	"unicode/utf8"

	tt "github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/trusttasks"
)

// DeliveryIDHeader is the DIDComm message header carrying a delivery id
// (binding didcomm/0.2 §2.1). A producer adds it to request an end-to-end
// delivery receipt; the consumer answers with a [ReceiptType] document.
const DeliveryIDHeader = "delivery_id"

// MaxDeliveryIDLen is the longest delivery id the binding allows, in
// characters — Unicode scalar values, as JSON Schema's maxLength counts them,
// not UTF-8 bytes or UTF-16 code units (binding §2.1: a string of 1 to 256
// characters).
const MaxDeliveryIDLen = 256

// ReceiptType is the Type URI of the messaging/receipt 0.1 Trust Task: the
// delivery receipt a delivery id requests (binding §2.1).
const ReceiptType = "https://trusttasks.org/spec/messaging/receipt/0.1"

// CheckDeliveryID reports whether id is a delivery id the binding allows: valid
// UTF-8 of 1 to [MaxDeliveryIDLen] characters.
//
// The producer chooses it under messaging/receipt: unique among its deliveries
// to this recipient, never reused for another recipient, not derived from the
// content, and kept on a retry of the same delivery.
func CheckDeliveryID(id string) error {
	if !utf8.ValidString(id) {
		return fmt.Errorf("didcomm: a delivery id is UTF-8 text")
	}
	if n := utf8.RuneCountInString(id); n < 1 || n > MaxDeliveryIDLen {
		return fmt.Errorf("didcomm: a delivery id is 1 to %d characters (got %d)", MaxDeliveryIDLen, n)
	}
	return nil
}

// receivedDeliveryID is the delivery id a received header carries, if it is
// one the binding allows. Anything else — not a string, empty, too long — is
// dropped, never refused: §2.1 keeps the header out of the framework pipeline,
// so a bad one costs the producer its receipt, not the document.
func receivedDeliveryID(header json.RawMessage) string {
	if len(header) == 0 {
		return ""
	}
	var id string
	if json.Unmarshal(header, &id) != nil || CheckDeliveryID(id) != nil {
		return ""
	}
	return id
}

// receiptPayload is messaging/receipt 0.1's payload.
type receiptPayload struct {
	Confirms string `json:"confirms"`
}

// DeliveryReceipt builds the messaging/receipt 0.1 document answering
// deliveryID: confirms is the id as received, issuer the local DID, recipient
// the authenticated sender, issuedAt now in whole seconds (clock; nil means
// [tt.SystemClock]). It carries no delivery id of its own.
//
// Sending it is the caller's: seal it back with [PackReply], like any other
// document of this binding.
func DeliveryReceipt(id, deliveryID string, transport Transport, clock tt.Clock) (json.RawMessage, error) {
	if err := CheckDeliveryID(deliveryID); err != nil {
		return nil, err
	}
	if clock == nil {
		clock = tt.SystemClock
	}
	issuedAt := clock()
	doc := tt.Document[receiptPayload]{
		ID:        id,
		Type:      ReceiptType,
		Issuer:    &transport.Local,
		Recipient: &transport.Peer,
		IssuedAt:  &issuedAt,
		Payload:   receiptPayload{Confirms: deliveryID},
	}
	return json.Marshal(doc)
}

// DeliveryReceipt is the receipt for this message's delivery id
// ([DeliveryReceipt]), stamped now, or nil when the producer asked for none.
func (u *Unpacked) DeliveryReceipt(id string) json.RawMessage {
	if u == nil || u.DeliveryID == "" {
		return nil
	}
	receipt, _ := DeliveryReceipt(id, u.DeliveryID, u.Transport, nil)
	return receipt
}

// DeliveryReceipt is the receipt for the received message's delivery id
// ([DeliveryReceipt]), stamped now, or nil when the producer asked for none.
// A receipt confirms the message was received, whatever the outcome.
func (r *Received[R]) DeliveryReceipt(id string) json.RawMessage {
	if r == nil || r.DeliveryID == "" {
		return nil
	}
	receipt, _ := DeliveryReceipt(id, r.DeliveryID, r.Transport, nil)
	return receipt
}
