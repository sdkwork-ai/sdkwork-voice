# sdkwork-voice-backend-sdk

Generated SDKWork v3 dual-token transport SDK.

## Installation

```bash
npm install @sdkwork/voice-backend-sdk
# or
yarn add @sdkwork/voice-backend-sdk
# or
pnpm add @sdkwork/voice-backend-sdk
```

## Quick Start

```typescript
import { SdkworkBackendClient } from '@sdkwork/voice-backend-sdk';

const client = new SdkworkBackendClient({
  baseUrl: 'http://localhost:8080',
  timeout: 30000,
});

// Authentication
client.setAuthToken('your-auth-token');
client.setAccessToken('your-access-token');

// Use the SDK
const providerCode = 'providerCode';
const body = {
  mediaResource: {
    id: 'id',
    kind: 'image',
    source: 'drive',
    url: 'url',
    publicUrl: 'publicUrl',
    uri: 'uri',
    objectBlobId: 'objectBlobId',
    fileName: 'fileName',
    mimeType: 'mimeType',
    sizeBytes: 'sizeBytes',
    checksum: {},
    width: 1,
    height: 1,
    durationSeconds: 1,
    altText: 'altText',
    title: 'title',
    poster: {},
    thumbnails: [],
    variants: [],
    access: {},
    ai: {},
    metadata: {},
  },
};
const idempotencyKey = 'Idempotency-Key';
const params = {
  idempotencyKey,
};
const result = await client.voice.providerWebhooks.create(providerCode, body, params);
```

## Authentication

```text
Authorization: Bearer <authToken>
Access-Token: <accessToken>
```


## Configuration (Non-Auth)

```typescript
import { SdkworkBackendClient } from '@sdkwork/voice-backend-sdk';

const client = new SdkworkBackendClient({
  baseUrl: 'http://localhost:8080',
  timeout: 30000, // Request timeout in ms
  headers: {      // Custom headers
    'X-Custom-Header': 'value',
  },
});
```

## API Modules

- `client.voice` - voice API

## Usage Examples

### voice

```typescript
// Provider Webhooks create.
const providerCode = 'providerCode';
const body = {
  mediaResource: {
    id: 'id',
    kind: 'image',
    source: 'drive',
    url: 'url',
    publicUrl: 'publicUrl',
    uri: 'uri',
    objectBlobId: 'objectBlobId',
    fileName: 'fileName',
    mimeType: 'mimeType',
    sizeBytes: 'sizeBytes',
    checksum: {},
    width: 1,
    height: 1,
    durationSeconds: 1,
    altText: 'altText',
    title: 'title',
    poster: {},
    thumbnails: [],
    variants: [],
    access: {},
    ai: {},
    metadata: {},
  },
};
const idempotencyKey = 'Idempotency-Key';
const params = {
  idempotencyKey,
};
const result = await client.voice.providerWebhooks.create(providerCode, body, params);
```

## Error Handling

```typescript
import { SdkworkBackendClient, NetworkError, TimeoutError, AuthenticationError } from '@sdkwork/voice-backend-sdk';

try {
  const providerCode = 'providerCode';
  const body = {
    mediaResource: {
      id: 'id',
      kind: 'image',
      source: 'drive',
      url: 'url',
      publicUrl: 'publicUrl',
      uri: 'uri',
      objectBlobId: 'objectBlobId',
      fileName: 'fileName',
      mimeType: 'mimeType',
      sizeBytes: 'sizeBytes',
      checksum: {},
      width: 1,
      height: 1,
      durationSeconds: 1,
      altText: 'altText',
      title: 'title',
      poster: {},
      thumbnails: [],
      variants: [],
      access: {},
      ai: {},
      metadata: {},
    },
  };
  const idempotencyKey = 'Idempotency-Key';
  const params = {
    idempotencyKey,
  };
  const result = await client.voice.providerWebhooks.create(providerCode, body, params);
} catch (error) {
  if (error instanceof AuthenticationError) {
    console.error('Authentication failed:', error.message);
  } else if (error instanceof TimeoutError) {
    console.error('Request timed out:', error.message);
  } else if (error instanceof NetworkError) {
    console.error('Network error:', error.message);
  } else {
    throw error;
  }
}
```

## Publishing

This SDK includes cross-platform publish scripts in `bin/`:
- `bin/publish-core.mjs`
- `bin/publish.sh`
- `bin/publish.ps1`

TypeScript check and publish commands materialize workspace dependency versions in a temporary tarball with pnpm. They reject local-only dependency protocols before npm publication and do not rewrite the source `package.json`.

### Check

```bash
./bin/publish.sh --action check
```

### Publish

```bash
./bin/publish.sh --action publish --channel release
```

```powershell
.\bin\publish.ps1 --action publish --channel test --dry-run
```

> Configure npm registry credentials before release publish.

## License

MIT

## Regeneration Contract

- HTTP/OpenAPI generator-owned files are tracked in `.sdkwork/sdkwork-generator-manifest.json`.
- HTTP/OpenAPI generation also writes `.sdkwork/sdkwork-generator-changes.json` so automation can inspect created, updated, deleted, unchanged, scaffolded, and backed-up files plus the classified impact areas, verification plan, and execution decision for the latest generation.
- HTTP/OpenAPI apply mode also writes `.sdkwork/sdkwork-generator-report.json` with the full execution report, including `schemaVersion`, `generator`, stable artifact paths, and the execution handoff commands that match CLI `--json` output.
- CLI JSON output also includes an execution handoff with concrete next commands, including reviewed apply commands for dry-run flows.
- Put HTTP/OpenAPI hand-written wrappers, adapters, and orchestration in `custom/`.
- Files scaffolded under `custom/` are created once and preserved across HTTP/OpenAPI regenerations.
- If an HTTP/OpenAPI generated-owned file was modified locally, its previous content is copied to `.sdkwork/manual-backups/` before overwrite or removal.
- RPC SDK source workspaces use convention-first evidence by default: RPC SDK family naming, language workspace naming, `rpc/*.manifest.json`, proto source references, generated client source, and native package manifests.
- Use `sdkgen inspect --protocol rpc` to verify RPC convention evidence. Request persisted generator evidence only with `--emit-control-plane` for release, CI, audit, or migration workflows; evidence paths are derived by generator convention.
