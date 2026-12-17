/* ============================================================
   Trust Tasks — Taxonomy
   ------------------------------------------------------------
   This file holds the hand-edited taxonomy (categories).
   The registry index (window.TT_TASKS, window.TT_SHARED,
   window.TT_STATS) is generated from specs/<slug>/<version>/ by
   scripts/build-registry.mjs and written to
   tasks.generated.js, which is loaded after this file in
   index.template.html (TT_STATS counts these categories).

   IMPORTANT: keep `id` values in sync with the enum in
   `specs/spec.meta.schema.json#/properties/category`. The build
   pipeline validates every spec's `category` against that enum;
   a category listed here without a matching enum value is dead
   weight, and an enum value missing here makes its specs render
   without a name / color in the site (they fall through to the
   `var(--tt-navy)` default in `components.jsx::catColor`).
   ============================================================ */

window.TT_CATEGORIES = [
  {
    id: "access-control",
    name: "Access Control",
    color: "violet",
    blurb: "ACL, role, capability, and permission tasks — granting, revoking, and managing access-control privileges between parties (acl/*).",
    icon: "key"
  },
  {
    id: "agreement",
    name: "Agreement",
    color: "violet",
    blurb: "Tasks that carry an agreement between two parties: the terms offered, the understanding tested, and the decision recorded (terms/*, understanding/*).",
    icon: "handshake"
  },
  {
    id: "ai-agents",
    name: "AI Agents",
    color: "coral",
    blurb: "Tasks specific to AI-agent interaction patterns — capability negotiation, supervised execution, audit-bound delegation.",
    icon: "cpu"
  },
  {
    id: "authentication",
    name: "Authentication",
    color: "coral",
    blurb: "Login, session, challenge/response, passkey, step-up. Covers SIOPv2 self-issued auth, WebAuthn enrollment + login, and approval flows (auth/*, confirm/*).",
    icon: "shield-check"
  },
  {
    id: "chat",
    name: "Chat",
    color: "teal",
    blurb: "Conversational messaging: person-to-person direct messages (chat/direct/*), and author-signed, hash-linked agent/bridge messages for audit (chat/message).",
    icon: "message"
  },
  {
    id: "consent",
    name: "Consent",
    color: "amber",
    blurb: "Authorization-to-proceed tasks that gate whether an interaction — a connection, channel, group, or conversation — may reach a protected party such as an AI agent, with operator consent on first contact (consent/*).",
    icon: "shield"
  },
  {
    id: "credentials",
    name: "Credentials",
    color: "amber",
    blurb: "Vault / credential management — store, release, proxy-login, sync. The wallet's password / passkey / SIOP / OAuth surface (vault/*).",
    icon: "wallet"
  },
  {
    id: "data-exchange",
    name: "Data Exchange",
    color: "sky",
    blurb: "Data-transport, sync, and event-stream tasks — push notifications and incremental delta synchronisation between consumers (sync/*).",
    icon: "arrows-exchange"
  },
  {
    id: "did-management",
    name: "DID Management",
    color: "teal",
    blurb: "Lifecycle, hosting, and registry operations for DIDs hosted on a Trust-Tasks-aware service: claim a path, publish a signed log, disable or rotate a DID, manage hosting domains and the server registry.",
    icon: "id-card"
  },
  {
    id: "framework",
    name: "Framework",
    color: "navy",
    blurb: "Framework-defined response and meta types that every Trust Task ecosystem reuses (e.g. trust-task-error, trust-task-discovery).",
    icon: "anchor"
  },
  {
    id: "governance",
    name: "Governance",
    color: "navy",
    blurb: "Policy authoring, rule-engine evaluation, and decision tasks — Rego policy CRUD plus dry-run evaluation against a request context (policy/*).",
    icon: "scale"
  },
  {
    id: "identity",
    name: "Identity",
    color: "sky",
    blurb: "Identity-anchor, device-binding, and persona tasks — registration, heartbeat, disable, and remote wipe of Companion / Service consumers (device/*).",
    icon: "user-circle"
  },
  {
    id: "key-management",
    name: "Key Management",
    color: "navy",
    blurb: "Custody and lifecycle of cryptographic key material held on a producer's behalf — create, import, list, rename, revoke, and the signing-oracle surface that exercises a key without ever exporting it (keys/*).",
    icon: "key"
  },
  {
    id: "messaging",
    name: "Messaging",
    color: "teal",
    blurb: "Messaging-infrastructure operation of a mediator or relay — account and ACL administration, queue-limit management, and liveness/capability ping. Operator-facing control of the message-transport substrate itself, distinct from the application-level access-control of acl/* (messaging/*).",
    icon: "server"
  },
  {
    id: "notifications",
    name: "Notifications",
    color: "amber",
    blurb: "Push wake-up control plane — register a device's push channel with a gateway, provision the VTA-owned trigger allowlist, and request a contentless wake (push/*). The contentless doorbell itself rides the push transport binding.",
    icon: "bell"
  },
  {
    id: "payments",
    name: "Payments",
    color: "amber",
    blurb: "Payment-flow tasks — settlement initiation, invoice exchange, payer/payee identity binding. (Reserved; no specs yet.)",
    icon: "credit-card"
  },
  {
    id: "provenance",
    name: "Provenance",
    color: "violet",
    blurb: "Evidence of how an artifact or a flow came to be \u2014 process attestation bound to a Verifier-supplied challenge, ceremony receipts, and other records asserting that something was produced the way it is claimed to have been.",
    icon: "anchor"
  },
  {
    id: "reputation",
    name: "Reputation",
    color: "sky",
    blurb: "Reputation, attestation, and trust-score tasks. (Reserved; no specs yet.)",
    icon: "star"
  }
];
