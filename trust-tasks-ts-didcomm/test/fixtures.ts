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
// - GO_FORWARD — a two-hop routing/2.0/forward route wrapped by the Go binding
//   (trust-tasks-go/didcomm/forward.go), copied verbatim from
//   trust-tasks-didcomm/tests/fixtures/go-forward-interop.json, which that
//   module's TestWriteForwardInteropFixture writes. The first hop is sealed to
//   two keys of one mediator; `hops[i].next` is what hop i's forward names.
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

export const GO_FORWARD: {
  jwe: string;
  recipientDid: string;
  recipientKid: string;
  recipientPrivX25519: string;
  senderKid: string;
  senderPubX25519: string;
  hops: { next: string; keys: { kid: string; privX25519: string }[] }[];
} = {
  "hops": [
    {
      "next": "did:example:mediator2#key-x25519-1",
      "keys": [
        {
          "kid": "did:example:mediator1#key-x25519-1",
          "privX25519": "1515151515151515151515151515151515151515151515151515151515151515"
        },
        {
          "kid": "did:example:mediator1#key-x25519-2",
          "privX25519": "1717171717171717171717171717171717171717171717171717171717171717"
        }
      ]
    },
    {
      "next": "did:example:bob",
      "keys": [
        {
          "kid": "did:example:mediator2#key-x25519-1",
          "privX25519": "1919191919191919191919191919191919191919191919191919191919191919"
        }
      ]
    }
  ],
  "jwe": "{\"protected\":\"eyJ0eXAiOiJhcHBsaWNhdGlvbi9kaWRjb21tLWVuY3J5cHRlZCtqc29uIiwiYWxnIjoiRUNESC1FUytBMjU2S1ciLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIiwiYXB2IjoiajE3YmlyN0hYY3cwTF95dDJGT19sTEp0SWczYkNHRlJTdlhtZ3NFX1E0YyIsImVwayI6eyJrdHkiOiJPS1AiLCJjcnYiOiJYMjU1MTkiLCJ4IjoiMDNtdDR6N1U4dzNfMTFOQk9yRjhyT2Ffd0RNZkU0MjRfRlZiV2pxaW9XdyJ9fQ\",\"recipients\":[{\"header\":{\"kid\":\"did:example:mediator1#key-x25519-1\"},\"encrypted_key\":\"CnFpqMLW-ES6fOmrAozgbmR4W9ruviGvIHHRBjPbfqYQXZmKhy02D7U5svX4Ac5JgVZy57lIzxVa5i9jkBgIMZJKcRKrmjfK\"},{\"header\":{\"kid\":\"did:example:mediator1#key-x25519-2\"},\"encrypted_key\":\"Jg29R8vQavsprQk88i5aH4CvJAbjLlJ7yICMpSIFHaEDk41nT1GGMbSxP7oYZOlPk7hpnQvqKOQqiznc8nBwQicY6iHBX_Ox\"}],\"iv\":\"v7Ooh18t7l3iwjt6SVkUWw\",\"ciphertext\":\"YQQYOIjCqASEbgAy4h-Og9i9eiEY33PdMhDUW5_uJfFwfWrdgXn7OukMozl-HZ-cxLWaYccR_VacK__zLEImi48v7hNIKaKR17djqpdU87hCIWNj-ED-DdfK94jBWQyhh3EXOhAUNu2TezInzq-BdCYG1tqz_5I9TXOohWsSdEsnqOuupbnGtcDNTNVrBZ8LqQAKa6_l5xruhRW1nnc7ylPGquFZ_ZiAYG-h4RjlwD9myPYp_PYRuseVIKkmcbCgDewI7MruEmuw_pwmhuVBAnzBCnsMIK0bnCOl92z7o3kJGmg7qsD34Tfkgo_GTyieFU6QgpFi_6vJ5ZgcJOnYQmsNeCF7EYt4giU4mBx05TSNNCjMN5ZelQPVN06y3sRs7MwJ9bdi5RXN8QL8GVtky3NurQG4QmxevmPQoG0dZs5uMraMh7MYkCVe1-Epvmxv1B12N3MKWunYVSTWLJyQV5jP4EenVJaTBsnJFW_RBD5GZ2D4zO8w5SeiMF25Xqt-ZjwO1wJEJJUpimKUm4bKplR021D6Nu76GeRfBL6EVh-of_NFwmxlAQfPsTWAWtp7yFggEJFU02RJLAu2RqDUX2088rgT7E47-ItmzXq5frp1TPZxnV4yNqHTmZ6XgOci9Wg1Lmo4JGYBE2xOYcOvH0WFJKdM-0G-PQb8GRHKkVLzNG2zNIj1A1mLgW8TN_UWoK7OUkv5HoFZ-dNZGuoznx3y88M0_TLvfiX1B1A-pe10eoZXDXmCNjPTs9pV-tiCUl3siDDZMMkkMkgIL6Pr8O7nLu5woEg747m3NaVW_Us30LujqaDRIDzc2TVx_-4llwmGvvk5LQtEREWKKCZMLHd0WUgZ38AwR2piM6HbOYU1iZAsDhO6ZrkR1AGP0iskZJauKqN2yuiaebNnaxAX8i7_kuGvei_kY0vOAWXBTUY1arLdPgTNq7W54s4mFiu2NMN511C5o9b7c-JQvlyUX7GiZKgM0VSCvIscIOxwblxmoRvdVf-zOptzYRONtqf51QciUeLbuGsrUfWjUL5AZ3PrVY8gXs9MXjog-RIqx_WCRKyoz7i6kvYXgZg7IM7kJA_o1OnoTW710IdRSxoL0WFxTJrTjiIb_oX_DWcyp9D2MSe2qku__22cGgPlIMIpRVuUqRbztSmapeNdCm7UaRjFPuFxGYSsRhb8q66ttSIIMC4H2cJ89B2P9E6Pe3F88GFQHyZf4bjqAgWpATQF9jFjvENqjqz8y-h8CvKhs6dqGOrj9SSeifxyaaZRgf0BH-zGzyZ4wePy9T_coUYeiimURfC3EKpMJzndMIZXw1NCPnUF_MuWrsBWKwEodae-uxp56HgPbapd7VJiJF42QkGcLkGQDXtQ5u9OhnbpZq2CSUNP0CW3m4g9uMflgaDWsSWqaEwSnA4lecdr-icOMWLSjYDLqt-i9CvZaQPQYv9nIfnAHAWVoBBVmTmMUyvfSC2Fs99rKQhzO3i4X3XbFDby81roecbHCGOWgdN6onHYjP0UY8vMXC5Y28Ku-vr3xkJhHFe-ISjtq2RzLs65VZv2-Kc4iYPMXRd0zCuoCpgZocJ_fq16uL-D3u0q1L-f4t5OytJPRIsh8k84prwPxf2ExynhEr6pTsFVyXB-G5Rrv1KDB_SnSYgqGad1n-EK_7mz3mgxabSash5jadc3d0n4H_4z6UWJ8FpNspzWB2uPraqh4XmTEHn14xjCGcrzUPLxiY4w0uqP7O1s_mk2Gh94R_CfN-fJLxoG5BufZ1qi0Ay4ay_WbFYWgDBVFmLpbcpxGWb_fUxdSYumZ5qptBJDaODcAqnvCQYEfTqHbiClzDzJ_kCuzBsd3ZxYh26iw5lRL-XtqOhsj9CMXk0vyP0BRJMBj5KnjvpPRN5CCDG-Fgm1DwyFHyf4cIFplRsXkh7k4ipdE94nNp8qZlakvVyKRKM-FBObHR4Hnb4StQ6U-ULhSQIeaxjoXHg8xvcOrAzmF1VstgptHlxJaec3gy8hGvg8zsGqERYvO7mQVXgSgmOPs_zZPCqN8pBKOArIZPAGjLtgxCdl_rOWdAzY8Inj5eQfm8XJ75uIpmL9q6xKa63ut-GQHEHNB_5tQFvrQz-UwTGPCs-NlItNDFWMRYzjD75Hb0qWfmkLgwiUnsHub_g8u7mCDDx_uXRlrXhS_rGGnlP90PNXr0DH_5glI4JQ0wQhI2lKcSEnqAUkSHGQ-I8lh6h-60SYjdFN-yqCwYKrCHUzUQTPmNRUzSdtc_czvZNn-Drz1dDl7TH0uSf9-LK1LJxQ-9MnS6dh5KpTA1LPwPHYncH2TOZrY3hc6E1DYKFcXpmEEYz8Znjk_xDK1Jm2wSleBU_WrbGQJTTLFwQudC0kF6zIs6y9f5mpaFIL-GqheCrs3-JHV9kQdNcxvf_7tGrcGHGpJmMKID_25U7g2VpqiD7qUrtQy_KzVx6vwr1QwTmZ3u586oByJfW8_ieeHCVI5Wlm3Z_aCTcy54qVOq0eK0fhSB2eV98AKxP9vGQgzDtDoVrYWzewaJ25U7aVnBocL9v6N5y5DIBsRX3tha7iKMKMwLi-HZ65O9hHYO-6fAA3WBFKmm3whmoNuFkpxoLIFvNV3Ri1Tu5bBKu12fTpfCf5gPe0MXGlebExVCf0F98Q769_2Xy4HSWxk9V7q6JDphTJ_dgEpuW5Vbdd1odS4Y6qn8sPlwEFnA3RhKFj2pNTMxsVLeZyOC1I5utwFlkIyZWIcTy842sN8eC9Lqk2a3M0e89GjnEG5aBhUEUWShjuCt2noLUTm6_If_MUn_qsvhpOxe3W-IPKjlqhI2m9osR_DxmkvLOc-L2-1479QKYUFRag4tma5S1BV3CaKVyRGfhq3ljCtdFR_uOktullr9ITuts8S6ofUigecNyzjPK_TXu51CDxO_CD311ef0rvtLRccHQeN0n2NLbc5hSfl8V33FIoKIsLwCSp_m6Pvt52olSicBNNrBnXZ2ynxQ1Wz9nZ6vIBspe6z2KqNcirNmsKgJImXEi1UKBp90lECeBWhVdYbIEQfoauthF41E9Tu9M7Y3_mtSsLkoZCdIF7nbU5z2E8h6gN0hyoSgHnzkeLKSCCYIlfjyFkg72y4j0QTcaIQ9_00theBO-6PsmN4JWsXCIwCAF_fcZIt46smexgNPVMsEPF-uMCe8AArnAo4x4Y2QZhTYHbJ-rFocgXZ7_pr1dQQwgwlmmns7evg20pdDGJmSwIkATgoX6WppnA47woCNJrqzO4iQ_XxyFCRQZv0CzXI6J4wqLrfi2_NXtFfHu10p0yYm3l1v6XMw1cilGbLonh7nS4y8-3W0MftdE3x4fstspVc7FJkbNG-cya1rfbNBuRVcSbhUQ9kWl-8pG01ULfS3Af0xoZexTfJUgphb_LPJr3AG3r8_569qu8TYdwT0tCC7GnbaSP0Sq3M-4YCkWohMWJKylhXtv_nGKGCEDZ72oQqHNuHJjOnx9DjGGizQgXKRPGjspu5AC_zY16yZQtYWIA9r9d7vCbPtll6AcMGZ6R1c8d4aHGU1WfSof3LtJi6UkPdD1bbe76-sqYn3pyVtAaGYCgx_4D-Cc0hxaFjCYXJJ_ZvbM35klpcqJShTBl2ZXV-LfXDdHwdCvJTlIbb5PtWQ7CXKTJJl3_kOohBdbp9AEiqeXbqE-ssY_dTkHE_Mg\",\"tag\":\"nVx9TkcadRdJitmfWfzeNiL40RfECKXiuqNJQhrzdLI\"}",
  "recipientDid": "did:example:bob",
  "recipientKid": "did:example:bob#key-x25519-1",
  "recipientPrivX25519": "1313131313131313131313131313131313131313131313131313131313131313",
  "senderKid": "did:example:alice#key-x25519-1",
  "senderPubX25519": "7b4e909bbe7ffe44c465a220037d608ee35897d31ef972f07f74892cb0f73f13"
};
