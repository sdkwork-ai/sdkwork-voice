import type { MediaResource } from './media-resource';

/** Speaker consent captured before a voice is cloned. The signer attests that the reference audio is their own voice or that they are authorized to clone it. */
export interface VoiceCloneConsent {
  /** Must be true; a clone request without accepted consent is rejected. */
  accepted: boolean;
  /** Legal name of the person granting consent. */
  signerName: string;
  /** Verbatim consent statement the signer accepted. */
  statement: string;
  /** Optional signed consent document or recording stored with the profile. */
  evidence?: MediaResource;
  /** When the signer accepted; defaults to the clone request time. */
  acceptedAt?: string;
}
