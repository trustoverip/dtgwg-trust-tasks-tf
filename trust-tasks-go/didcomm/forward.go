package didcomm

import (
	"encoding/json"
	"errors"
	"fmt"
)

// ForwardType is the DIDComm v2.1 Routing Protocol 2.0 forward message type.
const ForwardType = "https://didcomm.org/routing/2.0/forward"

// Hop is one mediator on a [Route]: the key-agreement keys its forward layer
// is anoncrypted to, and the name the hop before it gives it as `next`.
type Hop struct {
	// Name is what the forward for the previous hop names as `next` to reach
	// this one. It is unused on the first hop, which the sender delivers to
	// itself. Empty means: the Kid of the hop's only key (a routing key, as a
	// service's routingKeys list names it), or, for a hop with several keys,
	// the DID they all belong to (a mediator DID whose key-agreement keys were
	// all resolved). Set it when neither is what the previous mediator knows
	// the hop by.
	Name string
	// Keys are the X25519 keys the hop's forward layer is anoncrypted to — one
	// recipient entry each. At least one.
	Keys []*PeerKey
}

// Route is how a message reaches a recipient whose DIDComm service endpoint is
// behind one or more mediators (DIDComm v2.1 Routing Protocol 2.0). Hops are in
// the order of the service's routingKeys: Hops[0] is the mediator the sender
// delivers to, whose layer is the outermost; the last hop forwards to the
// recipient itself.
type Route struct {
	Hops []Hop
}

// RouteVia is the [Route] for a DIDComm service's routingKeys, in the order the
// service lists them: one hop per key, each named by its Kid. Resolving the
// keys (a routing key is a DID URL) is the caller's, as with [ResolveSender].
func RouteVia(routingKeys ...*PeerKey) *Route {
	r := &Route{Hops: make([]Hop, len(routingKeys))}
	for i, k := range routingKeys {
		r.Hops[i] = Hop{Keys: []*PeerKey{k}}
	}
	return r
}

// PackOptions are the optional parts of sending a Trust Task over DIDComm.
type PackOptions struct {
	// Route, when non-nil, wraps the authcrypt envelope in forward messages
	// for the recipient's mediators ([WrapForward]). Nil sends the envelope
	// as is, for a recipient reached directly.
	Route *Route
	// DeliveryID, when non-empty, is sent as the message's `delivery_id`
	// header (binding §2.1), requesting an end-to-end delivery receipt: a
	// messaging/receipt document whose confirms is this id. It must be 1 to
	// [MaxDeliveryIDLen] characters ([CheckDeliveryID]); the producer keeps it
	// unique per delivery to this recipient, and the same on a retry of the
	// same delivery. It travels in its own header, never in thid.
	DeliveryID string
}

// PackTrustTaskWith is [PackTrustTask] with options. With a DeliveryID the
// message carries a `delivery_id` header (an id the binding does not allow is
// an error, and nothing is sent). With a Route, the
// authcrypt envelope sealed to recipient is wrapped in a forward for each hop,
// `next` on the innermost naming the recipient's DID (the DID of
// recipient.Kid). The result is what is sent to the first hop's endpoint.
func PackTrustTaskWith(doc json.RawMessage, sender *Identity, recipient *PeerKey, opts PackOptions) ([]byte, error) {
	if opts.DeliveryID != "" {
		if err := CheckDeliveryID(opts.DeliveryID); err != nil {
			return nil, err
		}
	}
	packed, err := packTrustTask(doc, sender, recipient, opts.DeliveryID)
	if err != nil || opts.Route == nil {
		return packed, err
	}
	return WrapForward(packed, bareDID(recipient.Kid), opts.Route)
}

// PackReplyWith is [PackReply] with options, so a reply to a sender behind a
// mediator is routed the same way as [PackTrustTaskWith].
func PackReplyWith(sender *Identity, recipient *PeerKey, reply json.RawMessage, opts PackOptions) ([]byte, error) {
	if len(reply) == 0 {
		return nil, errors.New("didcomm: nothing to reply with")
	}
	return PackTrustTaskWith(reply, sender, recipient, opts)
}

// forwardMessage is the plaintext routing/2.0/forward message. The attachment
// carries the next layer as an embedded JSON object (`data.json`), as
// affinidi's wrap_in_forward and didcomm-rust write it. It names no `from`
// (the layer is anoncrypted) and no `to`: the mediator is addressed by the
// key the layer is sealed to.
type forwardMessage struct {
	ID          string              `json:"id"`
	Type        string              `json:"type"`
	Body        forwardBody         `json:"body"`
	Attachments []forwardAttachment `json:"attachments"`
}

type forwardBody struct {
	Next string `json:"next"`
}

type forwardAttachment struct {
	Data forwardAttachmentData `json:"data"`
}

type forwardAttachmentData struct {
	JSON json.RawMessage `json:"json"`
}

// WrapForward wraps an encrypted DIDComm message for a route (DIDComm v2.1,
// "Sender Process to Enable Forwarding"). Working from the last hop to the
// first, each layer is a forward message whose `next` is the recipient's DID
// (for the last hop) or the following hop's [Hop.Name], with the layer inside
// as its attachment, anoncrypted (ECDH-ES+A256KW, A256CBC-HS512) to the hop's
// keys. packed must be a JWE in JSON serialisation — the output of
// [PackTrustTask], or of a previous WrapForward. next is the final recipient's
// DID.
//
// Forwarding hides nothing from the recipient and adds nothing the recipient
// checks: each mediator opens only its own layer, and the authcrypt envelope
// inside reaches the recipient byte for byte.
func WrapForward(packed []byte, next string, route *Route) ([]byte, error) {
	if route == nil || len(route.Hops) == 0 {
		return nil, errors.New("didcomm: a route needs at least one hop")
	}
	if next == "" {
		return nil, errors.New("didcomm: forward needs the recipient's DID as next")
	}
	var probe jweJSON
	if err := json.Unmarshal(packed, &probe); err != nil || probe.Protected == "" || probe.Ciphertext == "" || len(probe.Recipients) == 0 {
		return nil, errors.New("didcomm: only an encrypted message (JWE JSON) can be forwarded")
	}

	names := make([]string, len(route.Hops))
	keys := make([][]anonRecipient, len(route.Hops))
	for i, hop := range route.Hops {
		if len(hop.Keys) == 0 {
			return nil, fmt.Errorf("didcomm: route hop %d has no keys", i)
		}
		keys[i] = make([]anonRecipient, len(hop.Keys))
		for j, k := range hop.Keys {
			if k == nil || k.pub == nil || k.Kid == "" {
				return nil, fmt.Errorf("didcomm: route hop %d key %d is not a key built with NewPeerKey", i, j)
			}
			keys[i][j] = anonRecipient{kid: k.Kid, pub: k.pub}
		}
		if i > 0 {
			name, err := hop.name()
			if err != nil {
				return nil, fmt.Errorf("didcomm: route hop %d: %w", i, err)
			}
			names[i] = name
		}
	}

	layer := packed
	for i := len(route.Hops) - 1; i >= 0; i-- {
		hopNext := next
		if i < len(route.Hops)-1 {
			hopNext = names[i+1]
		}
		plaintext, err := json.Marshal(forwardMessage{
			ID:          NewMessageID(),
			Type:        ForwardType,
			Body:        forwardBody{Next: hopNext},
			Attachments: []forwardAttachment{{Data: forwardAttachmentData{JSON: json.RawMessage(layer)}}},
		})
		if err != nil {
			return nil, err
		}
		layer, err = packAnoncrypt(plaintext, keys[i])
		if err != nil {
			return nil, err
		}
	}
	return layer, nil
}

// name is what the previous hop's forward names this hop by.
func (h Hop) name() (string, error) {
	if h.Name != "" {
		return h.Name, nil
	}
	if len(h.Keys) == 1 {
		return h.Keys[0].Kid, nil
	}
	did := bareDID(h.Keys[0].Kid)
	for _, k := range h.Keys[1:] {
		if bareDID(k.Kid) != did {
			return "", errors.New("keys of different DIDs and no Name: set Hop.Name to what the previous mediator knows this hop by")
		}
	}
	return did, nil
}
