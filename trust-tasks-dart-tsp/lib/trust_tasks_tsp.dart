/// The Trust Tasks ToIP Trust Spanning Protocol transport binding
/// (`bindings/tsp/0.3`), speaking TSP 1.0.
///
/// [packTrustTask] and [unpackTrustTask] move a document in and out of an
/// HPKE-sealed TSP 1.0 message ([packTrustTaskNested] and
/// [packTrustTaskRouted] for nested and routed carriage); [TspEnvelope] is
/// the envelope object without the seal, and carries a `deliveryId`;
/// [TspConsumer] is the guarded inbound path.
library;

export 'src/consumer.dart';
export 'src/envelope.dart' hide tspVersionRefusal;
export 'src/tsp_envelope.dart' hide checkDeliveryId;
