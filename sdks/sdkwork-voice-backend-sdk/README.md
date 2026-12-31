# SDKWork Voice Backend SDK

Generator-owned backend/admin SDK family for `sdkwork-voice-backend-api`.

Run `pnpm api:materialize` from the `sdkwork-voice` root to refresh the OpenAPI authority and derived sdkgen inputs, then run `.\sdks\sdkwork-voice-backend-sdk\bin\generate-sdk.ps1` to generate language transports through the canonical SDKWork generator.

## SDKWork Documentation Contract

Domain: communication
Capability: voice-backend-sdk
Package type: node-package
Status: standard

### Public API

Public exports are declared in `specs/component.spec.json` under `contracts.publicExports`.

### Required SDK Surface

- None declared in `specs/component.spec.json`.

### Configuration

Configuration keys and runtime entrypoints are declared in `specs/component.spec.json`.

### SaaS/Private/Local Behavior

This module follows the canonical standards linked from `specs/component.spec.json`, including deployment and runtime configuration rules where applicable.

### Security

Do not add secrets, live tokens, manual auth headers, or app-local credential handling to this module.

### Extension Points

Extension points are limited to declared public exports, runtime entrypoints, SDK clients, events, and config keys.

### Verification

- `powershell -NoProfile -Command "Get-Content specs/component.spec.json -Raw | ConvertFrom-Json | Out-Null"`

### Owner And Status

Owner and lifecycle status are tracked in `specs/component.spec.json`.

<!-- sdkwork:sdk-docs:start -->
<!-- sdkwork-docs:hash=e6139bf77cb5e465743c7b81485f6179b1db7db15ee014d578e08e5a01a0c4fc template=1 -->
## SDK Capability Reference (Generated)

> Generated from `sdk-manifest.json`, `specs/component.spec.json`, and the family OpenAPI contract by `sdkwork-specs/tools/sync-sdk-docs.mjs`. Do not edit this block by hand; run the sync command after regenerating the SDK.

### Contract

| Fact | Value |
| --- | --- |
| Title | SDKWork Voice Backend API SDK |
| SDK family | `sdkwork-voice-backend-sdk` |
| SDK owner | `sdkwork-voice` |
| API authority | `sdkwork-voice-backend-api` |
| Surface | `backend-api` |
| API prefix | `/backend/v3/api` |
| Protocol | `http-openapi` |
| Auth | anonymous, dual-token |
| Primary client | `see generated README` |
| License | `AGPL-3.0-or-later` |

### Resource Operations

| Resource | Action | HTTP | Auth | Call path | Summary |
| --- | --- | --- | --- | --- | --- |
| `voice.artifactDriveSync` | `list` | `GET /backend/v3/api/voice/artifact_drive_sync` | dual-token | `voice.artifactDriveSync.list` | Artifact Drive Sync list. |
| `voice.artifactDriveSync` | `retry` | `POST /backend/v3/api/voice/artifact_drive_sync/{syncId}/retry` | dual-token | `voice.artifactDriveSync.retry` | Artifact Drive Sync retry. |
| `voice.audioArtifacts` | `list` | `GET /backend/v3/api/voice/audio_artifacts` | dual-token | `voice.audioArtifacts.list` | Audio Artifacts list. |
| `voice.audioArtifacts` | `retrieve` | `GET /backend/v3/api/voice/audio_artifacts/{audioArtifactId}` | dual-token | `voice.audioArtifacts.retrieve` | Audio Artifacts retrieve. |
| `voice.audioArtifacts` | `delete` | `DELETE /backend/v3/api/voice/audio_artifacts/{audioArtifactId}` | dual-token | `voice.audioArtifacts.delete` | Audio Artifacts delete. |
| `voice.providerRoutes` | `list` | `GET /backend/v3/api/voice/provider_routes` | dual-token | `voice.providerRoutes.list` | Provider Routes list. |
| `voice.providerRoutes` | `create` | `POST /backend/v3/api/voice/provider_routes` | dual-token | `voice.providerRoutes.create` | Provider Routes create. |
| `voice.providerRoutes` | `retrieve` | `GET /backend/v3/api/voice/provider_routes/{providerRouteId}` | dual-token | `voice.providerRoutes.retrieve` | Provider Routes retrieve. |
| `voice.providerRoutes` | `update` | `PATCH /backend/v3/api/voice/provider_routes/{providerRouteId}` | dual-token | `voice.providerRoutes.update` | Provider Routes update. |
| `voice.providerRoutes` | `delete` | `DELETE /backend/v3/api/voice/provider_routes/{providerRouteId}` | dual-token | `voice.providerRoutes.delete` | Provider Routes delete. |
| `voice.providerWebhookEvents` | `list` | `GET /backend/v3/api/voice/provider_webhook_events` | dual-token | `voice.providerWebhookEvents.list` | Provider Webhook Events list. |
| `voice.providerWebhookEvents` | `replay` | `POST /backend/v3/api/voice/provider_webhook_events/{eventId}/replay` | dual-token | `voice.providerWebhookEvents.replay` | Provider Webhook Events replay. |
| `voice.providerWebhooks` | `create` | `POST /backend/v3/api/voice/provider_webhooks/{providerCode}` | anonymous | `voice.providerWebhooks.create` | Provider Webhooks create. |
| `voice.requestLogs` | `list` | `GET /backend/v3/api/voice/request_logs` | dual-token | `voice.requestLogs.list` | Request Logs list. |
| `voice.taskEvents` | `list` | `GET /backend/v3/api/voice/task_events` | dual-token | `voice.taskEvents.list` | Task Events list. |
| `voice.tasks` | `list` | `GET /backend/v3/api/voice/tasks` | dual-token | `voice.tasks.list` | Tasks list. |
| `voice.tasks` | `retrieve` | `GET /backend/v3/api/voice/tasks/{taskId}` | dual-token | `voice.tasks.retrieve` | Tasks retrieve. |
| `voice.tasks` | `cancel` | `POST /backend/v3/api/voice/tasks/{taskId}/cancel` | dual-token | `voice.tasks.cancel` | Tasks cancel. |
| `voice.tasks` | `reconcile` | `POST /backend/v3/api/voice/tasks/{taskId}/reconcile` | dual-token | `voice.tasks.reconcile` | Tasks reconcile. |
| `voice.tasks` | `retry` | `POST /backend/v3/api/voice/tasks/{taskId}/retry` | dual-token | `voice.tasks.retry` | Tasks retry. |
| `voice.webhookDeliveries` | `list` | `GET /backend/v3/api/voice/webhook_deliveries` | dual-token | `voice.webhookDeliveries.list` | Webhook Deliveries list. |

### Language Packages

| Language | Package | Install | Workspace | Status |
| --- | --- | --- | --- | --- |
| TypeScript | `@sdkwork/voice-backend-sdk` | `npm install @sdkwork/voice-backend-sdk` | `sdkwork-voice-backend-sdk-typescript` | materialized |
| Python | `sdkwork-voice-backend-sdk` | `pip install sdkwork-voice-backend-sdk` | `sdkwork-voice-backend-sdk-python` | declared |
| Go | `github.com/sdkwork/sdkwork-voice-backend-sdk` | `go get github.com/sdkwork/sdkwork-voice-backend-sdk` | `sdkwork-voice-backend-sdk-go` | declared |
| Java | `com.sdkwork:sdkwork-voice-backend-sdk` | `mvn dependency:get -Dartifact=com.sdkwork:sdkwork-voice-backend-sdk:LATEST` | `sdkwork-voice-backend-sdk-java` | declared |
| Kotlin | `com.sdkwork:sdkwork-voice-backend-sdk` | `implementation("com.sdkwork:sdkwork-voice-backend-sdk:LATEST")` | `sdkwork-voice-backend-sdk-kotlin` | declared |
| Rust | `sdkwork-voice-backend-sdk` | `cargo add sdkwork-voice-backend-sdk` | `sdkwork-voice-backend-sdk-rust` | declared |
| C# | `SDKWork.Voice.BackendSdk` | `dotnet add package SDKWork.Voice.BackendSdk` | `sdkwork-voice-backend-sdk-csharp` | declared |
| Swift | `sdkwork-voice-backend-sdk` | `# Add package dependency: sdkwork-voice-backend-sdk` | `sdkwork-voice-backend-sdk-swift` | declared |
| Dart | `sdkwork_voice_backend_sdk` | `dart pub add sdkwork_voice_backend_sdk` | `sdkwork-voice-backend-sdk-dart` | declared |
| Flutter | `sdkwork_voice_backend_sdk` | `flutter pub add sdkwork_voice_backend_sdk` | `sdkwork-voice-backend-sdk-flutter` | declared |
| PHP | `sdkwork/voice-backend-sdk` | `composer require sdkwork/voice-backend-sdk` | `sdkwork-voice-backend-sdk-php` | declared |
| Ruby | `sdkwork-voice-backend-sdk` | `gem install sdkwork-voice-backend-sdk` | `sdkwork-voice-backend-sdk-ruby` | declared |

### Dependency SDKs

No dependency SDKs declared (`sdkDependencies: []`).

### Agent And Machine Entrypoints

- [AGENTS.md](AGENTS.md) — agent integration guide
- [sdk-capabilities.json](sdk-capabilities.json) — machine-readable capability index
- [voice-backend-sdk-integration/SKILL.md](skills/voice-backend-sdk-integration/SKILL.md) — integration skill (declared in [skills/README.md](skills/README.md))
- Generated language READMEs: `sdkwork-voice-backend-sdk-typescript/generated/server-openapi/README.md`

### Regenerate And Verify

Run from the repository root:

```bash
node ../sdkwork-specs/tools/sync-sdk-docs.mjs --repo .
node ../sdkwork-specs/tools/check-sdk-docs-standard.mjs --repo .
```

### License

`AGPL-3.0-or-later` — see repository [LICENSE](../../LICENSE).
<!-- sdkwork:sdk-docs:end -->
