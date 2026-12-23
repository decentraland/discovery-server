import type { IFetchComponent } from '@dcl/core-commons'
import { rejectCanonicalField, rejectIfSigner, wellKnownComponents } from '@dcl/crypto-middleware'

/** The intent the explorer auto-signs on every realm connect (the comms handshake). */
const EXPLORER_COMMS_HANDSHAKE_INTENT = 'dcl:explorer:comms-handshake'

const rejectSceneSigner = rejectIfSigner('decentraland-kernel-scene')
const rejectCommsHandshake = rejectCanonicalField('intent', EXPLORER_COMMS_HANDSHAKE_INTENT)

/**
 * ADR-44 signed-fetch verification. On success the verified wallet is available
 * at `ctx.verification.auth`. Requests signed by scenes are rejected, and so is the explorer's
 * ambient comms-handshake signature: it is auto-signed on every realm connect over a payload that
 * binds neither host nor body, and no route here mints a comms credential, so none should accept it.
 *
 * - required (default): missing/invalid signature -> 401
 * - optional: missing signature passes through (`ctx.verification` undefined);
 *   an invalid signature still fails.
 */
export function createSignedFetchMiddleware(fetcher: IFetchComponent) {
  return ({ optional = false }: { optional?: boolean } = {}) =>
    wellKnownComponents({
      fetcher,
      optional,
      onError: (err: Error) => ({
        error: err.message,
        message: 'This endpoint requires a signed fetch request. See ADR-44.'
      }),
      metadataValidator: (metadata) => rejectSceneSigner(metadata) && rejectCommsHandshake(metadata)
    })
}
