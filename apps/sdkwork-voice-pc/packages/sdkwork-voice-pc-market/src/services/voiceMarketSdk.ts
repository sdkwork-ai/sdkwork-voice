import {
  getConfiguredVoiceAppSdkClient,
  listVoiceAudioAssetOptions,
  type SdkworkAppClient,
} from 'sdkwork-voice-pc-core';

import type { VoiceConfig } from './voiceMarketService';
import {
  isVoiceMarketPilotEnabled,
  voiceMarketUnavailableMessage,
} from './voicePilot';

function resolveVoiceAppClient(): SdkworkAppClient {
  return getConfiguredVoiceAppSdkClient() as SdkworkAppClient;
}

function mapOptionToVoiceConfig(
  option: { id: string; name: string; description: string; previewUrl?: string },
  categoryId: string,
): VoiceConfig {
  return {
    id: option.id,
    name: option.name,
    description: option.description,
    categoryId,
    iconName: 'Mic',
    color: 'bg-indigo-500',
    author: 'Sdkwork Voice',
    audioPreview: option.previewUrl,
  };
}

export async function listMarketVoicesFromSdk(query?: string): Promise<VoiceConfig[]> {
  const options = await listVoiceAudioAssetOptions(resolveVoiceAppClient(), { q: query });
  return options.map((option) => mapOptionToVoiceConfig(option, 'market'));
}

export async function listMyVoicesFromSdk(): Promise<VoiceConfig[]> {
  const client = resolveVoiceAppClient();
  const page = await client.voice.voiceProfiles.list({ pageSize: 50 });
  const items = Array.isArray(page.items)
    ? (page.items as unknown as Array<Record<string, unknown>>)
    : [];
  return items
    .filter(
      (item) => item.status === 'ready' && typeof item.voiceId === 'string' && item.voiceId,
    )
    .map((item) => ({
      id: String(item.voiceId),
      name: String(item.name ?? ''),
      description: String(item.description ?? ''),
      categoryId: 'custom',
      iconName: 'User',
      color: 'bg-indigo-500',
      author: 'Sdkwork Voice',
    }));
}

export function ensureVoiceMarketAccessMode(): 'pilot' | 'sdk' {
  if (isVoiceMarketPilotEnabled()) {
    return 'pilot';
  }
  try {
    resolveVoiceAppClient();
    return 'sdk';
  } catch {
    throw new Error(voiceMarketUnavailableMessage());
  }
}

/**
 * Whether the clone entry point can run in this build.
 *
 * Pilot mode runs the offline demo clone; otherwise a configured voice app SDK
 * client is required. The clone entry point must not be gated on pilot mode
 * alone, because that hides the real clone flow in every production build.
 */
export function isVoiceCloneAvailable(): boolean {
  if (isVoiceMarketPilotEnabled()) {
    return true;
  }
  try {
    resolveVoiceAppClient();
    return true;
  } catch {
    return false;
  }
}

/**
 * Canonical consent statement stored with a cloned voice. It is deliberately a
 * stable English sentence instead of the localized UI copy: the stored consent
 * is audit evidence, so it must not change with the caller's language.
 */
const CLONE_CONSENT_STATEMENT =
  'I confirm that I am using my own real voice for cloning, or I have obtained explicit legal authorization from the voice owner.';

export interface VoiceCloneRequest {
  /** Billed consent signer; defaults to the signed-in user's name from the form. */
  signerName: string;
  /** Data URL of the recorded or uploaded reference audio. */
  audioDataUrl: string;
  mimeType: string;
  durationSeconds: number;
  description?: string;
  name: string;
}

export interface VoiceCloneProfile {
  id: string;
  name: string;
  description: string;
  status: string;
  voiceId?: string;
  lastError?: string;
}

function mapProfileRecord(record: Record<string, unknown>): VoiceCloneProfile {
  const voiceId = typeof record.voiceId === 'string' ? record.voiceId : undefined;
  return {
    id: String(record.id ?? ''),
    name: String(record.name ?? ''),
    description: String(record.description ?? ''),
    status: String(record.status ?? ''),
    ...(voiceId ? { voiceId } : {}),
    ...(typeof record.lastError === 'string' ? { lastError: record.lastError } : {}),
  };
}

/**
 * Creates a cloned voice profile. The backend stores the consent, enqueues a
 * `voice_clone` task for the provider, and returns the profile in `training`
 * status; callers poll {@link retrieveVoiceCloneProfile} until it is `ready`.
 */
export async function createVoiceCloneProfile(
  request: VoiceCloneRequest,
): Promise<VoiceCloneProfile> {
  const client = resolveVoiceAppClient();
  const created = await client.voice.voiceProfiles.create({
    name: request.name,
    ...(request.description ? { description: request.description } : {}),
    kind: 'cloned',
    samples: [
      {
        kind: 'audio',
        source: 'data_url',
        url: request.audioDataUrl,
        mimeType: request.mimeType,
        durationSeconds: request.durationSeconds,
      },
    ],
    consent: {
      accepted: true,
      signerName: request.signerName,
      statement: CLONE_CONSENT_STATEMENT,
      acceptedAt: new Date().toISOString(),
    },
  });
  return mapProfileRecord(created as Record<string, unknown>);
}

export async function retrieveVoiceCloneProfile(
  profileId: string,
): Promise<VoiceCloneProfile> {
  const client = resolveVoiceAppClient();
  const item = await client.voice.voiceProfiles.retrieve(profileId);
  return mapProfileRecord(item as unknown as Record<string, unknown>);
}
