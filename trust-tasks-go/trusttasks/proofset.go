package trusttasks

import (
	"bytes"
	"encoding/json"
	"errors"
)

// ProofOrSet is a document's proof member: one Data Integrity proof, or a
// proof set — a non-empty array of independent proofs by the issuer's keys, all
// with the same proofPurpose (SPEC.md §4.7, §4.7.4; VC Data Integrity §2.1).
//
// A consumer verifies every member, and the document's proof verifies only if
// all do, so code that looks at proofs ranges over [ProofOrSet.Proofs], never
// just one. It encodes as the object or the array it was read from. Decoding an
// empty array, or one holding anything but an object, fails: the framework
// makes that malformedRequest, never a document without a proof (§4.7.4 item
// 1).
//
// The zero value holds no proof and does not encode; build one with
// [SingleProof] or [NewProofSet].
type ProofOrSet struct {
	proofs []Proof
	set    bool
}

// ErrEmptyProofSet is returned by [NewProofSet] for no proofs, and when an
// empty set is encoded or decoded.
var ErrEmptyProofSet = errors.New("trusttasks: a proof set must hold at least one proof (SPEC §4.7.4 item 1)")

// SingleProof is a proof member holding the one proof p, written as an object.
func SingleProof(p Proof) *ProofOrSet {
	return &ProofOrSet{proofs: []Proof{p}}
}

// NewProofSet is a proof member holding proofs as a set, written as an array
// even when it holds one. No proofs is [ErrEmptyProofSet].
func NewProofSet(proofs ...Proof) (*ProofOrSet, error) {
	if len(proofs) == 0 {
		return nil, ErrEmptyProofSet
	}
	return &ProofOrSet{proofs: append([]Proof(nil), proofs...), set: true}, nil
}

// Proofs returns every proof the member carries, in document order. The slice
// is a copy.
func (p *ProofOrSet) Proofs() []Proof {
	if p == nil {
		return nil
	}
	return append([]Proof(nil), p.proofs...)
}

// IsSet reports whether the member is written as an array.
func (p *ProofOrSet) IsSet() bool { return p != nil && p.set }

// Single returns the proof when the member is a single proof object.
func (p *ProofOrSet) Single() (Proof, bool) {
	if p == nil || p.set || len(p.proofs) != 1 {
		return Proof{}, false
	}
	return p.proofs[0], true
}

// MarshalJSON writes the object, or the array for a set.
func (p ProofOrSet) MarshalJSON() ([]byte, error) {
	if len(p.proofs) == 0 {
		return nil, ErrEmptyProofSet
	}
	if !p.set {
		return json.Marshal(p.proofs[0])
	}
	return json.Marshal(p.proofs)
}

// UnmarshalJSON reads a proof object or a non-empty array of them.
func (p *ProofOrSet) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimLeft(data, " \t\r\n")
	if len(trimmed) == 0 {
		return errors.New("trusttasks: proof is empty")
	}
	switch trimmed[0] {
	case '{':
		var single Proof
		if err := json.Unmarshal(data, &single); err != nil {
			return err
		}
		*p = ProofOrSet{proofs: []Proof{single}}
		return nil
	case '[':
		var members []json.RawMessage
		if err := json.Unmarshal(data, &members); err != nil {
			return err
		}
		if len(members) == 0 {
			return ErrEmptyProofSet
		}
		proofs := make([]Proof, len(members))
		for i, m := range members {
			if t := bytes.TrimLeft(m, " \t\r\n"); len(t) == 0 || t[0] != '{' {
				return errors.New("trusttasks: every member of a proof set must be a proof object (SPEC §4.7.4 item 1)")
			}
			if err := json.Unmarshal(m, &proofs[i]); err != nil {
				return err
			}
		}
		*p = ProofOrSet{proofs: proofs, set: true}
		return nil
	default:
		return errors.New("trusttasks: proof must be a proof object or a non-empty array of them (SPEC §4.7)")
	}
}

// ErrProofIndeterminate is what a [ProofVerifier] wraps when a verification
// method could not be obtained — a controller document that could not be
// fetched, or not in time — and nothing was refuted. [ConsumeInbound] answers an
// error that errors.Is reports as ErrProofIndeterminate with indeterminate,
// which the sender may retry, rather than proofInvalid (SPEC §4.7.4).
var ErrProofIndeterminate = errors.New("trusttasks: a verification method could not be obtained")
