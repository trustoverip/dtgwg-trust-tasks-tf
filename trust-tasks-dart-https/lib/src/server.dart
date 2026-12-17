import 'dart:convert';
import 'dart:math' as math;

// --- trust-task-discovery 0.1 / 0.2 / 0.3 / 0.4 (superseded) -----------------
// Delete these four imports, and the block marked the same way below, when the
// withdrawal batch removes 0.1, 0.2, 0.3 and 0.4.
import 'package:trust_tasks/specs/trust_task_discovery/v0_1/payload.dart'
    as discovery_v0_1;
import 'package:trust_tasks/specs/trust_task_discovery/v0_2/payload.dart'
    as discovery_v0_2;
import 'package:trust_tasks/specs/trust_task_discovery/v0_3/payload.dart'
    as discovery_v0_3;
import 'package:trust_tasks/specs/trust_task_discovery/v0_4/payload.dart'
    as discovery_v0_4;
// --- end trust-task-discovery 0.1 / 0.2 / 0.3 / 0.4 -------------------------
import 'package:trust_tasks/specs/trust_task_discovery/v0_5/payload.dart'
    as discovery_v0_5;
import 'package:trust_tasks/trust_tasks.dart';

import 'binding.dart';

/// The default per-document bound (SPEC §12.4), in bytes: what a document of a
/// specification that declares no `maxDocumentBytes` may be, and the floor of
/// [HttpsServer.bodyLimitBytes]. The body is parsed before the sender is
/// authenticated, so an unbounded read would be a pre-authentication memory
/// exhaustion vector. Override it with `HttpsServer(defaultMaxDocumentBytes:)`.
const int maxBodyBytes = 256 * 1024;

/// Wire message for a document larger than its specification's declared
/// `maxDocumentBytes` (or [HttpsServer.defaultMaxDocumentBytes] where it
/// declares none). Names no number: the bound is in the registry for anyone
/// who wants it, and the configured default is deployment detail.
const String documentTooLargeWireMessage =
    'document exceeds the size bound for its type (SPEC §12.4)';

/// Wire message for a body that is not a Trust Task document at all, and for
/// the suppressed `identityMismatch` answer (§8.1) — the same words for both, so
/// the two cannot be told apart (SPEC §12.4).
const String malformedBodyWireMessage =
    'request body is not a well-formed Trust Task document';

/// Wire message for the attribution gate. See
/// [HttpsServer.requireAttribution].
const String attributionRequiredWireMessage =
    'this request is not transport-authenticated and carries no proof';

/// Wire message for a handler that threw something other than a [Refusal].
const String internalErrorWireMessage = 'internal error';

/// An HTTP request, as far as this binding needs one.
///
/// Framework-agnostic on purpose: `package:trust_tasks_https/io.dart` adapts a
/// `dart:io` request to it, and a shelf, dart_frog or Cloud Functions handler
/// can build one in a few lines.
final class HttpsRequest {
  HttpsRequest({
    required this.method,
    required this.path,
    required Map<String, String> headers,
    required this.body,
  }) : headers = {
          for (final e in headers.entries) e.key.toLowerCase(): e.value,
        };

  final String method;

  /// The request path, without query string.
  final String path;

  /// Header names lower-cased.
  final Map<String, String> headers;

  final List<int> body;
}

/// The server's answer.
final class HttpsReply {
  const HttpsReply(this.status, {this.headers = const {}, this.body});

  /// A JSON body, with `Content-Type: application/json` (§4).
  factory HttpsReply.json(int status, Map<String, dynamic> document) =>
      HttpsReply(
        status,
        headers: const {'content-type': 'application/json'},
        body: utf8.encode(jsonEncode(document)),
      );

  final int status;
  final Map<String, String> headers;

  /// Null for the body-less answers: `202`, `204`, and the transport-level
  /// `404`, `405`, `413` and `415`.
  final List<int>? body;
}

/// What a handler is told about the exchange.
final class RequestContext {
  const RequestContext({
    required this.authenticatedSender,
    required this.local,
    required this.resolved,
    required TrustTaskDocument<Object?> request,
  }) : _request = request;

  /// The VID the bearer token mapped to, if any. Kept apart from [resolved] so
  /// a handler can tell "authenticated by the transport" from "asserted
  /// in-band".
  final String? authenticatedSender;

  /// The server's configured VID.
  final String? local;

  /// The §4.8.1-resolved parties: in-band where present, transport-derived
  /// otherwise.
  final ResolvedParties resolved;

  final TrustTaskDocument<Object?> _request;

  /// A refusal for a handler to throw, addressed to the producer.
  ///
  /// Not for refusals that contest the producer's identity; see [Refusal].
  Refusal refuse(RejectReason reason) =>
      Refusal(rejectWith(_request, newUrnUuid(), toErrorPayload(reason)));
}

/// The acceptance window a server advertises, in whole seconds.
typedef _Window = ({
  int maxAgeSeconds,
  int clockSkewSeconds,
  int? expiryHorizonSeconds,
});

typedef _Dispatch = Future<HttpsReply> Function(
  Map<String, dynamic> json,
  _Exchange exchange,
);

/// A registered specification and what answers it.
final class _Route {
  const _Route(this.spec, this.dispatch);

  final SpecPolicy spec;
  final _Dispatch dispatch;
}

/// Per-request state shared between the envelope checks and a route.
final class _Exchange {
  _Exchange(this.transport, this.now);

  final HttpsTransport transport;
  final DateTime now;
}

/// The DID methods a server with a [HttpsServer.proofVerifier] accepts in
/// `proof.verificationMethod` when neither `allowedDidMethods` nor
/// `allowAnyDidMethod: true` is passed: `did:key`, whose key is in the
/// identifier, so verifying it never leaves the process.
const Set<String> defaultAllowedDidMethods = {'key'};

/// A Trust Tasks server for the HTTPS binding (`bindings/https/0.2`).
///
/// Register a handler per specification with [on] (or [onAck] for a
/// specification that defines no success response), then hand each request to
/// [handle]. Serve it with `serve` from `package:trust_tasks_https/io.dart`, or
/// adapt [handle] to any other HTTP server.
///
/// ```dart
/// final server = HttpsServer(
///   localVid: 'did:web:maintainer.example',
///   auth: StaticBearerAuth({'s3cret': 'did:web:org.example'}),
/// )..on<acl_grant.Payload, acl_grant.Response>(
///     spec: acl_grant.spec,
///     decode: acl_grant.Payload.fromJson,
///     encode: (p) => p.toJson(),
///     encodeResponse: (r) => r.toJson(),
///     handler: (doc, ctx) async => acl_grant.Response(entry: doc.payload.entry),
///   );
/// ```
///
/// ## Request pipeline
///
/// In this order, which matches `trust-tasks-https` in Rust. Everything that
/// can make the server do work an unauthenticated sender chose — above all
/// resolving a `did:web` inside the proof verifier, an outbound request to a
/// host named in the body — runs after the cheap, local refusals.
///
/// 1. `POST` to `<basePath>/trust-tasks`, else `404` / `405`.
/// 2. `Content-Type: application/json`, else `415`. `text/plain` is a type a
///    browser may POST cross-origin without a preflight; requiring JSON makes
///    the browser refuse on this server's behalf.
/// 3. Body within [bodyLimitBytes], else `413`; parses as a Trust Task
///    document, else `400`.
/// 4. Bearer token → transport-authenticated sender.
/// 5. Expiry and recipient; freshness; identity cross-check (§4.8.1) — §7.2
///    order, as `consumeInbound` runs them, over the envelope. With no
///    authenticated sender the identity cross-check runs first, so a
///    misaddressed document is suppressed (§8.1).
/// 6. Attribution gate — see [requireAttribution].
/// 7. Route lookup. A `type` registered as it is routes to its handler; a
///    later version of a registered specification whose declared `extends`
///    chain (SPEC §5.2) reaches a registered version routes to the highest
///    such version, read as that version ([readForVersion]). Any other
///    version of a registered specification is `unsupportedVersion`; a
///    specification with no registered version is `unsupportedType`.
/// 8. The body against the route's `maxDocumentBytes` (or
///    [defaultMaxDocumentBytes]), else `malformedRequest`. A document read
///    forward along `extends` is held only to [bodyLimitBytes]: its own
///    version may declare a larger bound than the one it is read as.
/// 9. Payload decode, then the DID-method pre-screen — see
///    [allowedDidMethods]. With a verifier and no explicit choice, only
///    `did:key` passes.
/// 10. Proof verification, the per-specification policy, the
///    duplicate-execution claim (§7.2 item 11), and the handler —
///    `consumeInbound`.
///
/// Steps 5 and 6 depend on nothing a route holds. They run before the lookup
/// so that a sender the attribution gate refuses gets the same answer whether
/// or not its `type` is registered: the route table is not readable without
/// attribution, just as [enableDiscovery] keeps it unreadable without
/// authentication. The lookup still precedes every step that can make an
/// outbound request.
///
/// ## Observability
///
/// Pass [onEvent] to see what the wire deliberately does not say — the
/// exception behind an `internalError`, the identity disagreement behind a
/// suppressed refusal, why a proof failed. See [ServerEvent]. The hook never
/// changes an answer, and whatever it throws is dropped.
final class HttpsServer {
  /// [proofVerifier] null means proof-bearing documents are refused with
  /// `malformedRequest` rather than accepted unverified — silently dropping a
  /// producer's proof would mislead it about what the exchange guarantees.
  HttpsServer({
    this.localVid,
    BearerAuthenticator? auth,
    this.proofVerifier,
    this.payloadValidator,
    ReplayGuard? replayGuard,
    this.replayProtection = true,
    this.freshness = FreshnessPolicy.consequential,
    this.requireAttribution = true,
    Set<String>? allowedDidMethods,
    bool allowAnyDidMethod = false,
    String basePath = '',
    DateTime Function() clock = DateTime.now,
    this.onEvent,
    int defaultMaxDocumentBytes = maxBodyBytes,
    this.extendsIndex,
  })  : defaultMaxDocumentBytes = _positiveBound(defaultMaxDocumentBytes),
        auth = auth ?? StaticBearerAuth(const {}),
        replayGuard = replayGuard ?? InMemoryReplayGuard(),
        allowedDidMethods = _didMethodScreen(
          allowedDidMethods,
          allowAny: allowAnyDidMethod,
          hasVerifier: proofVerifier != null,
        ),
        _path = _normalizePath('$basePath$trustTasksPath'),
        _clock = clock;

  /// A bound of zero or less would refuse every document of a specification
  /// that declares none — a misconfiguration, refused where it is made.
  static int _positiveBound(int bytes) {
    if (bytes <= 0) {
      throw ArgumentError.value(
          bytes, 'defaultMaxDocumentBytes', 'must be > 0');
    }
    return bytes;
  }

  static Set<String>? _didMethodScreen(
    Set<String>? explicit, {
    required bool allowAny,
    required bool hasVerifier,
  }) {
    if (explicit != null) {
      if (allowAny) {
        throw ArgumentError.value(
          allowAny,
          'allowAnyDidMethod',
          'cannot be combined with allowedDidMethods',
        );
      }
      return Set.unmodifiable(explicit);
    }
    if (allowAny || !hasVerifier) return null;
    return defaultAllowedDidMethods;
  }

  /// This server's VID: the transport-authenticated recipient (§3), and what an
  /// in-band `recipient` is checked against.
  final String? localVid;

  /// Maps bearer tokens to VIDs. The default authenticates nobody.
  final BearerAuthenticator auth;

  /// Verifies in-band proofs; see the constructor.
  final ProofVerifier? proofVerifier;

  /// Validates payloads against their schema (§7.2 item 2). Null skips it; the
  /// typed decode still refuses a payload of the wrong shape.
  final PayloadValidator? payloadValidator;

  /// The duplicate-execution record. The default is in-process, which is
  /// correct for one process and **wrong** behind a load balancer: each replica
  /// would accept the same document once (§5.1 item 6). Supply a shared store.
  final ReplayGuard replayGuard;

  /// Keep the §7.2 item 11 record. Defaults to true.
  ///
  /// This binding has no transport freshness (§5), so the record is the only
  /// thing between a captured request body — or an ordinary proxy retry — and a
  /// second execution. Turn it off only where every registered specification
  /// declares repeated execution safe, or for local development.
  final bool replayProtection;

  /// The acceptance window over `issuedAt` / `expiresAt`, and so also how long
  /// each replay record is kept: SPEC §7.2 makes them one bound.
  final FreshnessPolicy freshness;

  /// Refuse a document with **neither** a transport-authenticated sender
  /// **nor** a `proof`, with `proofRequired`. Defaults to true.
  ///
  /// Without it, an unauthenticated `POST` claiming
  /// `"issuer": "did:web:victim.example"` reaches the handler with that string
  /// as the resolved issuer, and nothing downstream can tell it from a genuine
  /// request. §5: "this binding does not permit `proof` to be omitted". Turn it
  /// off only for local development.
  final bool requireAttribution;

  /// The DID methods a `proof.verificationMethod` may name; any other
  /// (`{'key'}`, `{'web', 'webvh'}`) is refused before the verifier runs, as is
  /// a `verificationMethod` that is not a DID URL at all. Verifying means
  /// resolving, and resolving a `did:web` is an outbound request to a host the
  /// sender picked; this bounds where that can go. Null screens nothing.
  ///
  /// **Default:** with a [proofVerifier] and neither `allowedDidMethods` nor
  /// `allowAnyDidMethod: true` passed, this is [defaultAllowedDidMethods]
  /// (`did:key` only) — a method that resolves over the network is opt-in,
  /// never implied by plugging in a resolving verifier. Pass
  /// `allowAnyDidMethod: true` to screen nothing, only for a verifier that
  /// never resolves over the network or whose resolver bounds where it goes
  /// (a host allow-list, private addresses refused, a deadline per
  /// resolution). Passing both is an [ArgumentError]. A server with no
  /// [proofVerifier] screens nothing by default: it refuses proof-bearing
  /// documents outright and never resolves.
  final Set<String>? allowedDidMethods;

  /// Told what happened to each request, for logs and metrics; see
  /// [ServerEvent]. Null reports nothing. Never changes an answer: it is called
  /// after the decision, not awaited, and whatever it throws is dropped.
  final ServerEventHook? onEvent;

  /// The size bound, in bytes of the request body, for a document whose
  /// specification declares no `maxDocumentBytes` — and the floor of
  /// [bodyLimitBytes]. Defaults to [maxBodyBytes] (256 KiB).
  final int defaultMaxDocumentBytes;

  /// The `extends` index forward routing follows; null uses the generated one,
  /// which covers the public registry. A server of third-party (§6.5)
  /// specifications passes its own, keyed the same way (see [extensionChain]).
  final Map<String, String>? extendsIndex;

  final String _path;
  final DateTime Function() _clock;
  final Map<String, _Route> _routes = {};
  int _bodyLimit = 0;

  /// The largest request body this server reads, in bytes: the largest
  /// `maxDocumentBytes` among the registered request specifications, and never
  /// less than [defaultMaxDocumentBytes]. A larger body is answered `413`
  /// before a byte of it is parsed.
  ///
  /// Derived from the registrations, so a server that registers no task
  /// declaring a large bound never reads a large body; the per-type bound is
  /// then applied once the document's `type` is known (step 6 of the
  /// pipeline). SPEC §12.4: a consumer **MUST NOT** refuse a document within
  /// its specification's bound on grounds of size alone.
  int get bodyLimitBytes => math.max(defaultMaxDocumentBytes, _bodyLimit);

  void _register(SpecPolicy spec, _Dispatch dispatch) {
    _routes[routingKey(spec.typeUri)] = _Route(spec, dispatch);
    _bodyLimit = _routes.values
        .map((r) => r.spec.maxDocumentBytes ?? 0)
        .fold(0, math.max);
  }

  /// The route for a document typed [type], or why there is none.
  ///
  /// An exact registration wins. Otherwise a later version of a registered
  /// specification (same authority, form, slug and variant) routes to the
  /// highest registered version its declared `extends` chain reaches — the
  /// nearest link first — as the Rust dispatcher routes it.
  ({_Route? route, RejectReason? refusal}) _lookup(String type) {
    final exact = _routes[routingKey(type)];
    if (exact != null) return (route: exact, refusal: null);

    final received = TypeUri.tryParse(type);
    if (received != null) {
      final versions = <String, _Route>{};
      for (final route in _routes.values) {
        final implemented = TypeUri.tryParse(route.spec.typeUri);
        if (implemented != null &&
            implemented.isSameSpecification(received) &&
            implemented.isResponse == received.isResponse) {
          versions[implemented.version] = route;
        }
      }
      if (versions.isNotEmpty) {
        final index = extendsIndex;
        final chain = index == null
            ? extensionChain(type)
            : extensionChain(type, index: index);
        for (final version in chain) {
          final route = versions[version];
          if (route != null) return (route: route, refusal: null);
        }
        return (
          route: null,
          refusal: RejectReason(
            code: StandardCode.unsupportedVersion,
            message: 'version ${received.version} is not supported, and does '
                'not declare that it extends a version this server implements '
                '(SPEC §5.2)',
          ),
        );
      }
    }
    return (
      route: null,
      refusal: const RejectReason(
        code: StandardCode.unsupportedType,
        message: 'no handler is registered for this type',
      ),
    );
  }

  void _emit(ServerEvent event) => emitServerEvent(onEvent, event);

  /// Register [handler] for the specification [spec] describes.
  ///
  /// [decode] reads the request payload, [encode] writes it back (for the
  /// replay digest and proof verification), and [encodeResponse] writes what
  /// [handler] returns, which the server wraps in the `#response` document.
  /// Throw `ctx.refuse(...)` from the handler to refuse.
  ///
  /// A later version whose declared `extends` chain reaches [spec]'s version
  /// is answered here too, its payload read as [spec]'s (step 5), unless that
  /// later version is registered itself. Its response is typed
  /// `<received type>#response`. Registering a [spec] that declares
  /// `maxDocumentBytes` raises [bodyLimitBytes] to it.
  void on<P, R>({
    required SpecPolicy spec,
    required P Function(Map<String, dynamic> json) decode,
    required Object? Function(P payload) encode,
    required Object? Function(R payload) encodeResponse,
    required Future<R> Function(TrustTaskDocument<P> doc, RequestContext ctx)
        handler,
  }) {
    _register(
      spec,
      (json, exchange) => _dispatch<P, R>(
        json: json,
        exchange: exchange,
        spec: spec,
        decode: decode,
        encode: encode,
        encodeResponse: encodeResponse,
        handler: (doc, ctx) async => respondWith<P, R>(
          doc,
          newUrnUuid(),
          await handler(doc, ctx),
        ),
      ),
    );
  }

  /// Register [handler] for a fire-and-forget specification — one that defines
  /// no success response (SPEC §4.4.1). Success is answered `204 No Content`.
  void onAck<P>({
    required SpecPolicy spec,
    required P Function(Map<String, dynamic> json) decode,
    required Object? Function(P payload) encode,
    required Future<void> Function(TrustTaskDocument<P> doc, RequestContext ctx)
        handler,
  }) {
    _register(
      spec,
      (json, exchange) => _dispatch<P, Object?>(
        json: json,
        exchange: exchange,
        spec: spec,
        decode: decode,
        encode: encode,
        encodeResponse: (r) => r,
        handler: (doc, ctx) async {
          await handler(doc, ctx);
          return null;
        },
      ),
    );
  }

  /// Answer `trust-task-discovery` (SPEC §10), versions 0.5, 0.4, 0.3, 0.2 and 0.1,
  /// with every Type URI this server has a handler for, read at request time.
  /// Each version is answered in the version it was asked.
  ///
  /// A discovery response enumerates the route table, and SPEC §12 says a
  /// responder SHOULD authenticate the discoverer. So by default a caller with
  /// no transport-authenticated sender is refused with `permissionDenied`; pass
  /// [public] when the supported set is genuinely public.
  ///
  /// [frameworkVersion] is the framework release the server targets, three-part
  /// per SPEC §5.1.1 (a two-part `M.N` is read as `M.N.0`). A 0.5, 0.4, 0.3 or
  /// 0.2 response carries it in full; a 0.1 response, which admits only
  /// `MAJOR.MINOR`, carries it without its PATCH. A value in neither form is
  /// omitted.
  ///
  /// A 0.5, 0.4 or 0.3 response also states the acceptance window this server
  /// applies — [freshness]'s `maxAge` and `skew`, in whole seconds rounded
  /// down, so the advertised window is never wider than the one enforced
  /// (trust-task-discovery/0.5, *Acceptance window*, responder rule 1). A 0.5
  /// or 0.4 window also states [freshness]'s `expiryHorizon` as
  /// `expiryHorizonSeconds`, rounded down the same way: a stated `expiresAt`
  /// is honoured in place of the maximum age up to that horizon. With no
  /// horizon the member is absent, which says the maximum age applies to
  /// every document — narrower than the window enforced, which honours any
  /// stated `expiresAt`, and so permitted. A 0.3 window cannot carry the
  /// member and is narrower in the same way.
  /// Every route shares [freshness], so the window is stated once, at the top
  /// level. It is omitted when [freshness] sets no `maxAge` — an unbounded
  /// window has no spelling — when its horizon is under one second, which a
  /// window cannot state without claiming a wider one than enforced, and when
  /// [advertiseAcceptanceWindow] is false, for a
  /// deployment whose configured window would fingerprint it (the
  /// specification's *Correlation* section).
  void enableDiscovery({
    bool public = false,
    String frameworkVersion = '0.7.0',
    bool advertiseAcceptanceWindow = true,
  }) {
    final release = _frameworkRelease(frameworkVersion);
    final window = advertiseAcceptanceWindow ? _acceptanceWindow() : null;
    on<discovery_v0_5.Payload, discovery_v0_5.Response>(
      spec: discovery_v0_5.spec,
      decode: discovery_v0_5.Payload.fromJson,
      encode: (p) => p.toJson(),
      encodeResponse: (r) => r.toJson(),
      handler: (doc, ctx) async {
        _refuseUnauthenticatedDiscovery(public, ctx);
        return discovery_v0_5.Response(
          supportedTypes: _discoverable(doc.payload.patterns),
          frameworkVersion: release?.join('.'),
          acceptanceWindow: window == null
              ? null
              : discovery_v0_5.AcceptanceWindow(
                  maxAgeSeconds: window.maxAgeSeconds,
                  clockSkewSeconds: window.clockSkewSeconds,
                  expiryHorizonSeconds: window.expiryHorizonSeconds,
                ),
        );
      },
    );
    _enableSupersededDiscovery(public, release, window);
  }

  /// [freshness] as an acceptance window, or null when it has none to state.
  _Window? _acceptanceWindow() {
    final maxAge = freshness.maxAge;
    if (maxAge == null || maxAge.inSeconds < 1 || freshness.skew.isNegative) {
      return null;
    }
    final horizon = freshness.expiryHorizon;
    // A horizon under a second clamps every stated expiry nearer than the
    // window could say: omitting the member would claim the maximum age, and
    // zero is not a valid `expiryHorizonSeconds`. State nothing rather than a
    // window wider than the one enforced (responder rule 1).
    if (horizon != null && horizon.inSeconds < 1) return null;
    return (
      maxAgeSeconds: maxAge.inSeconds,
      clockSkewSeconds: freshness.skew.inSeconds,
      expiryHorizonSeconds: horizon?.inSeconds,
    );
  }

  // --- trust-task-discovery 0.1 / 0.2 / 0.3 / 0.4 (superseded) ---------------
  // Still answered, for peers that ask in them. When the withdrawal batch removes
  // 0.1, 0.2, 0.3 and 0.4, delete this method, its call at the end of
  // [enableDiscovery], and the four imports marked the same way at the top of
  // this file.
  void _enableSupersededDiscovery(
    bool public,
    List<int>? release,
    _Window? window,
  ) {
    // ignore: deprecated_member_use
    on<discovery_v0_4.Payload, discovery_v0_4.Response>(
      spec: discovery_v0_4.spec,
      // ignore: deprecated_member_use
      decode: discovery_v0_4.Payload.fromJson,
      encode: (p) => p.toJson(),
      encodeResponse: (r) => r.toJson(),
      handler: (doc, ctx) async {
        _refuseUnauthenticatedDiscovery(public, ctx);
        // ignore: deprecated_member_use
        return discovery_v0_4.Response(
          supportedTypes: _discoverable(doc.payload.patterns),
          frameworkVersion: release?.join('.'),
          acceptanceWindow: window == null
              ? null
              // ignore: deprecated_member_use
              : discovery_v0_4.AcceptanceWindow(
                  maxAgeSeconds: window.maxAgeSeconds,
                  clockSkewSeconds: window.clockSkewSeconds,
                  expiryHorizonSeconds: window.expiryHorizonSeconds,
                ),
        );
      },
    );
    // ignore: deprecated_member_use
    on<discovery_v0_3.Payload, discovery_v0_3.Response>(
      spec: discovery_v0_3.spec,
      // ignore: deprecated_member_use
      decode: discovery_v0_3.Payload.fromJson,
      encode: (p) => p.toJson(),
      encodeResponse: (r) => r.toJson(),
      handler: (doc, ctx) async {
        _refuseUnauthenticatedDiscovery(public, ctx);
        // ignore: deprecated_member_use
        return discovery_v0_3.Response(
          supportedTypes: _discoverable(doc.payload.patterns),
          frameworkVersion: release?.join('.'),
          acceptanceWindow: window == null
              ? null
              // ignore: deprecated_member_use
              : discovery_v0_3.AcceptanceWindow(
                  maxAgeSeconds: window.maxAgeSeconds,
                  clockSkewSeconds: window.clockSkewSeconds,
                ),
        );
      },
    );
    // ignore: deprecated_member_use
    on<discovery_v0_1.Payload, discovery_v0_1.Response>(
      spec: discovery_v0_1.spec,
      // ignore: deprecated_member_use
      decode: discovery_v0_1.Payload.fromJson,
      encode: (p) => p.toJson(),
      encodeResponse: (r) => r.toJson(),
      handler: (doc, ctx) async {
        _refuseUnauthenticatedDiscovery(public, ctx);
        // ignore: deprecated_member_use
        return discovery_v0_1.Response(
          supportedTypes: _discoverable(doc.payload.patterns),
          frameworkVersion:
              release == null ? null : '${release[0]}.${release[1]}',
        );
      },
    );
    // ignore: deprecated_member_use
    on<discovery_v0_2.Payload, discovery_v0_2.Response>(
      spec: discovery_v0_2.spec,
      // ignore: deprecated_member_use
      decode: discovery_v0_2.Payload.fromJson,
      encode: (p) => p.toJson(),
      encodeResponse: (r) => r.toJson(),
      handler: (doc, ctx) async {
        _refuseUnauthenticatedDiscovery(public, ctx);
        // ignore: deprecated_member_use
        return discovery_v0_2.Response(
          supportedTypes: _discoverable(doc.payload.patterns),
          frameworkVersion: release?.join('.'),
        );
      },
    );
  }
  // --- end trust-task-discovery 0.1 / 0.2 / 0.3 / 0.4 -------------------------

  void _refuseUnauthenticatedDiscovery(bool public, RequestContext ctx) {
    if (!public && ctx.authenticatedSender == null) {
      // The generic wording any permission failure uses: a
      // discovery-specific message would confirm discovery is installed.
      throw ctx.refuse(
        const RejectReason(
          code: StandardCode.permissionDenied,
          message: 'permission denied',
        ),
      );
    }
  }

  List<String> _discoverable(List<String>? patterns) => <String>[
        for (final key in _routes.keys.toList()..sort())
          if (!key.contains('#') && _queryMatches(patterns ?? const [], key))
            key,
      ];

  /// `MAJOR.MINOR` or `MAJOR.MINOR.PATCH` as three numbers, or null.
  static List<int>? _frameworkRelease(String v) {
    final m = RegExp(r'^(\d+)\.(\d+)(?:\.(\d+))?$').firstMatch(v);
    if (m == null) return null;
    return [int.parse(m[1]!), int.parse(m[2]!), int.parse(m[3] ?? '0')];
  }

  /// Answer one request. Never throws.
  ///
  /// Anything that escapes the pipeline — an encoder that throws on the
  /// response, a payload `jsonEncode` cannot write, an authenticator or route
  /// failing in a way the steps below do not anticipate — is answered as
  /// `internalError` (`500`), never propagated into the caller's HTTP stack.
  Future<HttpsReply> handle(HttpsRequest request) async {
    try {
      return await _handle(request);
    } on Object catch (error, stackTrace) {
      _emit(InternalFailure(error: error, stackTrace: stackTrace));
      return _internalErrorReply();
    }
  }

  Future<HttpsReply> _handle(HttpsRequest request) async {
    if (_normalizePath(request.path) != _path) return const HttpsReply(404);
    if (request.method.toUpperCase() != 'POST') {
      return const HttpsReply(405, headers: {'allow': 'POST'});
    }
    if (!_isJson(request.headers['content-type'])) {
      return const HttpsReply(415);
    }
    if (request.body.length > bodyLimitBytes) return const HttpsReply(413);

    final Map<String, dynamic> json;
    final TrustTaskDocument<Object?> envelope;
    try {
      json = jsonDecode(utf8.decode(request.body)) as Map<String, dynamic>;
      envelope = TrustTaskDocument<Object?>.fromJson(json, (p) => p);
    } on Object catch (error, stackTrace) {
      _emit(DocumentMalformed(error: error, stackTrace: stackTrace));
      return _malformedBody();
    }

    String? peer;
    final header = request.headers['authorization'];
    if (header != null) {
      final token = _bearer(header);
      if (token != null) {
        try {
          peer = await auth.resolve(token);
        } on Object catch (error, stackTrace) {
          // An authenticator that fails has authenticated nobody.
          _emit(AuthenticatorFailed(error: error, stackTrace: stackTrace));
          peer = null;
        }
      }
    }

    final exchange = _Exchange(
      HttpsTransport(local: localVid, peer: peer),
      _clock(),
    );

    final transport = exchange.transport;
    final refused = _envelopeChecks(transport, envelope, exchange.now);
    if (refused != null) return refused;

    final (:route, :refusal) = _lookup(envelope.type);
    if (route == null) return _reject(transport, envelope, refusal!);

    // SPEC §12.4, two-sided: within the declared bound a document MUST NOT be
    // refused for its size, and above it SHOULD be refused `malformedRequest`.
    //
    // A document read forward along `extends` is NOT held to the implemented
    // version's bound: its own (later) version may declare a larger one, and
    // a document within that must not be refused for its size. This server has
    // no index of other versions' bounds, so such a document is held only to
    // [bodyLimitBytes], already checked before parsing.
    final forward = routingKey(route.spec.typeUri) != routingKey(envelope.type);
    final bound = route.spec.maxDocumentBytes ?? defaultMaxDocumentBytes;
    if (!forward && request.body.length > bound) {
      return _reject(
        transport,
        envelope,
        const RejectReason(
          code: StandardCode.malformedRequest,
          message: documentTooLargeWireMessage,
        ),
      );
    }
    return route.dispatch(json, exchange);
  }

  /// Steps 5 and 6: the checks that depend on nothing a route holds — expiry,
  /// recipient, freshness and identity, in §7.2 order, then the attribution
  /// gate. Null when the document passes them.
  ///
  /// They run before the route lookup, so an unattributed sender cannot tell a
  /// registered `type` from an unregistered one by its answer.
  HttpsReply? _envelopeChecks(
    HttpsTransport transport,
    TrustTaskDocument<Object?> doc,
    DateTime now,
  ) {
    // The cheap, local checks, in §7.2 order, which is consumeInbound's and the
    // Rust server's: a document that fails two of them is refused for the same
    // reason by each.
    //
    // Except with no authenticated sender. Then the only identity that can
    // disagree is the recipient, and §8.1 suppresses that refusal: there is
    // nobody to address it to, and a wrongRecipient answer would tell an
    // unauthenticated prober which VIDs this server is not. So identity runs
    // first, and a misaddressed document stays indistinguishable from one that
    // did not parse.
    final resolution = resolveParties(transport, doc);
    HttpsReply? identity() => resolution.error == null
        ? null
        : _reject(
            transport,
            doc,
            identityMismatchReason(resolution.error!),
            consistency: resolution.error,
          );

    final unattributed = transport.peer == null;
    if (unattributed) {
      final refused = identity();
      if (refused != null) return refused;
    }
    final basic = validateBasic(doc, now, localVid ?? '');
    if (basic != null) return _reject(transport, doc, basic);
    final fresh = validateFreshness(doc, now, freshness);
    if (fresh != null) return _reject(transport, doc, fresh);
    if (!unattributed) {
      final refused = identity();
      if (refused != null) return refused;
    }

    if (requireAttribution && transport.peer == null && doc.proof == null) {
      return _reject(
        transport,
        doc,
        const RejectReason(
          code: StandardCode.proofRequired,
          message: attributionRequiredWireMessage,
        ),
      );
    }

    return null;
  }

  Future<HttpsReply> _dispatch<P, R>({
    required Map<String, dynamic> json,
    required _Exchange exchange,
    required SpecPolicy spec,
    required P Function(Map<String, dynamic> json) decode,
    required Object? Function(P payload) encode,
    required Object? Function(R payload) encodeResponse,
    required Future<TrustTaskDocument<R>?> Function(
      TrustTaskDocument<P> doc,
      RequestContext ctx,
    ) handler,
  }) async {
    final transport = exchange.transport;
    final now = exchange.now;

    // Read as [spec]'s version: unchanged for that version itself, pruned to
    // what [spec]'s schema knows for a later one whose declared `extends` chain
    // reached it (the route lookup established that). `json` stays as
    // received, and the proof and the item-11 digest are taken over it.
    final VersionRead<P> read;
    try {
      P payloadFromJson(Object? p) => decode(p! as Map<String, dynamic>);
      final index = extendsIndex;
      read = index == null
          ? readForVersion<P>(json, spec, payloadFromJson)
          : readForVersion<P>(json, spec, payloadFromJson, index: index);
    } on Object catch (error, stackTrace) {
      final envelope = TrustTaskDocument<Object?>.fromJson(json, (p) => p);
      _emit(PayloadDecodeFailed(
        documentId: envelope.id,
        type: envelope.type,
        error: error,
        stackTrace: stackTrace,
      ));
      // The decoder's own words name members and types — this consumer's
      // internal layout (SPEC §12.4). The category is what a producer can act on.
      return _reject(
        transport,
        envelope,
        const RejectReason(
          code: StandardCode.malformedRequest,
          message: 'payload does not match the specification',
        ),
      );
    }
    final TrustTaskDocument<P> doc;
    switch (read) {
      case VersionRefused(:final document, :final reason):
        return _reject(transport, document, reason);
      case VersionAccepted(doc: final accepted):
        doc = accepted;
    }

    // Steps 5 and 6 ran over the envelope before the route lookup (see
    // [_envelopeChecks]). The typed read leaves the members they look at as
    // received, so this identity resolution agrees with that one.
    // consumeInbound repeats the §7.2 checks below; they are pure, so the
    // repeat changes nothing.
    final resolution = resolveParties(transport, doc);
    if (resolution.error != null) {
      return _reject(
        transport,
        doc,
        identityMismatchReason(resolution.error!),
        consistency: resolution.error,
      );
    }

    final allowed = allowedDidMethods;
    final proof = doc.proof;
    // Every member of a proof set is screened: one by an unacceptable method
    // fails the document (SPEC §4.7.4).
    if (allowed != null &&
        proof != null &&
        proof.proofs
            .any((p) => !_didMethodAllowed(p.verificationMethod, allowed))) {
      return _reject(
        transport,
        doc,
        // Does not name the accepted methods: that is deployment configuration,
        // and echoing it would let a probe fingerprint the fleet.
        const RejectReason(
          code: StandardCode.proofInvalid,
          message: proofInvalidWireMessage,
        ),
      );
    }

    final ctx = RequestContext(
      authenticatedSender: transport.peer,
      local: localVid,
      resolved: resolution.parties!,
      request: TrustTaskDocument<Object?>.fromJson(json, (p) => p),
    );

    final verifier = proofVerifier;
    final validator = payloadValidator;
    var handlerFailed = false;
    final ConsumeOutcome<R> outcome;
    try {
      outcome = await consumeInbound<P, R>(
        transport: transport,
        spec: spec,
        proofPolicy: verifier == null
            ? const ProofPolicy.rejectIfPresent()
            : ProofPolicy.verify(
                _AsReceived(
                  verifier,
                  json,
                  onRejected: (error, stackTrace) => _emit(ProofRejected(
                    documentId: doc.id,
                    type: doc.type,
                    error: error,
                    stackTrace: stackTrace,
                  )),
                ),
              ),
        payloadPolicy: validator == null
            ? const PayloadPolicy.acceptUnvalidated()
            : PayloadPolicy.validate(validator),
        checks: ConsumeChecks(
          freshness: freshness,
          replay: replayProtection
              ? ReplayPolicy.guarded(replayGuard)
              : const ReplayPolicy.notConsequential(),
        ),
        doc: doc,
        myVid: localVid ?? '',
        now: now,
        newErrorId: newUrnUuid,
        payloadToJson: encode,
        responseToJson: encodeResponse,
        // The document as it arrived: the item-11 digest is over it, so a member
        // the payload type does not model still tells two documents apart.
        received: json,
        extendsIndex: extendsIndex,
        handler: (accepted, parties) async {
          try {
            return await handler(accepted, ctx);
          } on Refusal {
            rethrow;
          } on Object catch (error, stackTrace) {
            handlerFailed = true;
            _emit(HandlerFailed(
              documentId: accepted.id,
              type: accepted.type,
              error: error,
              stackTrace: stackTrace,
            ));
            rethrow;
          }
        },
      );
    } on Object catch (error, stackTrace) {
      if (!handlerFailed) {
        _emit(InternalFailure(error: error, stackTrace: stackTrace));
      }
      return _reject(
        transport,
        doc,
        const RejectReason(
          code: StandardCode.internalError,
          message: internalErrorWireMessage,
        ),
      );
    }

    switch (outcome) {
      case Rejected(:final error):
        _emit(DocumentRejected(
          documentId: doc.id,
          type: doc.type,
          error: error,
        ));
      case Suppressed(:final reason):
        _emit(DocumentSuppressed(
          documentId: doc.id,
          type: doc.type,
          reason: reason,
          consistency: resolveParties(transport, doc).error,
        ));
      case Handled() || Accepted() || DuplicateOutcome():
        break;
    }

    // Encoding the answer runs the caller's encoder and jsonEncode, either of
    // which can throw; that is an internalError, not an escape from handle.
    // consumeInbound has already settled the item-11 claim either way.
    try {
      return _replyFor(outcome, encodeResponse);
    } on Object catch (error, stackTrace) {
      _emit(InternalFailure(error: error, stackTrace: stackTrace));
      return _reject(
        transport,
        doc,
        const RejectReason(
          code: StandardCode.internalError,
          message: internalErrorWireMessage,
        ),
      );
    }
  }

  HttpsReply _replyFor<R>(
    ConsumeOutcome<R> outcome,
    Object? Function(R payload) encodeResponse,
  ) {
    switch (outcome) {
      case Handled(:final response):
        return HttpsReply.json(200, response.toJson(encodeResponse));
      case Accepted():
        return const HttpsReply(204);
      case Rejected(:final error):
        return _errorReply(error);
      case Suppressed():
        // §8.1 says emit nothing; HTTP cannot. Answer exactly as for a body
        // that did not parse, so a prober cannot learn the identity was
        // contested (SPEC §12.4).
        return _malformedBody();
      case DuplicateOutcome(:final priorResponse, :final inFlight):
        // §5.1 item 4 and the §4 table: the first execution's result under the
        // status it earned, else 202 while that execution runs, else 204.
        if (priorResponse != null) {
          return outcome.isError
              ? HttpsReply.json(_statusOf(priorResponse), priorResponse)
              : HttpsReply.json(200, priorResponse);
        }
        return HttpsReply(inFlight ? 202 : 204);
    }
  }

  HttpsReply _reject<P>(
    HttpsTransport transport,
    TrustTaskDocument<P> doc,
    RejectReason reason, {
    ConsistencyError? consistency,
  }) {
    final error = reject(transport, doc, newUrnUuid(), reason);
    if (error == null) {
      _emit(DocumentSuppressed(
        documentId: doc.id,
        type: doc.type,
        reason: reason,
        consistency: consistency,
      ));
      return _malformedBody();
    }
    _emit(DocumentRejected(documentId: doc.id, type: doc.type, error: error));
    return _errorReply(error);
  }

  HttpsReply _errorReply(ErrorResponse error) => HttpsReply.json(
        statusForCode(error.payload.code),
        error.toJson((p) => p.toJson()),
      );

  /// The last-resort answer when the pipeline itself threw: an
  /// `internalError` addressed to nobody (the request may not even have
  /// parsed). Built from constants, so it cannot throw in turn; the bare `500`
  /// is a belt-and-braces fallback.
  HttpsReply _internalErrorReply() {
    try {
      return HttpsReply.json(
        statusForCode('internalError'),
        ErrorResponse(
          id: newUrnUuid(),
          type: trustTaskErrorTypeUri,
          issuedAt: systemClock(),
          payload: const ErrorPayload(
            code: 'internalError',
            retryable: false,
            message: internalErrorWireMessage,
          ),
        ).toJson((p) => p.toJson()),
      );
    } on Object {
      return const HttpsReply(500);
    }
  }

  HttpsReply _malformedBody() => HttpsReply.json(
        400,
        ErrorResponse(
          id: newUrnUuid(),
          type: trustTaskErrorTypeUri,
          issuedAt: systemClock(),
          payload: const ErrorPayload(
            code: 'malformedRequest',
            retryable: false,
            message: malformedBodyWireMessage,
          ),
        ).toJson((p) => p.toJson()),
      );
}

/// Verifies the document as it arrived, not as the typed decode would write it
/// back. A payload member the generated type does not model — one from a newer
/// MINOR (§5.2) — is dropped by decoding, and a signature over the original
/// bytes would then fail for a document that is perfectly valid. The Rust server
/// verifies the untyped document for the same reason.
///
/// [onRejected] hears of a proof the verifier refused — what it threw, or
/// nulls when it returned false — for [ProofRejected]. A throw still reaches
/// `consumeInbound`, which answers `proofInvalid` as before.
final class _AsReceived implements ProofVerifier {
  const _AsReceived(this.inner, this.json, {required this.onRejected});

  final ProofVerifier inner;
  final Map<String, dynamic> json;
  final void Function(Object? error, StackTrace? stackTrace) onRejected;

  @override
  Future<bool> verify(Map<String, dynamic> doc) async {
    final bool ok;
    try {
      ok = await inner.verify(json);
    } on Object catch (error, stackTrace) {
      onRejected(error, stackTrace);
      rethrow;
    }
    if (!ok) onRejected(null, null);
    return ok;
  }
}

int _statusOf(Map<String, dynamic> errorDoc) {
  final payload = errorDoc['payload'];
  final code = payload is Map ? payload['code'] : null;
  return code is String ? statusForCode(code) : 500;
}

/// `application/json`, parameters ignored. A missing header is not JSON: the
/// binding makes `Content-Type` a MUST, and guessing would reopen the
/// preflight-free path the check exists to close.
bool _isJson(String? contentType) {
  if (contentType == null) return false;
  return contentType.split(';').first.trim().toLowerCase() ==
      'application/json';
}

String? _bearer(String header) {
  final space = header.indexOf(' ');
  if (space < 0) return null;
  if (header.substring(0, space).toLowerCase() != 'bearer') return null;
  final token = header.substring(space + 1).trim();
  return token.isEmpty ? null : token;
}

/// `/a/b/` and `/a/b` are the same path (§6.1: a trailing `/` is ignored).
String _normalizePath(String path) {
  var p = path.isEmpty ? '/' : path;
  if (!p.startsWith('/')) p = '/$p';
  while (p.length > 1 && p.endsWith('/')) {
    p = p.substring(0, p.length - 1);
  }
  return p.replaceAll(RegExp('/{2,}'), '/');
}

/// A DID URL (`did:<method>:<rest>`) whose method is in [allowed]. Anything that
/// is not a DID URL fails — an `https:` verification method would hand the
/// resolver an arbitrary URL.
bool _didMethodAllowed(String verificationMethod, Set<String> allowed) {
  if (!verificationMethod.startsWith('did:')) return false;
  final rest = verificationMethod.substring(4);
  final colon = rest.indexOf(':');
  if (colon <= 0 || colon == rest.length - 1) return false;
  return allowed.contains(rest.substring(0, colon));
}

/// SPEC §10 slug-glob matching: `*`, `<prefix>/*`, or an exact slug; an empty
/// pattern list matches everything.
bool _queryMatches(List<String> patterns, String typeUri) {
  if (patterns.isEmpty) return true;
  final String slug;
  try {
    slug = slugFromTypeUri(typeUri);
  } on ArgumentError {
    return false;
  }
  for (final pattern in patterns) {
    if (pattern == '*') return true;
    if (pattern.endsWith('/*')) {
      final prefix = pattern.substring(0, pattern.length - 2);
      if (prefix.isNotEmpty && slug.startsWith('$prefix/')) return true;
    } else if (pattern == slug) {
      return true;
    }
  }
  return false;
}
