package didcomm

import "sort"

// SenderAllowlist is the set of sender DIDs a consumer opens Trust Task
// envelopes from ([UnpackTrustTaskFrom], [Consumer.AllowedSenders]).
//
// It is checked against the DID the envelope's skid names before the sender
// is resolved or anything is decrypted, so an unlisted sender costs no
// resolution and no cryptography; the sender authcrypt authenticates is then
// checked against it again. An empty or nil allowlist permits nothing.
type SenderAllowlist struct {
	allowed map[string]struct{}
}

// NewSenderAllowlist is an allowlist of exactly these sender DIDs (bare DIDs,
// no #fragment).
func NewSenderAllowlist(dids ...string) *SenderAllowlist {
	a := &SenderAllowlist{allowed: make(map[string]struct{}, len(dids))}
	for _, did := range dids {
		a.allowed[did] = struct{}{}
	}
	return a
}

// Allow adds one permitted sender DID, and returns the allowlist.
func (a *SenderAllowlist) Allow(did string) *SenderAllowlist {
	if a.allowed == nil {
		a.allowed = map[string]struct{}{}
	}
	a.allowed[did] = struct{}{}
	return a
}

// Permits reports whether did may send this consumer a Trust Task. A nil
// allowlist permits nothing.
func (a *SenderAllowlist) Permits(did string) bool {
	if a == nil {
		return false
	}
	_, ok := a.allowed[did]
	return ok
}

// Allowed is the permitted sender DIDs, sorted.
func (a *SenderAllowlist) Allowed() []string {
	if a == nil {
		return nil
	}
	out := make([]string, 0, len(a.allowed))
	for did := range a.allowed {
		out = append(out, did)
	}
	sort.Strings(out)
	return out
}
