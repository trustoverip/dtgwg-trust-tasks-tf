/** Why a TSP message was refused before a document could be produced. TSP has no
 * anonymous sender (§2), so none of these can be answered with a
 * `trust-task-error` — there is nothing authenticated to reply about (§4).
 *
 * `senderMismatch`: the caller named the sender it resolved keys for
 * (`UnpackParams.senderVid`) and the message's signed cleartext names another
 * VID — a message claiming an identity it cannot prove. */
export type TspFailureKind =
  | "notForThisReceiver"
  | "unsupportedTspVersion"
  | "notFinalRecipient"
  | "senderMismatch"
  | "wrongEnvelopeType"
  | "invalidBody";

/** A TSP message, or a binding envelope object, refused by this package. */
export class TspEnvelopeError extends Error {
  constructor(
    readonly failure: TspFailureKind,
    detail: string,
    /** The authenticated sender, where authentication got that far. */
    readonly sender?: string,
    options?: { cause?: unknown },
  ) {
    super(`tsp: ${failure}: ${detail}`, options);
    this.name = "TspEnvelopeError";
  }
}
