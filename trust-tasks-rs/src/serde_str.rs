//! Serde for a type that is written as its [`Display`](std::fmt::Display) text
//! and read back through [`FromStr`](std::str::FromStr): a single JSON string,
//! with the parse error as the deserialization error.

/// Implement `Serialize` (as the `Display` text) and `Deserialize` (through
/// `FromStr`) for a type.
macro_rules! serde_via_str {
    ($ty:ty, $expecting:literal) => {
        impl ::serde::Serialize for $ty {
            fn serialize<S: ::serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
                serializer.collect_str(self)
            }
        }

        impl<'de> ::serde::Deserialize<'de> for $ty {
            fn deserialize<D: ::serde::Deserializer<'de>>(
                deserializer: D,
            ) -> Result<Self, D::Error> {
                struct Visitor;

                impl ::serde::de::Visitor<'_> for Visitor {
                    type Value = $ty;

                    fn expecting(&self, f: &mut ::std::fmt::Formatter<'_>) -> ::std::fmt::Result {
                        f.write_str($expecting)
                    }

                    fn visit_str<E: ::serde::de::Error>(self, value: &str) -> Result<$ty, E> {
                        value.parse().map_err(E::custom)
                    }
                }

                deserializer.deserialize_str(Visitor)
            }
        }
    };
}

pub(crate) use serde_via_str;

#[cfg(test)]
mod tests {
    use crate::{TrustTaskCode, TypeUri};
    use serde_json::json;

    #[test]
    fn a_type_uri_is_one_json_string_both_ways() {
        let text = "https://trusttasks.org/spec/acl/grant/1.0#response";
        let uri: TypeUri = serde_json::from_value(json!(text)).unwrap();
        assert_eq!(serde_json::to_value(&uri).unwrap(), json!(text));
    }

    #[test]
    fn a_code_is_one_json_string_both_ways() {
        for text in ["malformedRequest", "acl-grant:notFound"] {
            let code: TrustTaskCode = serde_json::from_value(json!(text)).unwrap();
            assert_eq!(serde_json::to_value(&code).unwrap(), json!(text));
        }
    }

    #[test]
    fn a_bad_string_or_a_non_string_is_refused_with_the_parse_error() {
        let err = serde_json::from_value::<TypeUri>(json!("not a type uri")).unwrap_err();
        let parse_err = "not a type uri".parse::<TypeUri>().unwrap_err();
        assert_eq!(err.to_string(), parse_err.to_string());
        assert!(serde_json::from_value::<TypeUri>(json!(42)).is_err());
        assert!(serde_json::from_value::<TrustTaskCode>(json!({ "code": "x" })).is_err());
    }
}
