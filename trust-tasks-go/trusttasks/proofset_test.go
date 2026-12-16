package trusttasks_test

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"testing"

	tt "github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/trusttasks"
)

// SPEC §4.7, §4.7.4: proof is one object or a non-empty array of them.
func TestProofOrSetRoundTripsBothForms(t *testing.T) {
	member, _ := json.Marshal(testProof)
	for _, raw := range []string{
		string(member),
		"[" + string(member) + "]",
		"[" + string(member) + "," + string(member) + "]",
	} {
		var p tt.ProofOrSet
		if err := json.Unmarshal([]byte(raw), &p); err != nil {
			t.Fatalf("%s: %v", raw, err)
		}
		if p.IsSet() != strings.HasPrefix(raw, "[") {
			t.Errorf("%s: IsSet = %v", raw, p.IsSet())
		}
		out, err := json.Marshal(p)
		if err != nil || string(out) != raw {
			t.Errorf("round trip: got %s (%v), want %s", out, err, raw)
		}
	}
}

func TestProofOrSetRefusesAnEmptyOrNonObjectSet(t *testing.T) {
	for _, raw := range []string{`[]`, `["z3kg"]`, `[[{}]]`, `"z3kg"`, `3`} {
		var p tt.ProofOrSet
		if err := json.Unmarshal([]byte(raw), &p); err == nil {
			t.Errorf("%s: decoded", raw)
		}
	}
	if _, err := tt.NewProofSet(); !errors.Is(err, tt.ErrEmptyProofSet) {
		t.Errorf("NewProofSet(): %v", err)
	}
	if _, err := json.Marshal(tt.ProofOrSet{}); err == nil {
		t.Error("the zero value encoded")
	}
}

func TestADocumentCarryingAnEmptyProofSetIsMalformed(t *testing.T) {
	body := fmt.Sprintf(`{"id":"req-1","type":%q,"issuer":%q,"recipient":%q,"issuedAt":"2026-01-01T00:00:00Z","payload":{},"proof":[]}`,
		"https://trusttasks.org/spec/acl/grant/0.1", peer, me)
	var d tt.Document[json.RawMessage]
	if err := json.Unmarshal([]byte(body), &d); err == nil {
		t.Fatal("a document with proof: [] decoded")
	}
}

func TestItem7ProofSetReachesTheVerifierWhole(t *testing.T) {
	var seen json.RawMessage
	recording := verifierFunc(func(_ context.Context, doc json.RawMessage) error {
		var m map[string]json.RawMessage
		_ = json.Unmarshal(doc, &m)
		seen = m["proof"]
		return nil
	})
	set, _ := tt.NewProofSet(*testProof, *testProof)
	run(t, func(d *tt.Document[payload]) { d.Proof = set }, runOpts{
		proofPolicy: &tt.ProofPolicy{Kind: tt.ProofVerify, Verifier: recording},
	})
	var members []json.RawMessage
	if json.Unmarshal(seen, &members) != nil || len(members) != 2 {
		t.Fatalf("verifier saw %s", seen)
	}
}

// A verifier that could not obtain a key is indeterminate, not proofInvalid.
func TestItem7UnobtainableKeyMapsToIndeterminate(t *testing.T) {
	unavailable := verifierFunc(func(context.Context, json.RawMessage) error {
		return fmt.Errorf("resolve did:web:org.example: %w", tt.ErrProofIndeterminate)
	})
	outcome := run(t, func(d *tt.Document[payload]) { d.Proof = tt.SingleProof(*testProof) }, runOpts{
		proofPolicy:         &tt.ProofPolicy{Kind: tt.ProofVerify, Verifier: unavailable},
		handlerShouldNotRun: true,
	})
	wantCode(t, outcome, tt.CodeIndeterminate)
	if got := *outcome.Error.Payload.Message; got != tt.ProofIndeterminateWireMessage {
		t.Errorf("expected the constant wire message, got %q", got)
	}
}
