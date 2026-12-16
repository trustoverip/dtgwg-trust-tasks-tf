package proof

import (
	"context"
	"encoding/json"
	"errors"
	"testing"
)

// Proof sets (SPEC §4.7.4).

func setDoc(t *testing.T) (json.RawMessage, *Signer) {
	t.Helper()
	signer := seededSigner(t, Ed25519, 9)
	doc, err := SignSet(grant(t, signer.DID, "admin"), []*Signer{signer, signer}, SignOptions{})
	if err != nil {
		t.Fatalf("SignSet: %v", err)
	}
	return doc, signer
}

func mutateMember(t *testing.T, doc json.RawMessage, index int, member, value string) json.RawMessage {
	t.Helper()
	var m map[string]any
	if err := json.Unmarshal(doc, &m); err != nil {
		t.Fatal(err)
	}
	m["proof"].([]any)[index].(map[string]any)[member] = value
	out, _ := json.Marshal(m)
	return out
}

func failureKind(err error) FailureKind {
	var e *Error
	if errors.As(err, &e) {
		return e.Kind
	}
	return ""
}

func TestProofSetSignsAndVerifies(t *testing.T) {
	doc, _ := setDoc(t)
	var m struct{ Proof []map[string]any }
	if err := json.Unmarshal(doc, &m); err != nil || len(m.Proof) != 2 {
		t.Fatalf("expected a two-member set: %s", doc)
	}
	if err := NewVerifier().Verify(context.Background(), doc); err != nil {
		t.Fatalf("Verify: %v", err)
	}
}

func TestProofSetIsAllOrNothing(t *testing.T) {
	for _, index := range []int{0, 1} {
		doc, _ := setDoc(t)
		tampered := mutateMember(t, doc, index, "created", "2026-01-01T00:00:00Z")
		if err := NewVerifier().Verify(context.Background(), tampered); err == nil {
			t.Errorf("member %d tampered: verified", index)
		}
		unsupported := mutateMember(t, doc, index, "cryptosuite", "mldsa65-jcs-2024")
		if got := failureKind(NewVerifier().Verify(context.Background(), unsupported)); got != UnsupportedCryptosuite {
			t.Errorf("member %d unsupported: %s", index, got)
		}
	}
}

func TestProofSetStructuralRules(t *testing.T) {
	doc, _ := setDoc(t)
	for name, bad := range map[string]json.RawMessage{
		"previousProof": mutateMember(t, doc, 1, "previousProof", "urn:uuid:p1"),
		"mixed purpose": mutateMember(t, doc, 1, "proofPurpose", "assertionMethod"),
	} {
		if got := failureKind(NewVerifier().Verify(context.Background(), bad)); got != MalformedProof {
			t.Errorf("%s: %s", name, got)
		}
	}
	var m map[string]any
	_ = json.Unmarshal(doc, &m)
	for name, proof := range map[string]any{"empty": []any{}, "non-object member": []any{m["proof"].([]any)[0], "z3kg"}} {
		m["proof"] = proof
		bad, _ := json.Marshal(m)
		if got := failureKind(NewVerifier().Verify(context.Background(), bad)); got != MalformedProof {
			t.Errorf("%s: %s", name, got)
		}
	}
}

func TestSignSetRefusesNoSignersAndAStranger(t *testing.T) {
	signer := seededSigner(t, Ed25519, 9)
	if _, err := SignSet(grant(t, signer.DID, "admin"), nil, SignOptions{}); err == nil {
		t.Error("no signers: signed")
	}
	if _, err := SignSet(grant(t, signer.DID, "admin"), []*Signer{signer, seededSigner(t, Ed25519, 10)}, SignOptions{}); err == nil {
		t.Error("a signer that is not the issuer: signed")
	}
}
