/**
 * The DIDComm v2.1 transport binding (`bindings/didcomm/0.2`) for Trust Tasks,
 * on `@openvtc/vti-didcomm-js`.
 *
 * {@link packTrustTask} seals a document into an authcrypt envelope (ECDH-1PU +
 * A256KW + A256CBC-HS512 over X25519 or P-256), optionally wrapped in a
 * `routing/2.0/forward` for each mediator hop; {@link unpackTrustTask} opens one
 * and refuses every envelope that authenticates no sender. {@link DidcommConsumer}
 * is the guarded inbound path running the SPEC §7.2 pipeline with the item-11
 * duplicate-execution record on by default. The envelope is the same one the
 * Rust crate, the Go module and the Dart package seal.
 */
export {
  BINDING_URI,
  ENVELOPE_TYPE,
  MAX_DELIVERY_ID_LENGTH,
  RECEIPT_TYPE,
  DidcommTransport,
  DidcommEnvelopeError,
  packTrustTask,
  unpackTrustTask,
  advertisedSender,
  threadRefusal,
  deliveryReceipt,
  identityFromRawKey,
  peerKeyFromRawKey,
  routeVia,
  newUrnUuid,
  type DidcommFailureKind,
  type DidcommIdentity,
  type PeerKey,
  type Route,
  type RouteHop,
  type KeyAgreementCurve,
  type ResolveSender,
  type PackParams,
  type UnpackParams,
  type Unpacked,
} from "./envelope.js";
export {
  DidcommConsumer,
  DOCUMENT_TOO_LARGE_WIRE_MESSAGE,
  type DidcommConsumerConfig,
  type Received,
} from "./consumer.js";
