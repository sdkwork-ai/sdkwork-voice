//! HTTP-level coverage for the clone endpoint: the real handler, the real
//! runtime service adapter, the real SQL repository, and the SDKWork v3
//! response envelope (`data.item` on 201, `application/problem+json` on 400).
//!
//! The auth middleware is bypassed by calling the handler with a constructed
//! `WebRequestContext`: token parsing is framework-owned and unrelated to the
//! clone contract under test.

use std::sync::Arc;

use axum::body::to_bytes;
use axum::extract::State;
use axum::http::{header, StatusCode};
use axum::Json;
use serde_json::{json, Value};
use sdkwork_routes_voice_app_api::runtime_service::VoiceAppRuntimeService;
use sdkwork_routes_voice_app_api::service_port::VoiceAppApiState;
use sdkwork_routes_voice_app_api::handlers;
use sdkwork_voice_generation_repository_sqlx::{voice_initial_migration_sql, SqlVoiceStore};
use sdkwork_web_core::{
    ServerRequestId, WebApiSurface, WebAuthMode, WebRequestContext, WebRequestPrincipal,
    WebTransportFacts,
};
use sqlx::any::AnyPoolOptions;
use sqlx::AnyPool;

async fn create_voice_pool() -> AnyPool {
    sqlx::any::install_default_drivers();
    let pool = AnyPoolOptions::new()
        .max_connections(1)
        .connect("sqlite::memory:")
        .await
        .expect("sqlite in-memory voice pool should be created");
    sqlx::raw_sql(voice_initial_migration_sql())
        .execute(&pool)
        .await
        .expect("voice schema should install");
    sqlx::raw_sql(
        "ALTER TABLE voice_profile ADD COLUMN consent_json TEXT;
         ALTER TABLE voice_profile ADD COLUMN clone_task_id BIGINT;
         ALTER TABLE voice_profile ADD COLUMN last_error TEXT;",
    )
    .execute(&pool)
    .await
    .expect("clone columns should install");
    pool
}

fn request_context(trace_id: &str) -> WebRequestContext {
    let principal = WebRequestPrincipal::builder()
        .tenant_id("7")
        .organization_id(Some("8".to_owned()))
        .user_id("9")
        .app_id("app-voice")
        .permission_scope(vec![
            "voice.tasks.read".to_owned(),
            "voice.tasks.write".to_owned(),
        ])
        .build();
    WebRequestContext {
        idempotency_key: None,
        request_id: ServerRequestId(trace_id.to_owned()),
        api_surface: WebApiSurface::AppApi,
        auth_mode: WebAuthMode::DualToken,
        principal: Some(principal),
        transport: WebTransportFacts {
            path: "/app/v3/api/voice/voice_profiles".to_owned(),
            method: "POST".to_owned(),
            auth_token_present: true,
            access_token_present: true,
            api_key_present: false,
            ingress_token_present: false,
            oauth_bearer_present: false,
            agent_token_present: false,
        },
        locale: None,
        client_kind: None,
        operation: None,
        trace_id: Some(trace_id.to_owned()),
    }
}

fn clone_body() -> Value {
    json!({
        "name": "Cloned Voice",
        "kind": "cloned",
        "samples": [{
            "kind": "audio",
            "source": "data_url",
            "url": "data:audio/webm;base64,AA==",
            "mimeType": "audio/webm"
        }],
        "consent": {
            "accepted": true,
            "signerName": "Ada Lovelace",
            "statement": "I own this voice."
        }
    })
}

async fn body_json(response: axum::response::Response) -> Value {
    let bytes = to_bytes(response.into_body(), 1024 * 1024)
        .await
        .expect("response body");
    serde_json::from_slice(&bytes).expect("response body must be JSON")
}

#[tokio::test]
async fn create_clone_answers_201_with_the_item_envelope() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let state = VoiceAppApiState::new(Arc::new(VoiceAppRuntimeService::new(store)));

    let response = handlers::create_voice_profile(
        State(state.clone()),
        request_context("trace-create"),
        Json(clone_body()),
    )
    .await;

    assert_eq!(StatusCode::CREATED, response.status());
    assert!(
        response
            .headers()
            .get(header::CONTENT_TYPE)
            .and_then(|value| value.to_str().ok())
            .is_some_and(|value| value.starts_with("application/json")),
        "create must answer application/json"
    );
    let payload = body_json(response).await;
    assert_eq!(0, payload["code"]);
    assert_eq!("trace-create", payload["traceId"]);
    let item = &payload["data"]["item"];
    assert_eq!("training", item["status"]);
    assert_eq!("cloned", item["kind"]);
    assert_eq!("elevenlabs", item["providerCode"]);
    assert_eq!("Ada Lovelace", item["consent"]["signerName"]);
    assert!(item["cloneTaskId"].is_string(), "clone task id must be exposed");
}

#[tokio::test]
async fn create_clone_without_consent_answers_400_problem_detail() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let state = VoiceAppApiState::new(Arc::new(VoiceAppRuntimeService::new(store)));

    let mut body = clone_body();
    body.as_object_mut().unwrap().remove("consent");

    let response = handlers::create_voice_profile(
        State(state),
        request_context("trace-reject"),
        Json(body),
    )
    .await;

    assert_eq!(StatusCode::BAD_REQUEST, response.status());
    let content_type = response
        .headers()
        .get(header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default()
        .to_owned();
    assert!(
        content_type.starts_with("application/problem+json"),
        "unexpected content type: {content_type}"
    );
    let problem = body_json(response).await;
    assert_eq!(40001, problem["code"], "validation maps to 40001");
    assert_eq!("trace-reject", problem["traceId"]);
    assert!(
        problem["type"]
            .as_str()
            .is_some_and(|value| value.ends_with("/40001")),
        "problem type must identify the code: {:?}",
        problem["type"]
    );
}
