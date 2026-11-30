package didcomm

import (
	"crypto/ecdh"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
)

// This file rolls DIDComm v2.1 anoncrypt — ECDH-ES key agreement (RFC 7518
// §4.6, X25519 per RFC 8037) with A256KW key wrapping and A256CBC-HS512
// content encryption — for one purpose only: sealing the
// routing/2.0/forward layers a mediator opens (forward.go). It is a send-side
// primitive. The binding's receive side stays authcrypt-only (binding §2, §4):
// UnpackTrustTask refuses an ECDH-ES envelope, and nothing in this module
// opens one.

const algAnoncrypt = "ECDH-ES+A256KW"

// anoncryptHeader is the protected header of an anoncrypt JWE. Unlike
// authcrypt's there is no sender, so no skid, and no apu: DIDComm v2.1
// ("ECDH-ES key wrapping and common protected headers") leaves apu out of
// anoncrypt, and an absent apu is the empty PartyUInfo in the Concat KDF —
// what affinidi, askar and didcomm-rust write and read.
type anoncryptHeader struct {
	Typ string `json:"typ"`
	Alg string `json:"alg"`
	Enc string `json:"enc"`
	Apv string `json:"apv"`
	Epk epk    `json:"epk"`
}

// anonRecipient is one key an anoncrypt JWE is sealed to.
type anonRecipient struct {
	kid string
	pub *ecdh.PublicKey
}

// packAnoncrypt seals plaintext to every recipient key, with no sender. One
// ephemeral key and one CEK serve all recipients; each recipient entry wraps
// the CEK under its own KEK.
//
// ECDH-ES differs from authcrypt's ECDH-1PU in three places, each of which
// is a KDF input, so getting one wrong fails the recipient's unwrap:
//
//   - Z is the ephemeral-static secret alone (no static-static half);
//   - AlgorithmID is "ECDH-ES+A256KW" and PartyUInfo is empty;
//   - there is no tag-in-KDF: the KEK does not depend on the content tag, so
//     the order of key wrapping and content encryption does not matter.
//
// PartyVInfo is the same DIDComm convention as authcrypt: SHA-256 of the
// sorted recipient kids joined by ".".
func packAnoncrypt(plaintext []byte, recipients []anonRecipient) ([]byte, error) {
	if len(recipients) == 0 {
		return nil, errors.New("didcomm: anoncrypt needs at least one recipient key")
	}
	kids := make([]string, len(recipients))
	seen := make(map[string]bool, len(recipients))
	for i, r := range recipients {
		if r.kid == "" || r.pub == nil {
			return nil, errors.New("didcomm: an anoncrypt recipient has no kid or key")
		}
		if seen[r.kid] {
			return nil, fmt.Errorf("didcomm: anoncrypt recipient %s is named twice", r.kid)
		}
		seen[r.kid] = true
		kids[i] = r.kid
	}

	ephemeral, err := ecdh.X25519().GenerateKey(rand.Reader)
	if err != nil {
		return nil, err
	}
	apv := computeAPV(kids)
	header := anoncryptHeader{
		Typ: mediaTypeEncrypted,
		Alg: algAnoncrypt,
		Enc: encA256CBC,
		Apv: b64.EncodeToString(apv),
		Epk: epk{Kty: "OKP", Crv: "X25519", X: b64.EncodeToString(ephemeral.PublicKey().Bytes())},
	}
	protectedJSON, err := json.Marshal(header)
	if err != nil {
		return nil, err
	}
	protectedB64 := b64.EncodeToString(protectedJSON)

	cek := make([]byte, cekLen)
	if _, err := rand.Read(cek); err != nil {
		return nil, err
	}
	iv, ciphertext, tag, err := encryptA256CBCHS512(cek, plaintext, []byte(protectedB64))
	if err != nil {
		return nil, err
	}

	entries := make([]recipient, 0, len(recipients))
	for _, r := range recipients {
		z, err := ephemeral.ECDH(r.pub)
		if err != nil {
			return nil, fmt.Errorf("didcomm: ephemeral ECDH with %s: %w", r.kid, err)
		}
		kek := concatKDF(z, []byte(algAnoncrypt), nil, apv, kekBits, nil)
		wrapped, err := aesKeyWrap(kek, cek)
		if err != nil {
			return nil, err
		}
		entries = append(entries, recipient{Header: recipientHeader{Kid: r.kid}, EncryptedKey: b64.EncodeToString(wrapped)})
	}

	return json.Marshal(jweJSON{
		Protected:  protectedB64,
		Recipients: entries,
		IV:         b64.EncodeToString(iv),
		Ciphertext: b64.EncodeToString(ciphertext),
		Tag:        b64.EncodeToString(tag),
	})
}
