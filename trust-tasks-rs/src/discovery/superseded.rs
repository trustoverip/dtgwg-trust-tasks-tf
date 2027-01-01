// --- trust-task-discovery 0.3 / 0.4 (superseded) ----------------------------
//! `trust-task-discovery` 0.3 and 0.4 — superseded by 0.5, and answered only
//! because a responder answers each version in the version it was asked.
//!
//! **Everything for those versions is in this file** — the methods
//! [`DiscoveryRegistry::respond_to_v0_3`] (0.3) and
//! [`DiscoveryRegistry::respond_to_v0_4`] (0.4), and their tests. A withdrawal
//! batch deletes the method, helper and tests of each version it withdraws and
//! keeps the other; the file and the `mod superseded;` line in `discovery.rs`
//! go with the last one. Nothing else in the crate calls them. (0.3's tests
//! are still in `discovery.rs`, which tests the window through it and 0.5
//! alike.)

// The generated 0.3 and 0.4 types are deprecated (superseded); naming them is
// the point of this file.
#![allow(deprecated)]

use super::{AcceptanceWindow, DiscoveryRegistry};
use crate::specs::trust_task_discovery::v0_3 as wire_v0_3;
use crate::specs::trust_task_discovery::v0_4 as wire_v0_4;

impl DiscoveryRegistry {
    /// Build a response to a `trust-task-discovery/0.3` `query`, listing
    /// every registered Type URI whose slug matches at least one of the
    /// query's patterns. Absent or empty patterns produce the full list.
    ///
    /// A URI with no annotation is emitted in shorthand form
    /// ([`wire_v0_3::ResponseSupportedTypesItem::Uri`]). One with a
    /// `requiredExt` policy ([`Self::with_required_ext`]) or a window of its
    /// own ([`Self::with_acceptance_window_for`]) is emitted in expanded form
    /// ([`wire_v0_3::ResponseSupportedTypesItem::Object`]) carrying them.
    /// `frameworkVersion` is the full three-part release (SPEC §5.1.1), and
    /// the response-level `acceptanceWindow` is present when one was
    /// configured ([`Self::acceptance_window`],
    /// [`Self::acceptance_window_from`]).
    ///
    /// 0.3 is superseded; this is removed when 0.3 is withdrawn. A 0.3
    /// window cannot carry the expiry horizon, so it is stated without it:
    /// narrower than the window applied, which 0.3's responder rule 1
    /// permits.
    pub fn respond_to_v0_3(&self, query: &wire_v0_3::Payload) -> wire_v0_3::Response {
        let patterns: Vec<&str> = query
            .patterns
            .iter()
            .flatten()
            .map(|p| p.as_str())
            .collect();
        let supported_types: Vec<wire_v0_3::ResponseSupportedTypesItem> = self
            .matching(&patterns)
            .map(|uri| {
                // Namespaces that don't match the reverse-DNS pattern are
                // skipped rather than panicking on caller-supplied input; if
                // none survives, the member is left out (the schema requires
                // at least one item).
                let required_ext = self
                    .required_ext_for(uri)
                    .map(|namespaces| {
                        namespaces
                            .filter_map(|ns| ns.parse().ok())
                            .collect::<Vec<_>>()
                    })
                    .filter(|namespaces| !namespaces.is_empty());
                let acceptance_window = self
                    .entry_acceptance_windows
                    .get(uri)
                    .map(|window| v0_3_window(*window));
                if required_ext.is_none() && acceptance_window.is_none() {
                    wire_v0_3::ResponseSupportedTypesItem::Uri(uri.to_string())
                } else {
                    wire_v0_3::ResponseSupportedTypesItem::Object {
                        type_: uri.to_string(),
                        required_ext,
                        acceptance_window,
                    }
                }
            })
            .collect();

        wire_v0_3::Response {
            supported_types,
            framework_version: self
                .three_part_framework_version()
                .and_then(|v| v.parse().ok()),
            acceptance_window: self.acceptance_window.map(v0_3_window),
        }
    }

    /// Build a response to a `trust-task-discovery/0.4` `query`, listing
    /// every registered Type URI whose slug matches at least one of the
    /// query's patterns. Absent or empty patterns produce the full list.
    ///
    /// A URI with no annotation is emitted in shorthand form
    /// ([`wire_v0_4::ResponseSupportedTypesItem::Uri`]). One with a
    /// `requiredExt` policy ([`Self::with_required_ext`]) or a window of its
    /// own ([`Self::with_acceptance_window_for`]) is emitted in expanded form
    /// ([`wire_v0_4::ResponseSupportedTypesItem::Object`]) carrying them.
    /// `frameworkVersion` is the full three-part release (SPEC §5.1.1), and
    /// the response-level `acceptanceWindow` is present when one was
    /// configured ([`Self::acceptance_window`],
    /// [`Self::acceptance_window_from`]).
    ///
    /// 0.4 is superseded by 0.5; this is removed when 0.4 is withdrawn. A 0.4
    /// entry cannot carry `vidForm`, so a URI with only a VID form is listed
    /// in shorthand form.
    pub fn respond_to_v0_4(&self, query: &wire_v0_4::Payload) -> wire_v0_4::Response {
        let patterns: Vec<&str> = query
            .patterns
            .iter()
            .flatten()
            .map(|p| p.as_str())
            .collect();
        let supported_types: Vec<wire_v0_4::ResponseSupportedTypesItem> = self
            .matching(&patterns)
            .map(|uri| {
                // Namespaces that don't match the reverse-DNS pattern are
                // skipped rather than panicking on caller-supplied input; if
                // none survives, the member is left out (the schema requires
                // at least one item).
                let required_ext = self
                    .required_ext_for(uri)
                    .map(|namespaces| {
                        namespaces
                            .filter_map(|ns| ns.parse().ok())
                            .collect::<Vec<_>>()
                    })
                    .filter(|namespaces| !namespaces.is_empty());
                let acceptance_window = self
                    .entry_acceptance_windows
                    .get(uri)
                    .map(|window| v0_4_window(*window));
                if required_ext.is_none() && acceptance_window.is_none() {
                    wire_v0_4::ResponseSupportedTypesItem::Uri(uri.to_string())
                } else {
                    wire_v0_4::ResponseSupportedTypesItem::Object {
                        type_: uri.to_string(),
                        required_ext,
                        acceptance_window,
                    }
                }
            })
            .collect();

        wire_v0_4::Response {
            supported_types,
            framework_version: self
                .three_part_framework_version()
                .and_then(|v| v.parse().ok()),
            acceptance_window: self.acceptance_window.map(v0_4_window),
        }
    }
}

/// A window as 0.4 states it: the same members as 0.5.
fn v0_4_window(window: AcceptanceWindow) -> wire_v0_4::AcceptanceWindow {
    wire_v0_4::AcceptanceWindow {
        max_age_seconds: window.max_age_seconds,
        clock_skew_seconds: window.clock_skew_seconds,
        expiry_horizon_seconds: window.expiry_horizon_seconds,
    }
}

/// A 0.4 window as 0.3 states it: without the horizon.
fn v0_3_window(window: AcceptanceWindow) -> wire_v0_3::AcceptanceWindow {
    wire_v0_3::AcceptanceWindow {
        max_age_seconds: window.max_age_seconds,
        clock_skew_seconds: window.clock_skew_seconds,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::type_uri::TypeUri;
    use std::num::NonZeroU64;

    fn registry() -> DiscoveryRegistry {
        DiscoveryRegistry::new()
            .with_type_uri(TypeUri::canonical("acl/grant", 0, 2).unwrap())
            .with_type_uri(TypeUri::canonical("acl/revoke", 0, 2).unwrap())
            .with_type_uri(TypeUri::canonical("trust-task-discovery", 0, 3).unwrap())
    }

    #[test]
    fn v0_4_never_carries_a_vid_form() {
        // 0.4's expanded entry is closed: a URI with only a VID form is listed
        // in shorthand, and one with a window keeps the window but not the form.
        let registry = registry()
            .with_vid_form_for(
                TypeUri::canonical("acl/grant", 0, 2).unwrap(),
                crate::discovery::VidForm::Sha256,
            )
            .with_vid_form_for(
                TypeUri::canonical("acl/revoke", 0, 2).unwrap(),
                crate::discovery::VidForm::Vid,
            )
            .with_acceptance_window_for(
                TypeUri::canonical("acl/revoke", 0, 2).unwrap(),
                NonZeroU64::new(120).unwrap(),
                30,
            );
        let v4 = registry.respond_to_v0_4(&wire_v0_4::Payload { patterns: None });
        let json = serde_json::to_value(&v4).unwrap();
        let entries = json["supportedTypes"].as_array().unwrap();
        assert!(entries[0].is_string(), "acl/grant: {}", entries[0]);
        assert!(entries[1].get("acceptanceWindow").is_some());
        assert!(entries.iter().all(|e| e.get("vidForm").is_none()), "{json}");
        #[cfg(feature = "validate")]
        {
            use crate::validate::ValidatedPayload;
            wire_v0_4::Response::validate_value(&json)
                .unwrap_or_else(|e| panic!("{json} does not validate: {:?}", e.messages()));
        }
    }
}
// --- end trust-task-discovery 0.3 / 0.4 (superseded) ------------------------
