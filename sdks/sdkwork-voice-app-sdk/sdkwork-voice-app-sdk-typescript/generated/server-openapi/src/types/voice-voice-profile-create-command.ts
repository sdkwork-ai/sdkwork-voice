import type { MediaResource } from './media-resource';
import type { VoiceCloneConsent } from './voice-clone-consent';

export interface VoiceVoiceProfileCreateCommand {
  name: string;
  description?: string;
  kind?: 'cloned' | 'uploaded' | 'preset';
  status?: 'training' | 'ready' | 'failed' | 'disabled';
  voiceId?: string;
  providerCode?: string;
  sampleMedia?: MediaResource;
  /** Reference audio samples for a cloned voice (3-30 seconds of clean speech each). Supplying this field starts a voice-clone task; the profile stays `training` until the provider returns its voice id. */
  samples?: MediaResource[];
  consent?: VoiceCloneConsent;
  durationSeconds?: number;
}
