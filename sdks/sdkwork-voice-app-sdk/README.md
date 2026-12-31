# SDKWork Voice App SDK

Generator-owned app/client SDK family for `sdkwork-voice-app-api`.

Run `pnpm api:materialize` from the `sdkwork-voice` root to refresh the OpenAPI authority and derived sdkgen inputs, then run `.\sdks\sdkwork-voice-app-sdk\bin\generate-sdk.ps1` to generate language transports through the canonical SDKWork generator.

## SDKWork Documentation Contract

Domain: communication
Capability: voice-app-sdk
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
<!-- sdkwork-docs:hash=2aeba003d61ea775459ebfb3f20b9285c74234478882b954ad0e486a3c049c23 template=1 -->
## SDK Capability Reference (Generated)

> Generated from `sdk-manifest.json`, `specs/component.spec.json`, and the family OpenAPI contract by `sdkwork-specs/tools/sync-sdk-docs.mjs`. Do not edit this block by hand; run the sync command after regenerating the SDK.

### Contract

| Fact | Value |
| --- | --- |
| Title | SDKWork Voice App API SDK |
| SDK family | `sdkwork-voice-app-sdk` |
| SDK owner | `sdkwork-voice` |
| API authority | `sdkwork-voice-app-api` |
| Surface | `app-api` |
| API prefix | `/app/v3/api` |
| Protocol | `http-openapi` |
| Auth | dual-token |
| Primary client | `see generated README` |
| License | `AGPL-3.0-or-later` |

### Resource Operations

| Resource | Action | HTTP | Auth | Call path | Summary |
| --- | --- | --- | --- | --- | --- |
| `voice.artifactDriveSync` | `list` | `GET /app/v3/api/voice/artifact_drive_sync` | dual-token | `voice.artifactDriveSync.list` | Artifact Drive Sync list. |
| `voice.audioAssets` | `list` | `GET /app/v3/api/voice/audio_assets` | dual-token | `voice.audioAssets.list` | Audio Assets list. |
| `voice.audioAssets` | `retrieve` | `GET /app/v3/api/voice/audio_assets/{audioAssetId}` | dual-token | `voice.audioAssets.retrieve` | Audio Assets retrieve. |
| `voice.music` | `create` | `POST /app/v3/api/voice/music` | dual-token | `voice.music.create` | Music create. |
| `voice.soundEffects` | `create` | `POST /app/v3/api/voice/sound_effects` | dual-token | `voice.soundEffects.create` | Sound Effects create. |
| `voice.speech` | `create` | `POST /app/v3/api/voice/speech` | dual-token | `voice.speech.create` | Speech create. |
| `voice.taskEvents` | `list` | `GET /app/v3/api/voice/task_events` | dual-token | `voice.taskEvents.list` | Task Events list. |
| `voice.tasks` | `list` | `GET /app/v3/api/voice/tasks` | dual-token | `voice.tasks.list` | Tasks list. |
| `voice.tasks` | `retrieve` | `GET /app/v3/api/voice/tasks/{taskId}` | dual-token | `voice.tasks.retrieve` | Tasks retrieve. |
| `voice.tasks` | `cancel` | `POST /app/v3/api/voice/tasks/{taskId}/cancel` | dual-token | `voice.tasks.cancel` | Tasks cancel. |
| `voice.transcriptions` | `create` | `POST /app/v3/api/voice/transcriptions` | dual-token | `voice.transcriptions.create` | Transcriptions create. |
| `voice.translations` | `create` | `POST /app/v3/api/voice/translations` | dual-token | `voice.translations.create` | Translations create. |
| `voice.voiceProfiles` | `list` | `GET /app/v3/api/voice/voice_profiles` | dual-token | `voice.voiceProfiles.list` | Voice Profiles list. |
| `voice.voiceProfiles` | `create` | `POST /app/v3/api/voice/voice_profiles` | dual-token | `voice.voiceProfiles.create` | Voice Profiles create. |
| `voice.voiceProfiles` | `retrieve` | `GET /app/v3/api/voice/voice_profiles/{profileId}` | dual-token | `voice.voiceProfiles.retrieve` | Voice Profiles retrieve. |
| `voice.voiceProfiles` | `update` | `PATCH /app/v3/api/voice/voice_profiles/{profileId}` | dual-token | `voice.voiceProfiles.update` | Voice Profiles update. |
| `voice.voiceProfiles` | `delete` | `DELETE /app/v3/api/voice/voice_profiles/{profileId}` | dual-token | `voice.voiceProfiles.delete` | Voice Profiles delete. |

### Language Packages

| Language | Package | Install | Workspace | Status |
| --- | --- | --- | --- | --- |
| TypeScript | `@sdkwork/voice-app-sdk` | `npm install @sdkwork/voice-app-sdk` | `sdkwork-voice-app-sdk-typescript` | materialized |
| Python | `sdkwork-voice-app-sdk` | `pip install sdkwork-voice-app-sdk` | `sdkwork-voice-app-sdk-python` | declared |
| Go | `github.com/sdkwork/sdkwork-voice-app-sdk` | `go get github.com/sdkwork/sdkwork-voice-app-sdk` | `sdkwork-voice-app-sdk-go` | declared |
| Java | `com.sdkwork:sdkwork-voice-app-sdk` | `mvn dependency:get -Dartifact=com.sdkwork:sdkwork-voice-app-sdk:LATEST` | `sdkwork-voice-app-sdk-java` | declared |
| Kotlin | `com.sdkwork:sdkwork-voice-app-sdk` | `implementation("com.sdkwork:sdkwork-voice-app-sdk:LATEST")` | `sdkwork-voice-app-sdk-kotlin` | declared |
| Rust | `sdkwork-voice-app-sdk` | `cargo add sdkwork-voice-app-sdk` | `sdkwork-voice-app-sdk-rust` | declared |
| C# | `SDKWork.Voice.AppSdk` | `dotnet add package SDKWork.Voice.AppSdk` | `sdkwork-voice-app-sdk-csharp` | declared |
| Swift | `sdkwork-voice-app-sdk` | `# Add package dependency: sdkwork-voice-app-sdk` | `sdkwork-voice-app-sdk-swift` | declared |
| Dart | `sdkwork_voice_app_sdk` | `dart pub add sdkwork_voice_app_sdk` | `sdkwork-voice-app-sdk-dart` | declared |
| Flutter | `sdkwork_voice_app_sdk` | `flutter pub add sdkwork_voice_app_sdk` | `sdkwork-voice-app-sdk-flutter` | declared |
| PHP | `sdkwork/voice-app-sdk` | `composer require sdkwork/voice-app-sdk` | `sdkwork-voice-app-sdk-php` | declared |
| Ruby | `sdkwork-voice-app-sdk` | `gem install sdkwork-voice-app-sdk` | `sdkwork-voice-app-sdk-ruby` | declared |

### Dependency SDKs

No dependency SDKs declared (`sdkDependencies: []`).

### Agent And Machine Entrypoints

- [AGENTS.md](AGENTS.md) — agent integration guide
- [sdk-capabilities.json](sdk-capabilities.json) — machine-readable capability index
- [voice-app-sdk-integration/SKILL.md](skills/voice-app-sdk-integration/SKILL.md) — integration skill (declared in [skills/README.md](skills/README.md))
- Generated language READMEs: `sdkwork-voice-app-sdk-typescript/generated/server-openapi/README.md`

### Regenerate And Verify

Run from the repository root:

```bash
node ../sdkwork-specs/tools/sync-sdk-docs.mjs --repo .
node ../sdkwork-specs/tools/check-sdk-docs-standard.mjs --repo .
```

### License

`AGPL-3.0-or-later` — see repository [LICENSE](../../LICENSE).
<!-- sdkwork:sdk-docs:end -->
