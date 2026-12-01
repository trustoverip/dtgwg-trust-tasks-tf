/* ============================================================
   Trust Tasks — Transport binding registry
   ------------------------------------------------------------
   Hand-edited list of *transport binding* specifications under
   `bindings/<slug>/<version>/spec.md` in the source tree. The
   `prosePath` is fetched at view time and rendered as markdown
   on the Binding detail page, the same way SpecPage renders
   Trust Task specs.
   ============================================================ */

window.TT_BINDINGS = [
  {
    id: "tsp/0.3",
    slug: "tsp",
    version: "0.3",
    title: "Trust Spanning Protocol (TSP)",
    summary:
      "Carries Trust Task documents inside ToIP Trust Spanning Protocol 1.0 messages, with the 0.2 envelope and optional deliveryId unchanged. Requires TSP 1.0: a consumer refuses a TSP MAJOR other than 1 (the Rev 2 and Rev 3 drafts among them) without answering, and never refuses on the TSP MINOR.",
    bindingURI: "https://trusttasks.org/binding/tsp/0.3",
    envelopeType: "https://trusttasks.org/binding/tsp/0.1/envelope",
    status: "draft",
    accent: "sky",
    prosePath: "/bindings/tsp/0.3/spec.md",
    implementations: [
      {
        name: "trust-tasks-tsp",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-tsp",
        language: "Rust",
      },
      {
        name: "@openvtc/trust-tasks-tsp",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-ts-tsp",
        language: "TypeScript",
      },
      {
        name: "trust-tasks-go/tsp",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-go/tsp",
        language: "Go",
      },
    ],
  },
  {
    id: "tsp/0.2",
    slug: "tsp",
    version: "0.2",
    title: "Trust Spanning Protocol (TSP)",
    summary:
      "Carries Trust Task documents inside ToIP Trust Spanning Protocol messages, as 0.1 does, and adds an optional deliveryId envelope member by which a producer requests an end-to-end delivery receipt (messaging/receipt) — delivery evidence that holds across mediators.",
    bindingURI: "https://trusttasks.org/binding/tsp/0.2",
    envelopeType: "https://trusttasks.org/binding/tsp/0.1/envelope",
    status: "draft",
    accent: "sky",
    prosePath: "/bindings/tsp/0.2/spec.md",
    implementations: [],
  },
  {
    id: "tsp/0.1",
    slug: "tsp",
    version: "0.1",
    title: "Trust Spanning Protocol (TSP)",
    summary:
      "Carries Trust Task documents inside ToIP Trust Spanning Protocol messages. TSP seals the payload with HPKE authenticated encryption and signs the message, so the authenticated sender VID maps directly to the framework's transport-authenticated party identity. Direct, nested, and routed carriage are defined.",
    bindingURI: "https://trusttasks.org/binding/tsp/0.1",
    envelopeType: "https://trusttasks.org/binding/tsp/0.1/envelope",
    status: "draft",
    accent: "sky",
    prosePath: "/bindings/tsp/0.1/spec.md",
    implementations: [],
  },
  {
    id: "https/0.3",
    slug: "https",
    version: "0.3",
    title: "HTTPS",
    summary:
      "Carries Trust Task documents as JSON over HTTP/1.1 POST to a single endpoint. Adds streamed responses: for a task whose specification defines a stream, the success response and the documents that follow it are carried as Server-Sent Events, one document per event, with heartbeats and in-band resumption.",
    bindingURI: "https://trusttasks.org/binding/https/0.3",
    envelopeType: null,
    status: "draft",
    accent: "teal",
    prosePath: "/bindings/https/0.3/spec.md",
    implementations: [
      {
        name: "api.writersproof.com (process-attestation Holder)",
        href: "https://api.writersproof.com/v1/trust-tasks",
        language: "TypeScript",
      },
    ],
  },
  {
    id: "https/0.2",
    slug: "https",
    version: "0.2",
    title: "HTTPS",
    summary:
      "Carries Trust Task documents as JSON over HTTP/1.1 POST to a single endpoint. Adds endpoint discovery: the advertised serviceEndpoint is the Trust-Task base that /trust-tasks is appended to, discoverable from a TrustTaskHTTPS DID-document service entry.",
    bindingURI: "https://trusttasks.org/binding/https/0.2",
    envelopeType: null,
    status: "draft",
    accent: "teal",
    prosePath: "/bindings/https/0.2/spec.md",
    implementations: [
      {
        name: "trust-tasks-https",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-https",
        language: "Rust",
      },
      {
        name: "trust_tasks_https",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-dart-https",
        language: "Dart",
      },
    ],
  },
  {
    id: "https/0.1",
    slug: "https",
    version: "0.1",
    title: "HTTPS",
    summary:
      "Carries Trust Task documents as JSON over HTTP/1.1 POST to a single endpoint. Transport-authenticated sender identity comes from a bearer-token mapping to a VID; the standard error codes map to HTTP statuses informatively.",
    bindingURI: "https://trusttasks.org/binding/https/0.1",
    envelopeType: null,
    status: "draft",
    accent: "teal",
    prosePath: "/bindings/https/0.1/spec.md",
    implementations: [
      {
        name: "trust-tasks-https",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-https",
        language: "Rust",
      },
    ],
  },
  {
    id: "didcomm/0.1",
    slug: "didcomm",
    version: "0.1",
    title: "DIDComm v2.1",
    summary:
      "Carries Trust Task documents inside DIDComm v2.1 authcrypt envelopes. The verified sender_kid maps to the framework's transport-authenticated party identity; authcrypt provides end-to-end integrity and sender authentication so in-band proof is optional.",
    bindingURI: "https://trusttasks.org/binding/didcomm/0.1",
    envelopeType: "https://trusttasks.org/binding/didcomm/0.1/envelope",
    status: "draft",
    accent: "coral",
    prosePath: "/bindings/didcomm/0.1/spec.md",
    implementations: [
      {
        name: "trust-tasks-didcomm",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-didcomm",
        language: "Rust",
      },
    ],
  },
  {
    id: "didcomm/0.2",
    slug: "didcomm",
    version: "0.2",
    title: "DIDComm v2.1",
    summary:
      "Carries Trust Task documents inside DIDComm v2.1 authcrypt envelopes; the verified sender_kid maps to the framework's transport-authenticated party identity, and the DIDComm thread headers map to the framework's threadId and parentThreadId.",
    bindingURI: "https://trusttasks.org/binding/didcomm/0.2",
    envelopeType: "https://trusttasks.org/binding/didcomm/0.1/envelope",
    status: "draft",
    accent: "coral",
    prosePath: "/bindings/didcomm/0.2/spec.md",
    implementations: [
      {
        name: "trust-tasks-didcomm",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-didcomm",
        language: "Rust",
      },
      {
        name: "@openvtc/trust-tasks-didcomm",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-ts-didcomm",
        language: "TypeScript",
      },
      {
        name: "trust_tasks_didcomm",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-dart-didcomm",
        language: "Dart",
      },
      {
        name: "trust-tasks-go/didcomm",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-go/didcomm",
        language: "Go",
      },
    ],
  },
  {
    id: "didcomm-v1/0.1",
    slug: "didcomm-v1",
    version: "0.1",
    title: "DIDComm v1",
    summary:
      "Carries Trust Task documents to Aries-lineage agents inside DIDComm v1 authcrypt envelopes, as an attachment on a basic-message; the connection's theirDid maps to the framework's transport-authenticated party identity. Superseded by 0.2, which moves the carriage to a dedicated message type.",
    bindingURI: "https://trusttasks.org/binding/didcomm-v1/0.1",
    envelopeType: "did:sov:BzCbsNYhMrjHiqZDTUASHg;spec/basicmessage/1.0/message",
    status: "draft",
    accent: "violet",
    prosePath: "/bindings/didcomm-v1/0.1/spec.md",
    implementations: [
      {
        name: "trust-tasks-didcomm-v1",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-didcomm-v1",
        language: "Rust",
      },
    ],
  },
  {
    id: "didcomm-v1/0.2",
    slug: "didcomm-v1",
    version: "0.2",
    title: "DIDComm v1",
    summary:
      "Carries Trust Task documents to Aries-lineage agents inside DIDComm v1 authcrypt envelopes, as an attachment on a dedicated message type; the connection's theirDid maps to the framework's transport-authenticated party identity. Consumers also accept the 0.1 basic-message carriage.",
    bindingURI: "https://trusttasks.org/binding/didcomm-v1/0.2",
    envelopeType:
      "https://trusttasks.org/binding/didcomm-v1/0.2/trust-task/1.0/task",
    status: "draft",
    accent: "violet",
    prosePath: "/bindings/didcomm-v1/0.2/spec.md",
    implementations: [
      {
        name: "trust-tasks-didcomm-v1",
        href: "https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/trust-tasks-didcomm-v1",
        language: "Rust",
      },
    ],
  },
  {
    id: "push/0.1",
    slug: "push",
    version: "0.1",
    title: "Push wake-up",
    summary:
      "A signalling binding, not a document-carriage one: a contentless wake-up notification (APNs / FCM / Web Push) sent by a push gateway on behalf of a trigger — the device's mediator or its VTA — telling a backgrounded consumer to connect to its mediator and drain queued DIDComm-carried Trust Task documents. The push payload is a doorbell only and carries no task content; the documents themselves ride the DIDComm binding.",
    bindingURI: "https://trusttasks.org/binding/push/0.1",
    envelopeType: null,
    status: "draft",
    accent: "amber",
    prosePath: "/bindings/push/0.1/spec.md",
    implementations: [],
  },
];
