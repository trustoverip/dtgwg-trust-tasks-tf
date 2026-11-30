package didcomm

import (
	"bytes"
	"crypto/ecdh"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"testing"
)

// openAnoncrypt is a mediator's side of one forward layer, for these tests
// only: the module itself opens no anoncrypt envelope (binding §2, §4). It is
// written from RFC 7518 §4.6 independently of packAnoncrypt's header handling,
// and checks the apv commitment the same way unpackAuthcrypt does.
func openAnoncrypt(t *testing.T, wire []byte, kid string, priv *ecdh.PrivateKey) []byte {
	t.Helper()
	var env jweJSON
	if err := json.Unmarshal(wire, &env); err != nil {
		t.Fatalf("layer is not JWE JSON: %v", err)
	}
	protectedJSON, err := b64.DecodeString(env.Protected)
	if err != nil {
		t.Fatal(err)
	}
	var header map[string]any
	if err := json.Unmarshal(protectedJSON, &header); err != nil {
		t.Fatal(err)
	}
	if header["alg"] != algAnoncrypt || header["enc"] != encA256CBC || header["typ"] != mediaTypeEncrypted {
		t.Fatalf("layer header = %v", header)
	}
	for _, absent := range []string{"skid", "apu"} {
		if _, ok := header[absent]; ok {
			t.Fatalf("anoncrypt header carries %q", absent)
		}
	}
	epkJSON := header["epk"].(map[string]any)
	epkBytes, err := b64.DecodeString(epkJSON["x"].(string))
	if err != nil {
		t.Fatal(err)
	}
	ephemeral, err := ecdh.X25519().NewPublicKey(epkBytes)
	if err != nil {
		t.Fatal(err)
	}
	apv, err := b64.DecodeString(header["apv"].(string))
	if err != nil {
		t.Fatal(err)
	}
	kids := make([]string, 0, len(env.Recipients))
	for _, r := range env.Recipients {
		kids = append(kids, r.Header.Kid)
	}
	if !bytes.Equal(apv, computeAPV(kids)) {
		t.Fatal("apv does not commit to the recipient kids")
	}
	rec, ok := findRecipient(env.Recipients, kid)
	if !ok {
		t.Fatalf("no recipient entry for %s", kid)
	}
	wrapped, _ := b64.DecodeString(rec.EncryptedKey)
	z, err := priv.ECDH(ephemeral)
	if err != nil {
		t.Fatal(err)
	}
	kek := concatKDF(z, []byte(algAnoncrypt), nil, apv, kekBits, nil)
	cek, err := aesKeyUnwrap(kek, wrapped)
	if err != nil {
		t.Fatalf("key unwrap for %s: %v", kid, err)
	}
	iv, _ := b64.DecodeString(env.IV)
	ct, _ := b64.DecodeString(env.Ciphertext)
	tag, _ := b64.DecodeString(env.Tag)
	pt, err := decryptA256CBCHS512(cek, iv, ct, tag, []byte(env.Protected))
	if err != nil {
		t.Fatal(err)
	}
	return pt
}

// peelForward reads a forward plaintext: its next and the inner layer.
func peelForward(t *testing.T, plaintext []byte) (string, []byte) {
	t.Helper()
	var fwd struct {
		ID   string `json:"id"`
		Type string `json:"type"`
		Body struct {
			Next string `json:"next"`
		} `json:"body"`
		Attachments []struct {
			Data struct {
				JSON json.RawMessage `json:"json"`
			} `json:"data"`
		} `json:"attachments"`
	}
	if err := json.Unmarshal(plaintext, &fwd); err != nil {
		t.Fatal(err)
	}
	if fwd.Type != ForwardType || fwd.ID == "" || len(fwd.Attachments) != 1 {
		t.Fatalf("not a forward: %s", plaintext)
	}
	return fwd.Body.Next, fwd.Attachments[0].Data.JSON
}

// mediatorKey is a routing key: its PeerKey for the sender, its private key
// for the test's mediator.
func mediatorKey(t *testing.T, kid string, scalar byte) (*PeerKey, *ecdh.PrivateKey) {
	t.Helper()
	priv, err := ecdh.X25519().NewPrivateKey(bytes.Repeat([]byte{scalar}, 32))
	if err != nil {
		t.Fatal(err)
	}
	pk, err := NewPeerKey(kid, priv.PublicKey().Bytes())
	if err != nil {
		t.Fatal(err)
	}
	return pk, priv
}

func TestForwardRoundTripOneHop(t *testing.T) {
	alice, alicePub := party(t, "did:example:alice")
	bob, bobPub := party(t, "did:example:bob")
	medPub, medPriv := mediatorKey(t, "did:example:mediator#key-x25519-1", 0x21)
	doc := echoDoc(defaultID, "via a mediator", nil)

	wire, err := PackTrustTaskWith(doc, alice, bobPub, PackOptions{Route: RouteVia(medPub)})
	if err != nil {
		t.Fatal(err)
	}
	// The outer layer is not authcrypt: the recipient's unpack refuses it, and
	// it advertises no sender.
	var envErr *EnvelopeError
	if _, err := UnpackTrustTask(wire, bob, resolverFor(alice.DID, alicePub)); !errors.As(err, &envErr) || envErr.Failure != FailNotAuthcrypt {
		t.Fatalf("recipient opened the forward layer: %v", err)
	}
	if got := AdvertisedSender(wire); got != "" {
		t.Fatalf("forward layer advertises sender %q", got)
	}

	next, inner := peelForward(t, openAnoncrypt(t, wire, medPub.Kid, medPriv))
	if next != bob.DID {
		t.Fatalf("next = %q, want %q", next, bob.DID)
	}
	unpacked, err := UnpackTrustTask(inner, bob, resolverFor(alice.DID, alicePub))
	if err != nil {
		t.Fatal(err)
	}
	if unpacked.Transport.Peer != alice.DID || !jsonEqual(unpacked.Document, doc) {
		t.Fatalf("unpacked = %+v", unpacked)
	}
}

func TestForwardTwoHopsAndMultiKeyHop(t *testing.T) {
	alice, alicePub := party(t, "did:example:alice")
	bob, bobPub := party(t, "did:example:bob")
	m1a, m1aPriv := mediatorKey(t, "did:example:mediator1#key-1", 0x21)
	m1b, m1bPriv := mediatorKey(t, "did:example:mediator1#key-2", 0x23)
	m2, m2Priv := mediatorKey(t, "did:example:mediator2#key-1", 0x25)
	route := &Route{Hops: []Hop{{Keys: []*PeerKey{m1a, m1b}}, {Keys: []*PeerKey{m2}}}}

	reply := echoDoc(defaultID, "a reply, routed", nil)
	wire, err := PackReplyWith(alice, bobPub, reply, PackOptions{Route: route})
	if err != nil {
		t.Fatal(err)
	}
	// Either key of the first mediator opens the outer layer, to the same inner.
	next1a, inner1a := peelForward(t, openAnoncrypt(t, wire, m1a.Kid, m1aPriv))
	next1b, inner1b := peelForward(t, openAnoncrypt(t, wire, m1b.Kid, m1bPriv))
	if next1a != m2.Kid || next1b != m2.Kid || !bytes.Equal(inner1a, inner1b) {
		t.Fatalf("hop 1: next %q / %q", next1a, next1b)
	}
	next2, inner2 := peelForward(t, openAnoncrypt(t, inner1a, m2.Kid, m2Priv))
	if next2 != bob.DID {
		t.Fatalf("hop 2 next = %q", next2)
	}
	unpacked, err := UnpackTrustTask(inner2, bob, resolverFor(alice.DID, alicePub))
	if err != nil {
		t.Fatal(err)
	}
	if !jsonEqual(unpacked.Document, reply) {
		t.Fatal("document differs after two hops")
	}
}

func TestHopNames(t *testing.T) {
	a, _ := mediatorKey(t, "did:example:m#key-1", 0x21)
	b, _ := mediatorKey(t, "did:example:m#key-2", 0x23)
	c, _ := mediatorKey(t, "did:example:other#key-1", 0x25)
	for _, tc := range []struct {
		hop  Hop
		want string
	}{
		{Hop{Keys: []*PeerKey{a}}, "did:example:m#key-1"},
		{Hop{Keys: []*PeerKey{a, b}}, "did:example:m"},
		{Hop{Name: "did:example:named", Keys: []*PeerKey{a, c}}, "did:example:named"},
	} {
		if got, err := tc.hop.name(); err != nil || got != tc.want {
			t.Errorf("name() = %q, %v; want %q", got, err, tc.want)
		}
	}
	if _, err := (Hop{Keys: []*PeerKey{a, c}}).name(); err == nil {
		t.Error("keys of two DIDs and no Name were named")
	}
}

func TestWrapForwardRefusals(t *testing.T) {
	alice, _ := party(t, "did:example:alice")
	_, bobPub := party(t, "did:example:bob")
	med, _ := mediatorKey(t, "did:example:mediator#key-1", 0x21)
	other, _ := mediatorKey(t, "did:example:other#key-1", 0x23)
	packed, err := PackTrustTask(echoDoc(defaultID, "x", nil), alice, bobPub)
	if err != nil {
		t.Fatal(err)
	}
	for name, tc := range map[string]struct {
		packed []byte
		next   string
		route  *Route
	}{
		"nil route":         {packed, "did:example:bob", nil},
		"no hops":           {packed, "did:example:bob", &Route{}},
		"empty hop":         {packed, "did:example:bob", &Route{Hops: []Hop{{}}}},
		"nil key":           {packed, "did:example:bob", RouteVia(nil)},
		"unbuilt key":       {packed, "did:example:bob", RouteVia(&PeerKey{Kid: "did:example:m#k"})},
		"duplicate kid":     {packed, "did:example:bob", &Route{Hops: []Hop{{Keys: []*PeerKey{med, med}}}}},
		"unnamed later hop": {packed, "did:example:bob", &Route{Hops: []Hop{{Keys: []*PeerKey{med}}, {Keys: []*PeerKey{med, other}}}}},
		"no next":           {packed, "", RouteVia(med)},
		"plaintext":         {[]byte(`{"id":"x","type":"t","body":{}}`), "did:example:bob", RouteVia(med)},
		"not JSON":          {[]byte("nope"), "did:example:bob", RouteVia(med)},
	} {
		if _, err := WrapForward(tc.packed, tc.next, tc.route); err == nil {
			t.Errorf("%s: wrapped", name)
		}
	}
	// No route is no wrapping: PackTrustTaskWith is PackTrustTask.
	wire, err := PackTrustTaskWith(echoDoc(defaultID, "x", nil), alice, bobPub, PackOptions{})
	if err != nil || AdvertisedSender(wire) != alice.DID {
		t.Fatalf("unrouted pack: %v", err)
	}
}

// TestWriteForwardInteropFixture regenerates the Go → affinidi forward vector
// that trust-tasks-didcomm/tests/interop.rs opens. It runs only when
// TRUST_TASKS_WRITE_FORWARD_FIXTURE is set:
//
//	TRUST_TASKS_WRITE_FORWARD_FIXTURE=1 go test -run TestWriteForwardInteropFixture .
func TestWriteForwardInteropFixture(t *testing.T) {
	if os.Getenv("TRUST_TASKS_WRITE_FORWARD_FIXTURE") == "" {
		t.Skip("set TRUST_TASKS_WRITE_FORWARD_FIXTURE to regenerate the forward interop fixture")
	}
	scalar := func(b byte) []byte { return bytes.Repeat([]byte{b}, 32) }
	senderKid, recipientKid := "did:example:alice#key-x25519-1", "did:example:bob#key-x25519-1"
	sender, err := NewIdentity("did:example:alice", senderKid, scalar(0x11))
	if err != nil {
		t.Fatal(err)
	}
	recipientPriv, _ := ecdh.X25519().NewPrivateKey(scalar(0x13))
	recipient, _ := NewPeerKey(recipientKid, recipientPriv.PublicKey().Bytes())

	type fixtureKey struct {
		Kid        string `json:"kid"`
		PrivX25519 string `json:"privX25519"`
	}
	type fixtureHop struct {
		// Next is the `next` this hop's forward names; Keys open its layer.
		Next string       `json:"next"`
		Keys []fixtureKey `json:"keys"`
	}
	hopSpecs := []struct {
		kids    []string
		scalars []byte
	}{
		// The first mediator is reached through both of its key-agreement keys.
		{[]string{"did:example:mediator1#key-x25519-1", "did:example:mediator1#key-x25519-2"}, []byte{0x15, 0x17}},
		{[]string{"did:example:mediator2#key-x25519-1"}, []byte{0x19}},
	}
	route := &Route{}
	var hops []fixtureHop
	for _, h := range hopSpecs {
		var hop Hop
		var fh fixtureHop
		for i, kid := range h.kids {
			priv, _ := ecdh.X25519().NewPrivateKey(scalar(h.scalars[i]))
			pk, _ := NewPeerKey(kid, priv.PublicKey().Bytes())
			hop.Keys = append(hop.Keys, pk)
			fh.Keys = append(fh.Keys, fixtureKey{Kid: kid, PrivX25519: hex.EncodeToString(scalar(h.scalars[i]))})
		}
		route.Hops = append(route.Hops, hop)
		hops = append(hops, fh)
	}
	hops[0].Next = "did:example:mediator2#key-x25519-1"
	hops[1].Next = "did:example:bob"

	doc := json.RawMessage(`{"id":"urn:uuid:00000000-0000-4000-8000-000000000002","type":"https://trusttasks.org/spec/example/echo/0.1","issuedAt":"2026-06-01T12:00:00Z","payload":{"text":"hello from go, via two mediators"}}`)
	wire, err := PackTrustTaskWith(doc, sender, recipient, PackOptions{Route: route})
	if err != nil {
		t.Fatal(err)
	}
	out, err := json.MarshalIndent(map[string]any{
		"senderKid":           senderKid,
		"senderPubX25519":     hex.EncodeToString(sender.priv.PublicKey().Bytes()),
		"recipientDid":        "did:example:bob",
		"recipientKid":        recipientKid,
		"recipientPrivX25519": hex.EncodeToString(scalar(0x13)),
		"hops":                hops,
		"jwe":                 string(wire),
	}, "", "  ")
	if err != nil {
		t.Fatal(err)
	}
	path := filepath.Join("..", "..", "trust-tasks-didcomm", "tests", "fixtures", "go-forward-interop.json")
	if err := os.WriteFile(path, append(out, '\n'), 0o644); err != nil {
		t.Fatal(err)
	}
	t.Logf("wrote %s (%d bytes)", path, len(out))
}
