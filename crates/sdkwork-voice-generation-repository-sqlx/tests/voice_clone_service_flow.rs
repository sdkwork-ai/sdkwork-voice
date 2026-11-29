//! End-to-end service coverage for the voice-clone workflow, using the real
//! SQL repository over the sqlite test schema and the real operation dispatch:
//!
//! `voiceProfiles.create` -> queued `voice_clone` task -> `tasks.reconcile`
//! (worker result) -> profile promoted to `ready` with the provider voice id.
//!
//! Only the provider HTTP call is absent: the worker's reconcile payload is
//! injected exactly as the TypeScript worker would send it.

use std::collections::BTreeMap;

use serde_json::{json, Value};
use sdkwork_voice_contract::VoiceRuntimeContext;
use sdkwork_voice_generation_repository_sqlx::{voice_initial_migration_sql, SqlVoiceStore};
use sdkwork_voice_service::{
    handle_voice_app_operation, handle_voice_backend_operation, VoiceRuntimePorts,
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

fn context() -> VoiceRuntimeContext {
    VoiceRuntimeContext {
        tenant_id: "7".to_owned(),
        organization_id: Some("8".to_owned()),
        user_id: "9".to_owned(),
        permission_scopes: vec![
            "voice.tasks.read".to_owned(),
            "voice.tasks.write".to_owned(),
        ],
        trace_id: "trace-clone".to_owned(),
    }
}

fn clone_body() -> Value {
    json!({
        "name": "Cloned Voice",
        "description": "service flow coverage",
        "kind": "cloned",
        "samples": [{
            "kind": "audio",
            "source": "data_url",
            "url": "data:audio/webm;base64,AA==",
            "mimeType": "audio/webm",
            "durationSeconds": 9
        }],
        "consent": {
            "accepted": true,
            "signerName": "Ada Lovelace",
            "statement": "I own this voice."
        }
    })
}

fn path_params(key: &str, value: &str) -> BTreeMap<String, String> {
    let mut params = BTreeMap::new();
    params.insert(key.to_owned(), value.to_owned());
    params
}

async fn create_clone(
    store: &SqlVoiceStore,
    ports: &VoiceRuntimePorts<'_>,
) -> (String, String, Value) {
    let created = handle_voice_app_operation(
        &context(),
        "voiceProfiles.create",
        BTreeMap::new(),
        clone_body(),
        ports,
    )
    .await
    .expect("voiceProfiles.create should succeed");
    let item = created["item"].clone();
    assert_eq!("training", item["status"]);
    assert_eq!("cloned", item["kind"]);
    assert_eq!("elevenlabs", item["providerCode"]);
    assert_eq!("Ada Lovelace", item["consent"]["signerName"]);
    let profile_id = item["id"].as_str().expect("profile id").to_owned();
    let task_id = item["cloneTaskId"]
        .as_str()
        .expect("clone task id on the profile")
        .to_owned();
    let _ = store;
    (profile_id, task_id, item)
}

#[tokio::test]
async fn clone_profile_queues_a_voice_clone_task_and_promotes_on_reconcile() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let ports = VoiceRuntimePorts {
        repository: &store,
        drive_sync_processor: None,
    };
    let (profile_id, task_id, _) = create_clone(&store, &ports).await;

    // The worker lists queued tasks through the backend surface and needs the
    // normalized command in `requestJson`.
    let queued = handle_voice_backend_operation(
        &context(),
        "tasks.list",
        BTreeMap::new(),
        json!({ "status": "queued" }),
        &ports,
    )
    .await
    .expect("tasks.list should succeed");
    let items = queued["items"].as_array().expect("task items");
    assert_eq!(1, items.len(), "exactly one clone task should be queued");
    assert_eq!("voice_clone", items[0]["operationType"]);
    let request_json: Value = serde_json::from_str(
        items[0]["requestJson"]
            .as_str()
            .expect("backend tasks must expose requestJson"),
    )
    .expect("requestJson must be JSON");
    assert_eq!(profile_id, request_json["profileId"]);
    assert_eq!("Cloned Voice", request_json["name"]);
    assert_eq!("data:audio/webm;base64,AA==", request_json["samples"][0]["url"]);

    // The worker reports the provider voice id; the profile must be promoted.
    handle_voice_backend_operation(
        &context(),
        "tasks.reconcile",
        path_params("taskId", &task_id),
        json!({
            "providerResult": {
                "status": "succeeded",
                "providerResponse": { "voice_id": "provider-voice-1" }
            }
        }),
        &ports,
    )
    .await
    .expect("tasks.reconcile should succeed");

    let ready = handle_voice_app_operation(
        &context(),
        "voiceProfiles.retrieve",
        path_params("profileId", &profile_id),
        json!({}),
        &ports,
    )
    .await
    .expect("voiceProfiles.retrieve should succeed");
    assert_eq!("ready", ready["item"]["status"]);
    assert_eq!("provider-voice-1", ready["item"]["voiceId"]);
    assert_eq!("elevenlabs", ready["item"]["providerCode"]);
    assert!(ready["item"]["lastError"].is_null());
}

#[tokio::test]
async fn clone_reconcile_failure_marks_the_profile_failed_with_the_reason() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let ports = VoiceRuntimePorts {
        repository: &store,
        drive_sync_processor: None,
    };
    let (profile_id, task_id, _) = create_clone(&store, &ports).await;

    handle_voice_backend_operation(
        &context(),
        "tasks.reconcile",
        path_params("taskId", &task_id),
        json!({
            "providerResult": {
                "status": "failed",
                "errorMessage": "provider rejected the sample"
            }
        }),
        &ports,
    )
    .await
    .expect("reconcile should still persist the failure");

    let failed = handle_voice_app_operation(
        &context(),
        "voiceProfiles.retrieve",
        path_params("profileId", &profile_id),
        json!({}),
        &ports,
    )
    .await
    .expect("retrieve should succeed");
    assert_eq!("failed", failed["item"]["status"]);
    assert_eq!(
        "provider rejected the sample",
        failed["item"]["lastError"]
    );
    assert!(failed["item"]["voiceId"].is_null());
}

#[tokio::test]
async fn clone_without_consent_is_rejected_before_any_task_is_created() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let ports = VoiceRuntimePorts {
        repository: &store,
        drive_sync_processor: None,
    };
    let mut body = clone_body();
    body.as_object_mut().unwrap().remove("consent");

    let error = handle_voice_app_operation(
        &context(),
        "voiceProfiles.create",
        BTreeMap::new(),
        body,
        &ports,
    )
    .await
    .expect_err("consent must be mandatory for a clone");
    assert_eq!("validation", error.code());

    let queued = handle_voice_backend_operation(
        &context(),
        "tasks.list",
        BTreeMap::new(),
        json!({ "status": "queued" }),
        &ports,
    )
    .await
    .expect("tasks.list should succeed");
    assert_eq!(
        0,
        queued["items"].as_array().map(Vec::len).unwrap_or(0),
        "a rejected clone must not enqueue a provider task"
    );
}

#[tokio::test]
async fn samples_with_a_non_clone_kind_are_rejected_instead_of_silently_dropped() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let ports = VoiceRuntimePorts {
        repository: &store,
        drive_sync_processor: None,
    };
    let mut body = clone_body();
    body["kind"] = json!("preset");

    let error = handle_voice_app_operation(
        &context(),
        "voiceProfiles.create",
        BTreeMap::new(),
        body,
        &ports,
    )
    .await
    .expect_err("samples on a preset profile must not be ignored");
    assert_eq!("validation", error.code());
    assert!(
        error.message().contains("kind=cloned"),
        "unexpected message: {}",
        error.message()
    );
}

#[tokio::test]
async fn more_than_five_samples_are_rejected() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let ports = VoiceRuntimePorts {
        repository: &store,
        drive_sync_processor: None,
    };
    let mut body = clone_body();
    body["samples"] = json!(
        (0..6)
            .map(|index| json!({
                "kind": "audio",
                "source": "data_url",
                "url": format!("data:audio/webm;base64,AA=={index}"),
                "mimeType": "audio/webm"
            }))
            .collect::<Vec<Value>>()
    );

    let error = handle_voice_app_operation(
        &context(),
        "voiceProfiles.create",
        BTreeMap::new(),
        body,
        &ports,
    )
    .await
    .expect_err("the published sample bound is five");
    assert_eq!("validation", error.code());
}

#[tokio::test]
async fn the_cloned_voice_id_drives_speech_synthesis() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let ports = VoiceRuntimePorts {
        repository: &store,
        drive_sync_processor: None,
    };
    let (profile_id, task_id, _) = create_clone(&store, &ports).await;
    handle_voice_backend_operation(
        &context(),
        "tasks.reconcile",
        path_params("taskId", &task_id),
        json!({
            "providerResult": {
                "status": "succeeded",
                "providerResponse": { "voice_id": "provider-voice-1" }
            }
        }),
        &ports,
    )
    .await
    .expect("reconcile should provision the voice");

    let profile = handle_voice_app_operation(
        &context(),
        "voiceProfiles.retrieve",
        path_params("profileId", &profile_id),
        json!({}),
        &ports,
    )
    .await
    .expect("retrieve should succeed");
    let voice_id = profile["item"]["voiceId"]
        .as_str()
        .expect("ready profile must carry the provider voice id")
        .to_owned();

    // This is exactly what the PC speech view sends after selecting the cloned
    // voice: `voice` is the provider voice id returned by the clone task.
    handle_voice_app_operation(
        &context(),
        "speech.create",
        BTreeMap::new(),
        json!({
            "input": "hello from the cloned voice",
            "model": "eleven_multilingual_v2",
            "voice": voice_id
        }),
        &ports,
    )
    .await
    .expect("speech.create must accept the cloned voice id");

    let queued = handle_voice_backend_operation(
        &context(),
        "tasks.list",
        BTreeMap::new(),
        json!({ "status": "queued" }),
        &ports,
    )
    .await
    .expect("tasks.list should succeed");
    let items = queued["items"].as_array().expect("task items");
    let speech_task = items
        .iter()
        .find(|task| task["operationType"] == "speech")
        .expect("a speech task must be queued");
    let request_json: Value = serde_json::from_str(
        speech_task["requestJson"]
            .as_str()
            .expect("backend tasks expose requestJson"),
    )
    .expect("requestJson must be JSON");
    assert_eq!("provider-voice-1", request_json["voice"]);
    assert_eq!(
        "hello from the cloned voice", request_json["input"],
        "the synthesized text must be the caller's input"
    );
}

#[tokio::test]
async fn non_clone_profile_creation_stays_metadata_only() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let ports = VoiceRuntimePorts {
        repository: &store,
        drive_sync_processor: None,
    };
    let created = handle_voice_app_operation(
        &context(),
        "voiceProfiles.create",
        BTreeMap::new(),
        json!({ "name": "Imported Voice", "kind": "preset" }),
        &ports,
    )
    .await
    .expect("preset profile creation should succeed");
    assert_eq!("ready", created["item"]["status"]);
    assert!(created["item"]["cloneTaskId"].is_null());

    let queued = handle_voice_backend_operation(
        &context(),
        "tasks.list",
        BTreeMap::new(),
        json!({ "status": "queued" }),
        &ports,
    )
    .await
    .expect("tasks.list should succeed");
    assert_eq!(0, queued["items"].as_array().map(Vec::len).unwrap_or(0));
}
