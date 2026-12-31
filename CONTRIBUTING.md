<!-- sdkwork-open-source-doc: v1 -->
# Contributing to sdkwork-voice

## Development Workflow

- Development happens on `main`. Do not use a detached HEAD or a side branch as a development venue.
- Follow the workspace standards entrypoint at `../sdkwork-specs/README.md` (or the repository standards path documented in `AGENTS.md`) and the agent workflow in `AGENTS.md`.
- Keep generated SDK output reproducible: fix the OpenAPI contract, generator, or generation wrapper and regenerate; never hand-edit `generated/`.
- Read `AGENTS.md`, `sdks/README.md`, and the relevant `sdks/<family>/AGENTS.md` before changing SDK contracts or consumers.

## SDK Families

This repository owns: `sdkwork-voice-app-sdk`, `sdkwork-voice-backend-sdk`.

## Before Opening A Pull Request

```bash
pnpm install
pnpm verify
node ../sdkwork-specs/tools/check-sdk-docs-standard.mjs --repo .
```

Use the repository `package.json` scripts and Rust crate checks that apply to the changed area when they differ from the commands above.

## Documentation Updates

After regenerating an SDK or editing `sdk-manifest.json`, refresh and validate SDK documentation:

```bash
node ../sdkwork-specs/tools/sync-sdk-docs.mjs --repo .
node ../sdkwork-specs/tools/check-sdk-docs-standard.mjs --repo .
```

## License

By contributing you agree that your contributions are licensed under `AGPL-3.0-or-later` as described in [LICENSE](LICENSE).
