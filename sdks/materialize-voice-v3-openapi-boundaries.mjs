import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  sdkWorkEnvelopeComponentSchemas,
  successResponseSchemaRef,
} from "../../sdkwork-specs/tools/lib/openapi-envelope-schemas.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const voiceRoot = resolve(__dirname, "..");

export const routeSources = [
  {
    owner: "sdkwork-voice",
    domain: "voice",
    packageName: "sdkwork-routes-voice-app-api",
    surface: "app-api",
    apiAuthority: "sdkwork-voice-app-api",
    sdkFamily: "sdkwork-voice-app-sdk",
    prefix: "/app/v3/api",
    routeCrate: "sdkwork-routes-voice-app-api",
    path: resolve(voiceRoot, "crates/sdkwork-routes-voice-app-api/src/manifest.rs"),
    constructors: ["VoiceHttpRoute::new"],
  },
  {
    owner: "sdkwork-voice",
    domain: "voice",
    packageName: "sdkwork-routes-voice-backend-api",
    surface: "backend-api",
    apiAuthority: "sdkwork-voice-backend-api",
    sdkFamily: "sdkwork-voice-backend-sdk",
    prefix: "/backend/v3/api",
    routeCrate: "sdkwork-routes-voice-backend-api",
    path: resolve(voiceRoot, "crates/sdkwork-routes-voice-backend-api/src/manifest.rs"),
    constructors: ["VoiceHttpRoute::new"],
  },
];

export const surfaces = {
  app: {
    routeSurface: "app-api",
    sdkType: "app",
    sdkOwner: "sdkwork-voice",
    familyName: "sdkwork-voice-app-sdk",
    authorityName: "sdkwork-voice-app-api",
    title: "SDKWork Voice App API",
    description: "App/client contract for SDKWork Voice speech, transcription, translation, sound-effect generation, music generation, task state, and audio asset browsing.",
    prefix: "/app/v3/api",
    audience: "App, desktop, mobile, H5, and user-facing voice clients",
    authMode: "dual-token",
  },
  backend: {
    routeSurface: "backend-api",
    sdkType: "backend",
    sdkOwner: "sdkwork-voice",
    familyName: "sdkwork-voice-backend-sdk",
    authorityName: "sdkwork-voice-backend-api",
    title: "SDKWork Voice Backend API",
    description: "Backend/admin contract for SDKWork Voice provider routes, generation tasks, webhook reconciliation, request logs, and audio artifacts.",
    prefix: "/backend/v3/api",
    audience: "Backend consoles, operators, control-plane integrations, and admin automation",
    authMode: "dual-token",
  },
};

const methodNames = {
  Get: "get",
  Post: "post",
  Patch: "patch",
  Put: "put",
  Delete: "delete",
};

export async function main() {
  const routes = await collectRoutes();
  const appRoutes = selectRoutes(routes, surfaces.app.prefix);
  const backendRoutes = selectRoutes(routes, surfaces.backend.prefix);

  if (appRoutes.length === 0) {
    throw new Error("No voice app-api routes were materialized from Rust route catalogs.");
  }
  if (backendRoutes.length === 0) {
    throw new Error("No voice backend-api routes were materialized from Rust route catalogs.");
  }

  await writeSurfaceOpenApi(surfaces.app, appRoutes);
  await writeSurfaceOpenApi(surfaces.backend, backendRoutes);
  await writeRouteManifest(surfaces.app, appRoutes);
  await writeRouteManifest(surfaces.backend, backendRoutes);

  console.log(`Materialized ${appRoutes.length} voice app-api operations.`);
  console.log(`Materialized ${backendRoutes.length} voice backend-api operations.`);
}

export async function collectRoutes() {
  const routes = [];
  for (const source of routeSources) {
    const content = await readFile(source.path, "utf8");
    const constructors = source.constructors.map((constructor) => escapeRegExp(constructor)).join("|");
    const routePattern = new RegExp(
      `(?:${constructors})\\s*\\(\\s*HttpMethod::(Get|Post|Patch|Put|Delete)\\s*,\\s*"([^"]+)"\\s*,\\s*"([^"]+)"\\s*,\\s*"([^"]+)"\\s*,?\\s*\\)`,
      "g",
    );

    for (const match of content.matchAll(routePattern)) {
      routes.push({
        domain: source.domain,
        owner: source.owner,
        sourceRouteCrate: source.routeCrate,
        surface: source.surface,
        apiAuthority: source.apiAuthority,
        sdkFamily: source.sdkFamily,
        sourcePrefix: source.prefix,
        method: methodNames[match[1]],
        path: match[2],
        tag: toLowerCamel(match[3]),
        operationId: match[4],
        sourcePath: source.path,
      });
    }
  }

  const byKey = new Map();
  for (const route of routes) {
    const key = `${route.method.toUpperCase()} ${route.path}`;
    if (!byKey.has(key)) {
      byKey.set(key, route);
      continue;
    }
    const previous = byKey.get(key);
    if (previous.operationId !== route.operationId || previous.tag !== route.tag) {
      throw new Error(
        `Conflicting route metadata for ${key}: ${previous.operationId}/${previous.tag} vs ${route.operationId}/${route.tag}`,
      );
    }
  }

  return Array.from(byKey.values()).sort(compareRoutes);
}

export function selectRoutes(routes, prefix) {
  return routes.filter((route) => route.path.startsWith(`${prefix}/`) || route.path === prefix);
}

export async function writeSurfaceOpenApi(surface, routes) {
  const authority = buildOpenApi(surface, routes);
  const familyRoot = resolve(voiceRoot, "sdks", surface.familyName);
  const openapiRoot = resolve(familyRoot, "openapi");
  await mkdir(openapiRoot, { recursive: true });

  const authorityPath = resolve(openapiRoot, `${surface.authorityName}.openapi.yaml`);
  const sdkgenPath = resolve(openapiRoot, `${surface.authorityName}.sdkgen.yaml`);
  const flutterSdkgenPath = resolve(openapiRoot, `${surface.authorityName}.flutter.sdkgen.yaml`);
  const content = `${JSON.stringify(authority, null, 2)}\n`;

  await writeFile(authorityPath, content, "utf8");
  await writeFile(sdkgenPath, content, "utf8");
  await writeFile(flutterSdkgenPath, content, "utf8");
}

export async function writeRouteManifest(surface, routes) {
  const packageName = routePackageForSurface(surface);
  const manifestRoot = resolve(voiceRoot, "sdks", "_route-manifests", surface.routeSurface);
  await mkdir(manifestRoot, { recursive: true });
  const manifestPath = resolve(manifestRoot, `${packageName}.route-manifest.json`);
  const manifest = {
    schemaVersion: 1,
    kind: "sdkwork.route.manifest",
    packageName,
    surface: surface.routeSurface,
    owner: surface.sdkOwner,
    domain: "voice",
    capability: "voice",
    apiAuthority: surface.authorityName,
    sdkFamily: surface.familyName,
    prefix: surface.prefix,
    source: {
      crateRoot: `crates/${packageName}`,
      crateImport: packageName.replaceAll("-", "_"),
    },
    routes: routes.map((route) => ({
      method: route.method.toUpperCase(),
      path: route.path,
      operationId: route.operationId,
      tags: [route.tag],
      ...routeAuthManifest(surface, route),
      ownership: {
        owner: surface.sdkOwner,
        apiAuthority: surface.authorityName,
        sdkFamily: surface.familyName,
        sourceRouteCrate: route.sourceRouteCrate,
      },
    })),
  };

  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
}

export function buildOpenApi(surface, routes) {
  const paths = {};
  for (const route of routes) {
    const pathItem = paths[route.path] ?? {};
    pathItem[route.method] = buildOperation(surface, route);
    paths[route.path] = pathItem;
  }

  const tags = Array.from(new Set(routes.map((route) => route.tag)))
    .sort()
    .map((name) => ({
      name,
      description: `${toTitle(name)} API resources.`,
      "x-sdk-nested-resource-surface": true,
    }));

  return {
    openapi: "3.1.2",
    info: {
      title: surface.title,
      version: "1.0.0",
      description: surface.description,
      "x-sdkwork-api-authority": surface.authorityName,
      "x-sdkwork-sdk-family": surface.familyName,
      "x-sdkwork-audience": surface.audience,
    },
    servers: [
      {
        url: "http://localhost:18096",
        description: "Local sdkwork-voice runtime",
      },
    ],
    tags,
    security: [{ AuthToken: [], AccessToken: [] }],
    paths,
    components: {
      securitySchemes: {
        AuthToken: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "SDKWork auth token carried as Authorization: Bearer <auth_token>.",
        },
        AccessToken: {
          type: "apiKey",
          in: "header",
          name: "Access-Token",
          description: "SDKWork access isolation token.",
        },
      },
      schemas: buildSchemas(),
    },
    "x-sdkwork-materialized-from": routeSources
      .filter((source) => source.sdkFamily === surface.familyName)
      .map((source) => ({
        owner: source.owner,
        packageName: source.packageName,
        surface: source.surface,
        apiAuthority: source.apiAuthority,
        sdkFamily: source.sdkFamily,
        path: relativeForOpenApi(source.path),
        sourceRouteCrate: source.routeCrate,
      })),
    "x-sdkwork-request-context": {
      contextObject: "AppRequestContext",
      serverRequestId: "server-owned",
      clientRequestIdHeader: "forbidden",
      tenantSource: "AuthToken + AccessToken",
      organizationSource: "AuthToken + AccessToken",
      userSource: "AuthToken + AccessToken",
    },
  };
}

const PROVIDER_WEBHOOK_OPERATION_ID = "providerWebhooks.create";
const PROVIDER_WEBHOOK_SIGNATURE_HEADERS = ["X-Voice-Webhook-Signature"];

function operationAuthMetadata(surface, route) {
  if (route.operationId === PROVIDER_WEBHOOK_OPERATION_ID) {
    // API_SPEC §10.1 / WEB_FRAMEWORK_SPEC: a public operation that is generated
    // into an SDK MUST materialize `security: []` plus
    // `x-sdkwork-auth-mode: anonymous`. The Rust route keeps `RouteAuth::Public`
    // (mirrored as `auth.mode: public` in the route manifest); `anonymous` is
    // the wire marker that makes generated clients skip credential injection.
    return {
      authMode: "anonymous",
      providerWebhookSignature: true,
      security: [],
      rateLimitTier: "openApiDefault",
      idempotent: true,
    };
  }

  return {
    authMode: surface.authMode,
    providerWebhookSignature: false,
    security: [{ AuthToken: [], AccessToken: [] }],
    rateLimitTier: null,
    idempotent: false,
  };
}

function routeAuthManifest(surface, route) {
  const operationAuth = operationAuthMetadata(surface, route);
  if (route.operationId === PROVIDER_WEBHOOK_OPERATION_ID) {
    return {
      rateLimitTier: operationAuth.rateLimitTier,
      idempotent: operationAuth.idempotent,
      auth: {
        mode: "public",
        required: true,
        permission: "voice.provider_webhooks.receive",
        tenantScope: "tenant",
        dataScope: "organization",
        providerWebhookSignature: true,
      },
    };
  }

  return {
    auth: {
      mode: surface.authMode,
      required: true,
    },
  };
}

function buildOperation(surface, route) {
  const operationAuth = operationAuthMetadata(surface, route);
  const successStatus = successStatusForRoute(route);
  const operation = {
    tags: [route.tag],
    summary: `${toTitle(route.operationId)}.`,
    operationId: route.operationId,
    parameters: extractPathParameters(route.path),
    responses: {
      [successStatus]:
        successStatus === 204
          ? { description: "Success" }
          : jsonResponse("Success", voiceSuccessResponseSchemaRef(route)),
      400: problemResponse("Bad request"),
      401: problemResponse("Unauthorized"),
      403: problemResponse("Forbidden"),
      404: problemResponse("Not found"),
      409: problemResponse("Conflict"),
      500: problemResponse("Internal server error"),
    },
    security: operationAuth.security,
    "x-sdkwork-owner": surface.sdkOwner,
    "x-sdkwork-api-authority": surface.authorityName,
    "x-sdkwork-domain": route.domain,
    "x-sdkwork-resource": route.operationId.split(".").slice(0, -1).join("."),
    "x-sdkwork-request-context": "AppRequestContext",
    "x-sdkwork-server-request-id": true,
    "x-sdkwork-source": relativeForOpenApi(route.sourcePath),
    "x-sdkwork-source-route-crate": route.sourceRouteCrate,
    "x-sdkwork-auth-mode": operationAuth.authMode,
  };

  if (operationAuth.providerWebhookSignature) {
    operation["x-sdkwork-provider-webhook-signature"] = true;
    operation["x-sdkwork-provider-webhook-signature-headers"] =
      PROVIDER_WEBHOOK_SIGNATURE_HEADERS;
    operation["x-sdkwork-request-context"] = "ProviderWebhookRequestContext";
    operation["x-sdkwork-forbid-credential-headers"] = true;
  }

  if (operationAuth.rateLimitTier) {
    operation["x-sdkwork-rate-limit-tier"] = operationAuth.rateLimitTier;
  }

  if (operationAuth.idempotent) {
    operation["x-sdkwork-idempotent"] = true;
    // API pattern rule: an operation marked idempotent must publish a required
    // `Idempotency-Key` header parameter, otherwise retries cannot be
    // deduplicated and `check-api-operation-patterns` rejects the operation.
    operation.parameters.push({
      name: "Idempotency-Key",
      in: "header",
      required: true,
      schema: { type: "string", minLength: 1, maxLength: 128 },
      description:
        "Client-generated idempotency key; a retry with the same key is deduplicated by the server.",
    });
  }

  if (usesJsonBody(route.method)) {
    operation.requestBody = {
      required: route.method !== "patch",
      content: {
        "application/json": {
          schema: { $ref: requestSchemaRefForOperation(route.operationId) },
        },
      },
    };
  }

  if (isListOperation(route)) {
    operation.parameters.push(
      queryParameter("page", { type: "integer", minimum: 1, default: 1 }),
      queryParameter("page_size", { type: "integer", minimum: 1, maximum: 200, default: 20 }),
      queryParameter("cursor", { type: "string" }),
      queryParameter("sort", { type: "string" }),
      queryParameter("q", { type: "string" }),
    );
    appendVoiceListFilters(route, operation);
  }

  return operation;
}

function appendVoiceListFilters(route, operation) {
  switch (route.operationId) {
    case "tasks.list":
      operation.parameters.push(
        queryParameter("status", { type: "string" }),
        queryParameter("operation_type", { type: "string" }),
        queryParameter("provider_code", { type: "string" }),
      );
      break;
    case "taskEvents.list":
      operation.parameters.push(queryParameter("task_id", { type: "string" }));
      break;
    case "artifactDriveSync.list":
      operation.parameters.push(
        queryParameter("sync_status", { type: "string" }),
        queryParameter("task_id", { type: "string" }),
      );
      break;
    case "providerWebhookEvents.list":
      operation.parameters.push(
        queryParameter("provider_code", { type: "string" }),
        queryParameter("processing_status", { type: "string" }),
      );
      break;
    case "audioAssets.list":
    case "audioArtifacts.list":
      operation.parameters.push(queryParameter("task_id", { type: "string" }));
      break;
    case "webhookDeliveries.list":
      operation.parameters.push(
        queryParameter("task_id", { type: "string" }),
        queryParameter("delivery_status", { type: "string" }),
      );
      break;
    case "requestLogs.list":
      operation.parameters.push(queryParameter("provider_code", { type: "string" }));
      break;
    default:
      break;
  }
}

function voiceSuccessResponseSchemaRef(route) {
  const action = String(route.operationId || "").split(".").pop() || "";
  if (route.method === "post" && ["cancel", "retry", "reconcile", "replay", "accept"].includes(action)) {
    return "#/components/schemas/SdkWorkCommandResponse";
  }
  return successResponseSchemaRef(route);
}

function buildSchemas() {
  return {
    ...structuredClone(sdkWorkEnvelopeComponentSchemas),
    VoiceOperationCommand: {
      type: "object",
      additionalProperties: true,
      description: "Operation-specific command payload for SDKWork Voice administrative operations and provider extension commands.",
      properties: {
        mediaResource: { $ref: "#/components/schemas/MediaResource" },
      },
    },
    VoiceVoiceProfileCreateCommand: {
      type: "object",
      additionalProperties: false,
      required: ["name"],
      properties: {
        name: { type: "string", minLength: 1, maxLength: 128 },
        description: { type: "string", maxLength: 512 },
        kind: { type: "string", enum: ["cloned", "uploaded", "preset"] },
        status: { type: "string", enum: ["training", "ready", "failed", "disabled"] },
        voiceId: { type: "string", maxLength: 128 },
        providerCode: { type: "string", maxLength: 64 },
        sampleMedia: { $ref: "#/components/schemas/MediaResource" },
        samples: {
          type: "array",
          minItems: 1,
          maxItems: 5,
          items: { $ref: "#/components/schemas/MediaResource" },
          description:
            "Reference audio samples for a cloned voice (3-30 seconds of clean speech each). Supplying this field starts a voice-clone task; the profile stays `training` until the provider returns its voice id.",
        },
        consent: { $ref: "#/components/schemas/VoiceCloneConsent" },
        durationSeconds: { type: "number", minimum: 0 },
      },
    },
    VoiceCloneConsent: {
      type: "object",
      additionalProperties: false,
      required: ["accepted", "signerName", "statement"],
      description:
        "Speaker consent captured before a voice is cloned. The signer attests that the reference audio is their own voice or that they are authorized to clone it.",
      properties: {
        accepted: {
          type: "boolean",
          description: "Must be true; a clone request without accepted consent is rejected.",
        },
        signerName: {
          type: "string",
          minLength: 1,
          maxLength: 128,
          description: "Legal name of the person granting consent.",
        },
        statement: {
          type: "string",
          minLength: 1,
          maxLength: 512,
          description: "Verbatim consent statement the signer accepted.",
        },
        evidence: {
          $ref: "#/components/schemas/MediaResource",
          description: "Optional signed consent document or recording stored with the profile.",
        },
        acceptedAt: {
          type: "string",
          format: "date-time",
          description: "When the signer accepted; defaults to the clone request time.",
        },
      },
    },
    VoiceVoiceProfileUpdateCommand: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", minLength: 1, maxLength: 128 },
        description: { type: "string", maxLength: 512 },
        voiceId: { type: "string", maxLength: 128 },
      },
    },
    VoiceOperationType: {
      type: "string",
      enum: [
        "speech",
        "transcription",
        "translation",
        "sound_effect",
        "music",
        "voice_clone",
        "realtime_session",
        "realtime_client_secret",
        "realtime_call",
        "realtime_transcription",
        "realtime_translation",
      ],
    },
    VoiceTaskStatus: {
      type: "string",
      enum: [
        "queued",
        "routing",
        "submitted",
        "running",
        "succeeded",
        "failed",
        "cancelled",
        "expired",
        "needs_review",
      ],
    },
    VoiceProviderOptions: {
      type: "object",
      additionalProperties: true,
      properties: {
        providerCode: { type: "string", maxLength: 64 },
        providerRouteId: { type: "string" },
        providerOptions: {
          type: "object",
          additionalProperties: true,
        },
      },
    },
    VoiceSpeechCreateCommand: {
      type: "object",
      additionalProperties: false,
      required: ["input", "model", "voice"],
      properties: {
        input: {
          oneOf: [
            { type: "string", minLength: 1 },
            { type: "array", minItems: 1, items: { type: "string" } },
          ],
        },
        model: { type: "string", maxLength: 128 },
        voice: { type: "string", maxLength: 128 },
        responseFormat: { type: "string", enum: ["aac", "flac", "mp3", "opus", "pcm", "wav"] },
        speed: { type: "number", minimum: 0.25, maximum: 4 },
        instructions: { type: "string" },
        idempotencyKey: { type: "string", maxLength: 128 },
        callbackUrl: { type: "string", format: "uri" },
        provider: { $ref: "#/components/schemas/VoiceProviderOptions" },
        metadata: { type: "object", additionalProperties: true },
      },
    },
    VoiceTranscriptionCreateCommand: {
      type: "object",
      additionalProperties: false,
      required: ["file", "model"],
      properties: {
        file: { $ref: "#/components/schemas/MediaResource" },
        model: { type: "string", maxLength: 128 },
        language: { type: "string", maxLength: 32 },
        prompt: { type: "string" },
        responseFormat: { type: "string", enum: ["json", "text", "srt", "verbose_json", "vtt"] },
        timestampGranularities: {
          type: "array",
          items: { type: "string", enum: ["word", "segment"] },
        },
        idempotencyKey: { type: "string", maxLength: 128 },
        callbackUrl: { type: "string", format: "uri" },
        provider: { $ref: "#/components/schemas/VoiceProviderOptions" },
        metadata: { type: "object", additionalProperties: true },
      },
    },
    VoiceTranslationCreateCommand: {
      type: "object",
      additionalProperties: false,
      required: ["file", "model"],
      properties: {
        file: { $ref: "#/components/schemas/MediaResource" },
        model: { type: "string", maxLength: 128 },
        sourceLanguage: { type: "string", maxLength: 32 },
        targetLanguage: { type: "string", maxLength: 32 },
        prompt: { type: "string" },
        responseFormat: { type: "string", enum: ["json", "text", "srt", "verbose_json", "vtt"] },
        idempotencyKey: { type: "string", maxLength: 128 },
        callbackUrl: { type: "string", format: "uri" },
        provider: { $ref: "#/components/schemas/VoiceProviderOptions" },
        metadata: { type: "object", additionalProperties: true },
      },
    },
    VoiceSoundEffectCreateCommand: {
      type: "object",
      additionalProperties: false,
      required: ["prompt", "model"],
      properties: {
        prompt: { type: "string", minLength: 1 },
        model: { type: "string", maxLength: 128 },
        durationSeconds: { type: "number", minimum: 0.1, maximum: 120 },
        loop: { type: "boolean" },
        promptInfluence: { type: "number", minimum: 0, maximum: 1 },
        responseFormat: { type: "string", enum: ["mp3", "wav"] },
        idempotencyKey: { type: "string", maxLength: 128 },
        callbackUrl: { type: "string", format: "uri" },
        provider: { $ref: "#/components/schemas/VoiceProviderOptions" },
        metadata: { type: "object", additionalProperties: true },
      },
    },
    VoiceMusicCreateCommand: {
      type: "object",
      additionalProperties: false,
      required: ["prompt", "model"],
      properties: {
        prompt: { type: "string", minLength: 1 },
        model: { type: "string", maxLength: 128 },
        title: { type: "string", maxLength: 256 },
        tags: { type: "string", maxLength: 512 },
        negativeTags: { type: "string", maxLength: 512 },
        durationSeconds: { type: "number", minimum: 1, maximum: 600 },
        instrumental: { type: "boolean" },
        idempotencyKey: { type: "string", maxLength: 128 },
        callbackUrl: { type: "string", format: "uri" },
        provider: { $ref: "#/components/schemas/VoiceProviderOptions" },
        metadata: { type: "object", additionalProperties: true },
      },
    },
    VoiceProviderWebhookEventCommand: {
      type: "object",
      additionalProperties: true,
      required: ["payload"],
      properties: {
        eventId: { type: "string", maxLength: 128 },
        providerTaskId: { type: "string", maxLength: 128 },
        signature: { type: "string" },
        payload: { type: "object", additionalProperties: true },
      },
    },
    VoiceTaskReconcileCommand: {
      type: "object",
      additionalProperties: false,
      properties: {
        providerResult: {
          type: "object",
          additionalProperties: true,
          description: "Normalized provider invocation output from the generation worker or webhook replay.",
          properties: {
            status: { $ref: "#/components/schemas/VoiceTaskStatus" },
            providerTaskId: { type: "string" },
            providerResponse: { type: "object", additionalProperties: true },
            generatedArtifacts: {
              type: "array",
              items: { type: "object", additionalProperties: true },
            },
            result: { type: "object", additionalProperties: true },
            errorCode: { type: "string" },
            errorMessage: { type: "string" },
          },
        },
      },
    },
    VoiceTask: {
      type: "object",
      additionalProperties: false,
      required: ["id", "operationType", "status", "createdAt", "updatedAt"],
      properties: {
        id: { type: "string" },
        operationType: { $ref: "#/components/schemas/VoiceOperationType" },
        status: { $ref: "#/components/schemas/VoiceTaskStatus" },
        progress: { type: "integer", minimum: 0, maximum: 100 },
        providerCode: { type: "string" },
        providerTaskId: { type: "string" },
        model: { type: "string" },
        artifacts: {
          type: "array",
          items: { $ref: "#/components/schemas/VoiceArtifact" },
        },
        errorCode: { type: "string" },
        errorMessage: { type: "string" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
        completedAt: { type: "string", format: "date-time" },
      },
    },
    VoiceTaskEvent: {
      type: "object",
      additionalProperties: false,
      required: ["id", "taskId", "eventType", "createdAt"],
      properties: {
        id: { type: "string" },
        taskId: { type: "string" },
        eventType: { type: "string" },
        fromStatus: { $ref: "#/components/schemas/VoiceTaskStatus" },
        toStatus: { $ref: "#/components/schemas/VoiceTaskStatus" },
        providerEventId: { type: "string" },
        providerTaskId: { type: "string" },
        createdAt: { type: "string", format: "date-time" },
      },
    },
    VoiceArtifact: {
      type: "object",
      additionalProperties: false,
      required: ["id", "taskId", "kind", "mediaResource"],
      properties: {
        id: { type: "string" },
        taskId: { type: "string" },
        kind: { type: "string", enum: ["audio", "transcript", "translation", "sfx", "music", "image", "video"] },
        artifactIndex: { type: "integer", minimum: 0 },
        providerCode: { type: "string" },
        providerAssetId: { type: "string" },
        durationSeconds: { type: "number", minimum: 0 },
        transcriptText: { type: "string" },
        translationText: { type: "string" },
        mediaResource: { $ref: "#/components/schemas/MediaResource" },
        driveSync: { $ref: "#/components/schemas/VoiceArtifactDriveSync" },
      },
    },
    VoiceArtifactDriveSyncStatus: {
      type: "string",
      enum: ["pending_upload", "uploading", "uploaded", "failed", "skipped", "deleted"],
    },
    VoiceArtifactDriveSync: {
      type: "object",
      additionalProperties: false,
      required: ["syncNo", "taskId", "artifactId", "artifactIndex", "actorType", "driveSpaceType", "status"],
      properties: {
        syncNo: { type: "string" },
        taskId: { type: "string" },
        artifactId: { type: "string" },
        artifactIndex: { type: "integer", minimum: 0 },
        actorType: { type: "string", enum: ["anonymous", "system", "user"] },
        userId: { type: "string" },
        anonymousId: { type: "string" },
        driveSpaceType: {
          type: "string",
          enum: ["ai_generated", "app_upload", "app", "personal", "team", "knowledge_base"],
        },
        driveSpaceId: { type: "string" },
        driveNodeId: { type: "string" },
        driveUploadItemId: { type: "string" },
        driveUploadSessionId: { type: "string" },
        driveResource: { type: "object", additionalProperties: true },
        sourceUri: { type: "string", format: "uri" },
        status: { $ref: "#/components/schemas/VoiceArtifactDriveSyncStatus" },
        errorCode: { type: "string" },
        errorMessage: { type: "string" },
      },
    },
    MediaResource: {
      type: "object",
      additionalProperties: false,
      required: ["kind", "source"],
      properties: {
        id: { type: "string" },
        kind: { $ref: "#/components/schemas/MediaKind" },
        source: { $ref: "#/components/schemas/MediaSource" },
        url: {
          type: ["string", "null"],
          format: "uri",
          description: "Delivery URL. May be temporary or signed.",
        },
        publicUrl: { type: ["string", "null"], format: "uri" },
        uri: { type: ["string", "null"] },
        objectBlobId: { type: ["string", "null"] },
        fileName: { type: ["string", "null"], maxLength: 512 },
        mimeType: { type: ["string", "null"], maxLength: 256 },
        sizeBytes: {
          type: ["string", "null"],
          pattern: "^[0-9]+$",
          description: "Int64-compatible byte size serialized as a string.",
          "x-sdkwork-int64-string": true,
        },
        checksum: { $ref: "#/components/schemas/MediaChecksum" },
        width: { type: ["integer", "null"], minimum: 0 },
        height: { type: ["integer", "null"], minimum: 0 },
        durationSeconds: { type: ["number", "null"], minimum: 0 },
        altText: { type: ["string", "null"], maxLength: 512 },
        title: { type: ["string", "null"], maxLength: 255 },
        poster: { $ref: "#/components/schemas/MediaResource" },
        thumbnails: {
          type: "array",
          items: { $ref: "#/components/schemas/MediaResource" },
        },
        variants: {
          type: "array",
          items: { $ref: "#/components/schemas/MediaResource" },
        },
        access: { $ref: "#/components/schemas/MediaAccess" },
        ai: { $ref: "#/components/schemas/MediaAiProvenance" },
        metadata: {
          type: "object",
          additionalProperties: true,
        },
      },
    },
    MediaKind: {
      type: "string",
      enum: ["image", "video", "audio", "voice", "document", "archive", "model", "other"],
    },
    MediaSource: {
      type: "string",
      enum: ["drive", "external_url", "data_url", "provider_asset", "generated"],
    },
    MediaAccess: {
      type: "object",
      additionalProperties: false,
      required: ["visibility"],
      properties: {
        visibility: {
          type: "string",
          enum: ["private", "tenant", "organization", "public", "signed"],
        },
        expiresAt: { type: "string", format: "date-time" },
      },
    },
    MediaChecksum: {
      type: "object",
      additionalProperties: false,
      required: ["algorithm", "value"],
      properties: {
        algorithm: { type: "string", enum: ["sha256", "md5", "etag"] },
        value: { type: "string" },
      },
    },
    MediaAiProvenance: {
      type: "object",
      additionalProperties: false,
      properties: {
        provenance: {
          type: "string",
          enum: ["uploaded", "generated", "edited", "imported", "recorded"],
        },
        provider: { type: "string" },
        model: { type: "string" },
        promptId: { type: "string" },
        generationTaskId: { type: "string" },
        sourceMediaIds: {
          type: "array",
          items: { type: "string" },
        },
        seed: { type: "string" },
        moderationStatus: {
          type: "string",
          enum: ["unknown", "pending", "approved", "rejected", "blocked"],
        },
        safetyLabels: {
          type: "array",
          items: { type: "string" },
        },
      },
    },
  };
}

function jsonResponse(description, schemaRef) {
  return {
    description,
    content: {
      "application/json": {
        schema: { $ref: schemaRef },
      },
    },
  };
}

function problemResponse(description) {
  return {
    description,
    content: {
      "application/problem+json": {
        schema: { $ref: "#/components/schemas/ProblemDetail" },
      },
    },
  };
}

function extractPathParameters(path) {
  const parameters = [];
  for (const match of path.matchAll(/\{([^}]+)\}/g)) {
    parameters.push({
      name: match[1],
      in: "path",
      required: true,
      schema: { type: "string" },
    });
  }
  return parameters;
}

function queryParameter(name, schema) {
  return {
    name,
    in: "query",
    required: false,
    schema,
  };
}

function usesJsonBody(method) {
  return method === "post" || method === "put" || method === "patch";
}

function requestSchemaRefForOperation(operationId) {
  switch (operationId) {
    case "speech.create":
      return "#/components/schemas/VoiceSpeechCreateCommand";
    case "transcriptions.create":
      return "#/components/schemas/VoiceTranscriptionCreateCommand";
    case "translations.create":
      return "#/components/schemas/VoiceTranslationCreateCommand";
    case "soundEffects.create":
      return "#/components/schemas/VoiceSoundEffectCreateCommand";
    case "music.create":
      return "#/components/schemas/VoiceMusicCreateCommand";
    case "providerWebhooks.accept":
      return "#/components/schemas/VoiceProviderWebhookEventCommand";
    case "tasks.reconcile":
      return "#/components/schemas/VoiceTaskReconcileCommand";
    case "voiceProfiles.create":
      return "#/components/schemas/VoiceVoiceProfileCreateCommand";
    case "voiceProfiles.update":
      return "#/components/schemas/VoiceVoiceProfileUpdateCommand";
    default:
      return "#/components/schemas/VoiceOperationCommand";
  }
}

function isListOperation(route) {
  return route.method === "get" && route.operationId.endsWith(".list");
}

/**
 * Success status for a route. The runtime resolves the same rule in
 * `sdkwork-routes-voice-http-auth/src/response.rs`: a create answers `201` and
 * a delete answers `204` with no body, everything else answers `200`. Keeping
 * the rule here (instead of defaulting every route to `200`) is what stops a
 * regeneration from rewriting the committed `201`/`204` declarations.
 */
function successStatusForRoute(route) {
  if (route.method === "delete") {
    return 204;
  }
  const action = String(route.operationId || "").split(".").pop() || "";
  if (route.method === "post" && action === "create") {
    return 201;
  }
  return 200;
}

function routePackageForSurface(surface) {
  return `sdkwork-routes-voice-${surface.routeSurface}`;
}

function compareRoutes(left, right) {
  return left.path.localeCompare(right.path) || left.method.localeCompare(right.method);
}

function toLowerCamel(value) {
  const parts = String(value || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return "api";
  }
  const [first, ...rest] = parts;
  return [
    first.charAt(0).toLowerCase() + first.slice(1),
    ...rest.map((part) => part.charAt(0).toUpperCase() + part.slice(1)),
  ].join("");
}

function toTitle(value) {
  return String(value || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^./, (char) => char.toUpperCase());
}

function relativeForOpenApi(path) {
  return path.replace(voiceRoot, "<sdkwork-voice>").replace(/\\/g, "/");
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

