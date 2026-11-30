/**
 * The ToIP Trust Spanning Protocol transport binding (`bindings/tsp/0.3`) for
 * Trust Tasks, on `@openvtc/vti-tsp-js`.
 *
 * {@link packTrustTask} and {@link unpackTrustTask} move a document in and out
 * of an HPKE-sealed Direct TSP 1.0 message, and the nested and routed variants
 * wrap it for an intermediary; {@link Envelope} is the sealed `{type, document,
 * deliveryId?}` object on its own, for an application whose TSP stack seals it;
 * {@link TspConsumer} is the guarded inbound path running the SPEC §7.2 pipeline
 * with the item-11 replay record on by default. The envelope is the same shape
 * the Rust crate, the Dart package and the Go module seal.
 */
export {
  BINDING_URI,
  ENVELOPE_TYPE,
  RECEIPT_TYPE,
  TSP_VERSION,
  TspTransport,
  TspEnvelopeError,
  packTrustTask,
  packEnvelope,
  packTrustTaskNested,
  packEnvelopeNested,
  packTrustTaskRouted,
  packEnvelopeRouted,
  unpackTrustTask,
  advertisedSender,
  newUrnUuid,
  type TspFailureKind,
  type Unpacked,
  type TrustTaskLike,
  type PackParams,
  type NestedPackParams,
  type RoutedPackParams,
  type Hop,
  type UnpackParams,
  type PackKeys,
  type UnpackKeys,
  type DeliveryReceipt,
} from "./envelope.js";
export { Envelope, InvalidDeliveryIdError, MAX_DELIVERY_ID_LEN, isValidDeliveryId } from "./binding-envelope.js";
export { TspConsumer, DOCUMENT_TOO_LARGE_WIRE_MESSAGE, type TspConsumerConfig, type SenderPublicKeys, type Received } from "./consumer.js";
