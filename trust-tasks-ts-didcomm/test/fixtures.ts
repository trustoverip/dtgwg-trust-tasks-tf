// Interop vectors: DIDComm authcrypt envelopes packed by the other
// implementations, which this package must open. Authcrypt is not
// byte-deterministic (fresh ephemeral key, IV and CEK per message), so interop
// is asserted by one library packing and another opening.
//
// - GO_PACKED — packed by the Go binding's own ECDH-1PU (trust-tasks-go/didcomm),
//   copied verbatim from trust-tasks-didcomm/tests/fixtures/go-authcrypt-interop.json
//   (the vector the Rust crate opens with affinidi-messaging-didcomm).
// - AFFINIDI_PACKED, AFFINIDI_PACKED_MULTI — packed by affinidi-messaging-didcomm
//   (the library under the Rust and Dart bindings), copied verbatim from
//   trust-tasks-go/didcomm/testdata/authcrypt-interop{,-multi}.fixture.json; that
//   directory's README records how they were produced.
//
// The TypeScript -> Rust direction is the other way round: test/rust-interop-fixture.ts
// writes trust-tasks-didcomm/tests/fixtures/ts-authcrypt-interop.json, which
// trust-tasks-didcomm/tests/interop.rs opens. Regenerate it with
// `npm run rust-interop-fixture` when the envelope or vti-didcomm-js's wire changes.

export interface SingleVector {
  jwe: string;
  recipientKid: string;
  recipientPrivX25519: string;
  senderKid: string;
  senderPubX25519: string;
}

export const GO_PACKED: SingleVector = {
  "jwe": "{\"protected\":\"eyJhbGciOiJFQ0RILTFQVStBMjU2S1ciLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIiwidHlwIjoiYXBwbGljYXRpb24vZGlkY29tbS1lbmNyeXB0ZWQranNvbiIsInNraWQiOiJkaWQ6ZXhhbXBsZTphbGljZSNrZXkteDI1NTE5LTEiLCJhcHUiOiJaR2xrT21WNFlXMXdiR1U2WVd4cFkyVWphMlY1TFhneU5UVXhPUzB4IiwiYXB2IjoiUUJITElMck5JQkdRN05ybW9TZ0JONFV2VHVCVzdJM0FCQTlfTU9TQ255dyIsImVwayI6eyJrdHkiOiJPS1AiLCJjcnYiOiJYMjU1MTkiLCJ4IjoibEZTdncybTdKeDJWWHdxNnR0dXZ0amJxdVpiM090ZktHeVFnNGJ6U0NpQSJ9fQ\",\"recipients\":[{\"header\":{\"kid\":\"did:example:bob#key-x25519-1\"},\"encrypted_key\":\"6yc5F4aoTvgd0zvyW4TJjLNNvHi6N8rqN0SDTSvbLi85tHs8FWUhf0r0yNnCHJeDBkS7RTZ7ZJiNHVSRzmSccwcLe4vMsOoZ\"}],\"iv\":\"oOx39u3sce7ea9pdI80Kgg\",\"ciphertext\":\"TO0jiHBlGKPSrO93jI_YlLGMeRSwi5zxMiy2wgbKIHmWfEU-ukQuHW9tNSh2VwuhR_AsBPPHdYhbCwmFuc16H1d3IqFDcEUZXfiArT_9vdzYD-KRyenlEH1TfKyKZ5jLbQPr__G3AXIkwjZyK03yrxN-6vzgxqflzcNVczUPhBw247403T5Vt6i2l3_JsbhMII3fcGCRPz3C-BO5xcsRsleqNSAqPC1NJHclxEMjiNgpPlFPtZhft7DcRvDhgrUlPyCirjF8EVrS6UYuMz5qEUvSMuvFfdwYMqP8KYaR4kuZM8IiVpd4Td94rWbFfxN3XM261vt7IOOrszahRPMRSOzdKv4jc2cT45stcpujei_VSpgzx5BhCAvekLUupIi7qpsnqLj_1JYXtQ3H1LgcjWotjRCZkGh84NHYtuLsCceK4n8P53m79fi-S8kEKf--0LebZihfcZdkUjBeITqaf3HbNkhFiaFUJ0PHr2jniNDiRhk1utS2yZOthDPuRzYsst5DBruEZSLYRMWGb9aserjQi4An3-qsO7iw6NzSlhw\",\"tag\":\"5pmJ3Nb8nMdHQtQ8kIpBfcSky8TJ98hKqOhmLna8lDM\"}",
  "recipientKid": "did:example:bob#key-x25519-1",
  "recipientPrivX25519": "1313131313131313131313131313131313131313131313131313131313131313",
  "senderKid": "did:example:alice#key-x25519-1",
  "senderPubX25519": "7b4e909bbe7ffe44c465a220037d608ee35897d31ef972f07f74892cb0f73f13"
};

export const AFFINIDI_PACKED: SingleVector & { plaintext: string } = {
  "jwe": "{\"protected\":\"eyJ0eXAiOiJhcHBsaWNhdGlvbi9kaWRjb21tLWVuY3J5cHRlZCtqc29uIiwiYWxnIjoiRUNESC0xUFUrQTI1NktXIiwiZW5jIjoiQTI1NkNCQy1IUzUxMiIsInNraWQiOiJkaWQ6ZXhhbXBsZTphbGljZSNrZXkteDI1NTE5LTEiLCJhcHUiOiJaR2xrT21WNFlXMXdiR1U2WVd4cFkyVWphMlY1TFhneU5UVXhPUzB4IiwiYXB2IjoiUUJITElMck5JQkdRN05ybW9TZ0JONFV2VHVCVzdJM0FCQTlfTU9TQ255dyIsImVwayI6eyJjcnYiOiJYMjU1MTkiLCJrdHkiOiJPS1AiLCJ4IjoiaTlhMk0wdmd0NUhZTDlvQWxob3NSV2dadEFaWVJKLUlOY3pjeFpRUFhXTSJ9fQ\",\"recipients\":[{\"header\":{\"kid\":\"did:example:bob#key-x25519-1\"},\"encrypted_key\":\"EYvNu3K3tzSIgR1U5MReASHOSh92rUVmitDmVDI-JkI2xJv_ImsUaU0icN_mwn-qAOhiFR3GNCVFIWF2mc6oFdOani5lWOsk\"}],\"iv\":\"YwiEysuxJbqCGJsLzaK03Q\",\"ciphertext\":\"r1HOT8HfO7935L7TpMhlBr0RFmb18Lf1QxKHt5VK5xF-m6_rqRBuiHZTwHyIWhgGYC4UiZFhRyH875IZ6_ztGGF76iMCSCKU5E2GRNEKmLtASi8zaC6ZFmNNrBskmNnb2UhXo2VmwHE55rAFHt1zx8bWW4tahmvqINxrmaPqVjHVe49ILOLu14uY2yI42yWjp1rwW8gWQEK3_Bbw4qMO7FM0UjY8xJSZ3Uueg8lx3PPd1W9vHfyYDylfM0hS2u5cnTKNZ4okKJN5OfuJkDnORDVtbpx1fPHpRaMsyNU4qNzVMufM66OvxPWIZEw5L560IiHnWxOdHNhy9edupwquaHseHGZwtb3IST0faxVbZmE9JzqdJYb2ZGbzhFb81phzaySC13yuAW4zUnCUJg6ndr-L9hBbRVTNTBg5uZ1ju70So03OFQNeJyt1Utx8W9dryzpQo8ZEFG0SWhAbMdRMUF6kTaP_MriqV7Vhan8PYn4sFc0lftbsiCB70zi5peRtEtHvlG2r-FaxDalPcxdnF0rK94X1US_aW9GkwSg0ltQ\",\"tag\":\"Jj1pBLLypBTBFrf6Cejz2IF3Zcicr8rAZTX1-0qkjUM\"}",
  "plaintext": "{\"body\":{\"id\":\"urn:uuid:00000000-0000-4000-8000-000000000001\",\"issuedAt\":\"2026-06-01T12:00:00Z\",\"payload\":{\"text\":\"hello from affinidi\"},\"type\":\"https://trusttasks.org/spec/example/echo/0.1\"},\"from\":\"did:example:alice\",\"id\":\"urn:uuid:2b1a7e0c-0000-4000-8000-00000000abcd\",\"thid\":\"urn:uuid:00000000-0000-4000-8000-000000000001\",\"to\":[\"did:example:bob\"],\"type\":\"https://trusttasks.org/binding/didcomm/0.1/envelope\"}",
  "recipientKid": "did:example:bob#key-x25519-1",
  "recipientPrivX25519": "0909090909090909090909090909090909090909090909090909090909090909",
  "senderKid": "did:example:alice#key-x25519-1",
  "senderPubX25519": "13be4feaeaf204c7fd3358fc9c00721881d174278128227ec674f37f7fe97b6d"
};

export const AFFINIDI_PACKED_MULTI: {
  jwe: string;
  plaintext: string;
  recipients: { kid: string; privX25519: string }[];
  senderKid: string;
  senderPubX25519: string;
} = {
  "jwe": "{\"protected\":\"eyJ0eXAiOiJhcHBsaWNhdGlvbi9kaWRjb21tLWVuY3J5cHRlZCtqc29uIiwiYWxnIjoiRUNESC0xUFUrQTI1NktXIiwiZW5jIjoiQTI1NkNCQy1IUzUxMiIsInNraWQiOiJkaWQ6ZXhhbXBsZTphbGljZSNrZXkteDI1NTE5LTEiLCJhcHUiOiJaR2xrT21WNFlXMXdiR1U2WVd4cFkyVWphMlY1TFhneU5UVXhPUzB4IiwiYXB2IjoicTJZcVRlVnVKUWRFZFdlX0laTTY5N09DdEM0MUFrcWxRcVVRMDEyaV8wTSIsImVwayI6eyJjcnYiOiJYMjU1MTkiLCJrdHkiOiJPS1AiLCJ4IjoieFlLM1l3TFc2ZkZuSWllSG5hWVM4WjNNaEZUNTluS1diZUZNTFJONkFITSJ9fQ\",\"recipients\":[{\"header\":{\"kid\":\"did:example:carol#key-x25519-1\"},\"encrypted_key\":\"bEvJvokDGESfcnbkZNgRhb2RhGffibiJHYHXAC4NVeeC_ekxQug5Yg75ZSU-dC_-WBIM97qhzDoYVF8dIrBF_F2ct6p2QuBr\"},{\"header\":{\"kid\":\"did:example:bob#key-x25519-1\"},\"encrypted_key\":\"9nTLKulP9z43zOygxMOhaMzAGFCOx82lkyXJcqvfyRsLM5QYYUjosyYq3EQqcI0_dL3k5PVfsskxEmu1mPIvtAj8_HXkkgLz\"}],\"iv\":\"tMeoJ0kVDf_EYhjWvQdGVg\",\"ciphertext\":\"eDXzcdSslcnbHAV-G3r8j-PeJAtzybmHijgXM-Sm4o6dMLOgm-eV52jYhWPdeJW1MLScyuz9Vhbtr1LDhMo0OOn-4fE4PKPU3V_TtNKiTcIps7hA6BbZ4CTzSPro91npiRWT5PVX2YhZO5IowkqVQ3rftPHMlxWpPRXHamC8TrBKkrtrBI7Rnu60bJZf7CICf6nHuZz52vgFjAtSppKGzTFjW9HF3x--sHvQs88NpdXwg-52tCwT_ei0SzifLxu2XR0RfTx5rq2X6BpjAf34svx2PjgolVxfjezagwFg7awERQn8JAPIWl6A9XwtVO53Vrizk2zkA89Arb4VbcAjyVAM1gojajl1REMNS7QQx3iWgM6cGKcFYly-2fYliMFI0amC7LJa7fNwQVwOHLmXfWxaRMy8KH39yzWcPjfE77XSdNs8KCv7HLY9hq3iRDzmEWpPXCvJngIL8VGYrmMb0bw8FPlf0u03PYowvwzarBfg9I6polG96XPJGJJKTlg2R1YtHvOIgnoK8MzSwvMPCueIBJ6OKt7XSMl_E-IifhnanMlaYSnC-r1a636JlxNQwoRRg_AeSvG3UOOx2IOSMMjqTyrEeQwIgmEcCT_yskw\",\"tag\":\"D457Vu9A5WJORgTcHcC_Rzy0fOFNY1kaZQZQFRHqzZI\"}",
  "plaintext": "{\"body\":{\"id\":\"urn:uuid:00000000-0000-4000-8000-000000000002\",\"issuedAt\":\"2026-06-01T12:00:00Z\",\"payload\":{\"text\":\"hello to two recipients from affinidi\"},\"type\":\"https://trusttasks.org/spec/example/echo/0.1\"},\"from\":\"did:example:alice\",\"id\":\"urn:uuid:2b1a7e0c-0000-4000-8000-00000000abce\",\"thid\":\"urn:uuid:00000000-0000-4000-8000-000000000002\",\"to\":[\"did:example:bob\",\"did:example:carol\"],\"type\":\"https://trusttasks.org/binding/didcomm/0.1/envelope\"}",
  "recipients": [
    {
      "kid": "did:example:bob#key-x25519-1",
      "privX25519": "0909090909090909090909090909090909090909090909090909090909090909"
    },
    {
      "kid": "did:example:carol#key-x25519-1",
      "privX25519": "0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b"
    }
  ],
  "senderKid": "did:example:alice#key-x25519-1",
  "senderPubX25519": "13be4feaeaf204c7fd3358fc9c00721881d174278128227ec674f37f7fe97b6d"
};
