package tsp

import (
	"errors"
	"fmt"

	tsp "github.com/affinidi/affinidi-tsp-go"
)

// PackTrustTaskNested seals document Direct from sender to the final receiver,
// then wraps that message in an outer nested message (an XHOP payload with no
// hops) sealed from sender to intermediary — metadata-privacy carriage (§5,
// TSP 1.0 §5).
//
// On the wire the intermediary (typically the receiver's mediator) sees only an
// outer message addressed to itself; it opens that layer and forwards the inner
// Direct message, sealed end to end to receiver. The receiver opens the inner
// message with [UnpackTrustTask] or [Receive] exactly as a direct one: nothing
// changes on the consumer side. Both receiver and intermediary must carry an
// encryption key.
func PackTrustTaskNested(document any, sender *tsp.PrivateIdentity, receiver, intermediary *tsp.Identity) ([]byte, error) {
	env, err := NewEnvelope(document)
	if err != nil {
		return nil, err
	}
	return PackEnvelopeNested(env, sender, receiver, intermediary)
}

// PackEnvelopeNested is [PackTrustTaskNested] for an [Envelope] the caller
// built — one carrying a deliveryId, say ([PackEnvelope]). The delivery id is
// sealed in the inner message, so only receiver sees it.
func PackEnvelopeNested(envelope *Envelope, sender *tsp.PrivateIdentity, receiver, intermediary *tsp.Identity) ([]byte, error) {
	if err := requireEncryptionKey(intermediary, "intermediary"); err != nil {
		return nil, err
	}
	inner, err := sealDirect(envelope, sender, receiver)
	if err != nil {
		return nil, err
	}
	return seal(sender, intermediary, &tsp.HOP{Inner: inner})
}

// PackTrustTaskRouted seals document Direct from sender to the final receiver,
// then wraps that message in a routed message (an XHOP payload naming the
// onward route) sealed from sender to firstHop (§5).
//
// The relay path is firstHop followed by onwardRoute, which lists the VIDs the
// message is forwarded through and ends at receiver's VID. Each hop opens its
// layer and forwards the inner message; only receiver can open the Trust Task,
// with [UnpackTrustTask] or [Receive] exactly as a direct one. onwardRoute must
// name at least one VID and at most [tsp.MaxHops]; receiver and firstHop must
// carry an encryption key.
func PackTrustTaskRouted(document any, sender *tsp.PrivateIdentity, receiver, firstHop *tsp.Identity, onwardRoute []string) ([]byte, error) {
	env, err := NewEnvelope(document)
	if err != nil {
		return nil, err
	}
	return PackEnvelopeRouted(env, sender, receiver, firstHop, onwardRoute)
}

// PackEnvelopeRouted is [PackTrustTaskRouted] for an [Envelope] the caller
// built — one carrying a deliveryId, say ([PackEnvelope]). A hop that accepts
// or forwards the message is not the consumer (binding §2.1): only the
// consumer's receipt is evidence of delivery.
func PackEnvelopeRouted(envelope *Envelope, sender *tsp.PrivateIdentity, receiver, firstHop *tsp.Identity, onwardRoute []string) ([]byte, error) {
	if len(onwardRoute) == 0 {
		// An XHOP with no hops is a nested message, not a routed one.
		return nil, errors.New("tsp: a routed message needs an onward route; use PackEnvelopeNested for nested carriage")
	}
	if len(onwardRoute) > tsp.MaxHops {
		return nil, fmt.Errorf("tsp: onward route of %d hops exceeds %d", len(onwardRoute), tsp.MaxHops)
	}
	if err := requireEncryptionKey(firstHop, "first hop"); err != nil {
		return nil, err
	}
	inner, err := sealDirect(envelope, sender, receiver)
	if err != nil {
		return nil, err
	}
	return seal(sender, firstHop, &tsp.HOP{Hops: append([]string(nil), onwardRoute...), Inner: inner})
}
