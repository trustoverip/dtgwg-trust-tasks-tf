---
slug: vta/dids/resolve
version: "0.3"
extends: "0.2"
title: "VTA DIDs — Resolve"
summary: "A holder's wallet asks its own VTA to resolve any DID under a public-hosts-only egress policy, so a client that cannot vet DNS answers never fetches a DID host itself."
status: draft
targetFrameworkVersion: "0.7.0"
category: did-management
keywords:
  - vta
  - did
  - resolve
  - did resolution
  - ssrf
  - dns rebinding
  - egress policy
parties:
  - role: Holder
    requirement: REQUIRED
    member: issuer
    identifierScope: any
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: OPTIONAL
  rationale: "A read with no state change for the caller to be held to; the transport's authenticated sender is what the VTA checks, and the answer is public DID material any resolver could reproduce."
sideEffects:
  level: none
  rationale: "Resolution changes no record the VTA keeps for anyone. The VTA's outbound fetches and any document cache it fills are an implementation detail with no effect a caller can rely on."
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: personal
  rationale: "The response is a public DID document and its resolution metadata. The request is personal: which DIDs a holder resolves, and when, maps who they deal with."
retention:
  class: transient
  rationale: "The VTA needs the request only while it resolves. A document cache is keyed by DID, not by caller, and is not a record of the request."
maxDocumentBytes:
  request: 65536
  response: 262144
  rationale: "The request is one DID of at most 8,192 characters and an optional version selector, plus envelope and proof; 64 KiB leaves room for a post-quantum issuer, whose DID (up to 8,192 characters), proof verification method (a DID URL, up to 16,384) and ML-DSA-87 signature, with the DID to resolve, come to under 40 KiB. The response carries one DID document and its metadata; 256 KiB holds a document with many verification methods and services, and is the same bound the VTA applies to what it fetches."
errorCodes:
  - code: "vta/dids/resolve:invalidDid"
    meaning: "The DID is well-formed DID syntax but not a valid identifier of its method (a malformed SCID, a did:key that is not a multibase key, a did:web host that is not a domain name), or the request carries both versionTime and versionId."
    retryable: false
  - code: "vta/dids/resolve:unsupportedMethod"
    meaning: "The VTA does not resolve this DID method, or does not support the version selection (versionTime or versionId) the request asked of it."
    retryable: false
  - code: "vta/dids/resolve:notFound"
    meaning: "The method answered authoritatively that the DID, or the version asked for, does not exist."
    retryable: false
  - code: "vta/dids/resolve:resolutionFailed"
    meaning: "The VTA could not obtain or verify the document. Covers every network, egress-policy, size, time and verification failure alike, and says nothing about which."
    retryable: true
  - code: "vta/dids/resolve:rateLimited"
    meaning: "The caller has made more resolution requests than the VTA allows it in the current window. The error's retryAfter says when to try again."
    retryable: true
uncheckedRules:
  - member: "/properties/versionTime"
    rule: "A request carries at most one of `versionTime` and `versionId`."
    source: "vta/dids/resolve 0.1, Conformance"
related:
  - vta/dids/get
  - vta/dids/methods/list
---

## Abstract

**VTA DIDs — Resolve** lets a holder ask their own VTA to resolve a DID — any DID, not
only one the VTA holds — and returns the [W3C DID Resolution](https://www.w3.org/TR/did-resolution/)
result: the DID document, its document metadata and the resolution metadata.

It exists for security. Resolving a web-hosted DID (`did:webvh`, `did:webs`, `did:web`)
means fetching from a host the DID names, and a client that cannot see what that name
resolves to cannot stop it resolving to its own loopback interface, the local network or a
cloud metadata endpoint. A browser extension is such a client: the browser offers it no way
to vet a DNS answer before it connects, so a DID whose host rebinds to `127.0.0.1` or
`169.254.169.254` turns the wallet into a request forger against the user's own machine and
network. This task moves the fetch to the VTA, which can vet every address it connects to,
and makes doing so a conformance requirement.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.2

- `did` admits up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- `maxDocumentBytes.request` rises from 32 KiB to 64 KiB, so a request from a post-quantum `did:peer:2` issuer naming the longest DID to resolve still fits. A larger maximum is a loosened bound.
- Nothing else changes. A larger maximum only loosens a bound, so every 0.2 document is a 0.3 document and this version declares `extends: "0.2"`.

## Changes from 0.1 to 0.2

- `did` admits up to 4,096 characters (was 2,048), the bound the registry sets for every DID member, so an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) can be resolved. It is still a DID, not a DID URL.
- `maxDocumentBytes.request` rises from 8,192 to 32,768: the request carries the DID to resolve, and a request from an ML-DSA-87 `did:key` issuer carries that DID again as `issuer` and as its proof's verification method (a DID URL that repeats the key) beside an ML-DSA-87 signature. The response bound is unchanged.
- Nothing else changes. Both are larger maxima, which only loosen a bound, so every 0.1 document is a 0.2 document and this version declares `extends: "0.1"`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

### Resolution

A conforming **consumer** (the VTA):

1. **MUST** resolve `did` by the rules of its method, including the method's own
   verification (a `did:webvh` log's hash chain, SCID and signatures; a `did:webs` key
   event log), and **MUST NOT** return a document that fails it.
2. **MUST** answer a deactivated DID with a response whose `didDocumentMetadata` carries
   `deactivated: true`, as DID Resolution does, not with an error.
3. **MUST** honour `versionTime` and `versionId` where the method defines versions, and
   **MUST** answer `vta/dids/resolve:unsupportedMethod` when it cannot, rather than
   silently returning the current version.
4. **MUST** answer `vta/dids/resolve:invalidDid` to a request that carries both
   `versionTime` and `versionId`. The schema does not check this.
5. **SHOULD** resolve `did:webvh`, `did:webs`, `did:web`, `did:key` and `did:peer`, and
   **MAY** resolve other methods. A method it does not resolve is
   `vta/dids/resolve:unsupportedMethod`.
6. **MUST NOT** place an `error` member in `didResolutionMetadata`; a resolution that
   failed is a `trust-task-error`.

### Egress policy

Every network request the VTA makes to resolve a DID — the document or log itself, a
`did:webvh` witness or watcher file, a `did:webs` key event log or OOBI, and every
redirect of any of them — is subject to these rules. They are the point of this task, and
a VTA that cannot meet them **MUST NOT** serve it.

7. The VTA **MUST** connect only to **public** addresses. It **MUST** refuse, at least:
   - loopback (`127.0.0.0/8`, `::1`) and unspecified (`0.0.0.0/8`, `::`) addresses;
   - private-use addresses ([RFC 1918](https://www.rfc-editor.org/rfc/rfc1918): `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`);
   - link-local addresses (`169.254.0.0/16`, `fe80::/10`), which include the common cloud
     metadata address `169.254.169.254`;
   - shared address space ([RFC 6598](https://www.rfc-editor.org/rfc/rfc6598) CGNAT, `100.64.0.0/10`);
   - IPv6 unique local addresses ([RFC 4193](https://www.rfc-editor.org/rfc/rfc4193), `fc00::/7`), which include the IPv6 metadata address `fd00:ec2::254`;
   - multicast, broadcast, documentation, benchmarking and reserved ranges; and
   - an IPv6 address that embeds an IPv4 address (IPv4-mapped `::ffff:0:0/96`, the NAT64
     well-known prefix `64:ff9b::/96`) where the embedded address is one of the above.

   It **MUST** also refuse host names that name a metadata service (such as
   `metadata.google.internal`) whatever they resolve to.
8. The VTA **MUST** apply rule 7 to **every address a name resolves to** and **MUST**
   connect to an address it vetted, not resolve the name again at connect time. This is
   what defeats DNS rebinding: a name that answers with a public address for the check and
   a private one for the connection never reaches the private one. A literal IP address in
   a DID is vetted the same way.
9. The VTA **MUST** vet the target of every redirect by rules 7 and 8 before following it,
   **MUST NOT** follow a redirect to a different host (or a different scheme or port), and
   **MUST** bound the number of redirects it follows.
10. The VTA **MUST** fetch web-hosted DID material over HTTPS with certificate
    verification, and **MUST NOT** fall back to HTTP.
11. The VTA **MUST** bound each resolution in time (connection, response, and the whole
    resolution including every fetch it needs) and in size (every response body it reads,
    and the document it returns, within the `maxDocumentBytes` response bound of this
    specification). It **MUST** stop reading a body that exceeds its bound, not read it
    and then discard it.
12. An operator **MAY** configure a VTA to allow private addresses — a development
    deployment resolving DIDs on a local network — but that setting **MUST** be off by
    default and **MUST NOT** be selectable by a caller. Nothing in the request can relax
    this policy.

### Failures

13. Every failure in rules 7 to 11 — an address refused by policy, a name that does not
    resolve, a connection refused or timed out, a TLS failure, a redirect refused, a body
    over its bound — and every verification failure of rule 1 **MUST** be answered with
    `vta/dids/resolve:resolutionFailed`, and the VTA **MUST NOT** let these causes be told
    apart by the answer: no `message` or `details` naming an address, a host, a port, a
    status code, a TLS error or which rule refused. An answer that said "refused: private
    address" would tell the caller what a name resolves to inside the VTA's network, which
    is the information this task exists to withhold. The VTA **SHOULD** also avoid letting
    the time it takes to fail distinguish a refused address from an unreachable one where
    it can. It logs the cause for its operator ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)).
14. The VTA **MUST** answer `vta/dids/resolve:notFound` only when the method answered
    authoritatively that the DID or version does not exist (an HTTP 404 from a vetted
    public host for a web-hosted method, a `did:webvh` log with no entry for the
    `versionId` asked for). It **MUST NOT** answer `notFound` for a host it refused to
    contact.

### Rate limiting

15. The VTA **SHOULD** limit how many resolutions each caller may request in a window, and
    answer the excess with `vta/dids/resolve:rateLimited` carrying the framework's
    `retryAfter` ([SPEC §8.2](/SPEC.md#82-error-payload)). A resolution fans out into
    outbound requests the caller does not pay for, so an unbounded caller can use the VTA
    to load a third-party host.

### Producer

A conforming **producer** (the holder's wallet) **SHOULD** use this task instead of
fetching a web-hosted DID itself whenever it cannot vet the address it connects to, as a
browser extension cannot. It **MUST NOT** treat `resolutionFailed` as evidence that a DID
does not exist.

## Authorization

Authority is **being an authenticated holder of the VTA** — the same entitlement that
admits any other wallet task to it, such as
[`vta/dids/methods/list`](../../methods/list/0.1/spec.md). No context access is needed,
because the task reads nothing the VTA holds: it fetches public material on the caller's
behalf. The VTA **MUST NOT** serve it to an unauthenticated sender; an open resolver is an
open proxy into whatever the egress policy fails to catch.

Verifying the producer's VID or `proof` establishes *who is asking*, never *what they may
do* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The VTA's authentication of
its holder follows, and is the authorization.

## Definitions

- `did` — the DID to resolve. A DID, not a DID URL: dereferencing a path, query or
  fragment is the caller's work on the returned document.
- `versionTime` — the DID Resolution option of that name: the document as it stood at an
  RFC 3339 instant. Absent means the current version.
- `versionId` — the DID Resolution option of that name: a specific version, as the method
  names versions. Absent means the current version.
- `didDocument`, `didDocumentMetadata`, `didResolutionMetadata` — the three parts of a
  [DID Resolution result](https://www.w3.org/TR/did-resolution/#did-resolution-result),
  carried verbatim. The names and members inside them are owned by DID Core, DID
  Resolution and the method.

## Request

The holder's wallet asks its VTA; the payload is [`payload.schema.json`](payload.schema.json).

### The current version of a did:webvh DID

```json
{
  "id": "urn:uuid:7d2e4a10-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/resolve/0.3",
  "issuer": "did:key:z6MkHolderWallet",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-12-05T10:00:00Z",
  "payload": {
    "did": "did:webvh:QmBobScid:bob.example"
  }
}
```

### A version as it stood at an instant

```json
{
  "id": "urn:uuid:7d2e4a10-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/vta/dids/resolve/0.3",
  "issuer": "did:key:z6MkHolderWallet",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-12-05T10:00:05Z",
  "payload": {
    "did": "did:webvh:QmBobScid:bob.example",
    "versionTime": "2026-11-01T00:00:00Z"
  }
}
```

## Response

The VTA answers with the DID Resolution result under `$anchor: "response"`: the document,
its metadata and the resolution metadata, each carried verbatim. Failures use
`trust-task-error`.

### The resolved document

```json
{
  "id": "urn:uuid:7d2e4a10-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/resolve/0.3#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkHolderWallet",
  "issuedAt": "2026-12-05T10:00:01Z",
  "threadId": "urn:uuid:7d2e4a10-0000-4000-8000-000000000001",
  "payload": {
    "didDocument": {
      "@context": ["https://www.w3.org/ns/did/v1", "https://w3id.org/security/multikey/v1"],
      "id": "did:webvh:QmBobScid:bob.example",
      "verificationMethod": [
        {
          "id": "did:webvh:QmBobScid:bob.example#key-0",
          "type": "Multikey",
          "controller": "did:webvh:QmBobScid:bob.example",
          "publicKeyMultibase": "z6MkBobSigningKey"
        }
      ],
      "authentication": ["did:webvh:QmBobScid:bob.example#key-0"],
      "assertionMethod": ["did:webvh:QmBobScid:bob.example#key-0"]
    },
    "didDocumentMetadata": {
      "created": "2026-10-02T09:12:00Z",
      "updated": "2026-11-20T14:30:00Z",
      "versionId": "2-QmBobEntryHash",
      "deactivated": false
    },
    "didResolutionMetadata": {
      "contentType": "application/did+json"
    }
  }
}
```

### A host the VTA will not contact

The DID's host resolves to a private address. The answer is the same one an unreachable
host gets, and names neither.

```json
{
  "id": "urn:uuid:7d2e4a10-0000-4000-8000-000000000005",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkHolderWallet",
  "issuedAt": "2026-12-05T10:01:01Z",
  "threadId": "urn:uuid:7d2e4a10-0000-4000-8000-000000000004",
  "payload": {
    "code": "vta/dids/resolve:resolutionFailed",
    "message": "The DID could not be resolved.",
    "retryable": true
  }
}
```

## Security & Privacy

### Data carried

The request carries one DID and an optional version selector. The response carries a
public DID document and its metadata, which anyone who can reach the DID's host could
fetch; it carries nothing the VTA holds about the caller or anyone else. A producer
**MUST NOT** put anything in `ext` that identifies why it is resolving the DID.

The security property this task provides is the egress policy, and it is aimed at one
class of attack: **server-side request forgery** ([CWE-918](https://cwe.mitre.org/data/definitions/918.html);
[OWASP Top 10 2021 A10](https://owasp.org/Top10/A10_2021-Server-Side_Request_Forgery_%28SSRF%29/))
through **DNS rebinding** ([CWE-350](https://cwe.mitre.org/data/definitions/350.html)). A
web-hosted DID names the host its document is fetched from, and whoever controls that name
controls what it resolves to. A resolver that connects wherever the name points can be made
to send requests to the machine it runs on, to services on its local network, or to a
cloud metadata endpoint that hands out credentials — and a resolver that checks the address
but then resolves the name again to connect can be given a public answer for the check and
a private one for the connection. A browser extension cannot close either gap: it cannot see
the address the browser connects to. Rules 7 to 11 close both on the VTA, and rule 13 keeps
the VTA from becoming an oracle that reports, through its errors, what a name resolves to
inside its network or which internal ports answer.

Two residual risks remain and are the operator's to manage. The VTA becomes a fetcher of
attacker-chosen public URLs on its holders' behalf, which rule 15 and the authorization
requirement bound but do not remove. And the caller trusts the VTA's answer: a compromised
VTA can return a forged document. That is the trust the holder already places in their VTA
for every other task, and a holder that needs more can verify a returned `did:webvh` or
`did:webs` document against a second resolver.

### Correlation

The VTA learns which DIDs its holder resolves, and when, which maps who the holder deals
with; that is why `exposure.ingests` is `personal`. The VTA **SHOULD NOT** retain the pair
of caller and DID beyond what operating the service needs, and its logs of rule 13
failures **SHOULD** record the cause without the caller where they can.

The DID's host sees requests from the VTA instead of from the holder's device, which hides
the holder's network address from it. A VTA that serves several holders and caches
documents by DID further blurs which holder caused a fetch; a VTA serving one holder does
not.

### Retention

Nothing in the request needs keeping once the VTA has answered. A VTA **MAY** cache
resolved documents by DID, bounded in time by the method's rules and its own policy; such a
cache is keyed by DID, not by caller, and is not a record of who asked.

### Consent/purpose

The DID is received only to resolve it for the caller. The VTA **MUST NOT** use the DIDs a
holder resolves for any other purpose, such as building a contact graph.
