//! Repository-level coverage for the voice-clone columns and the
//! `complete_voice_clone` transition.
//!
//! The sqlite in-memory pool is the same harness the storage-standard tests
//! use. The three clone columns are added on top of the legacy migration: the
//! authoritative DDL lives in `database/ddl/baseline/postgres`, but the
//! deprecated crate migration is what the test harness installs, so the test
//! mirrors the columns the baseline already declares.

use sdkwork_voice_generation_repository_sqlx::{voice_initial_migration_sql, SqlVoiceStore};
use sdkwork_voice_service::{
    NewVoiceProfile, VoiceProfileCloneOutcome, VoiceRepositoryPort,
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

fn new_clone_profile() -> NewVoiceProfile {
    NewVoiceProfile {
        id: 9001,
        profile_no: "vp-clone-1".to_owned(),
        tenant_id: 7,
        organization_id: 8,
        user_id: 9,
        name: "Cloned Voice".to_owned(),
        description: Some("clone coverage".to_owned()),
        kind: "cloned".to_owned(),
        status: "training".to_owned(),
        voice_id: None,
        provider_code: Some("elevenlabs".to_owned()),
        sample_media_json: r#"{"kind":"audio","source":"data_url","url":"data:audio/webm;base64,AA=="}"#
            .to_owned(),
        duration_seconds: Some(12),
        consent_json: Some(
            r#"{"accepted":true,"signerName":"A","statement":"S"}"#.to_owned(),
        ),
        clone_task_id: Some(7001),
    }
}

#[tokio::test]
async fn clone_profile_round_trips_consent_task_and_provider_voice() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    let inserted = store
        .insert_voice_profile(new_clone_profile())
        .await
        .expect("clone profile should insert");

    assert_eq!("training", inserted.status);
    assert_eq!(Some(7001), inserted.clone_task_id);
    assert_eq!(Some(12), inserted.duration_seconds);
    assert_eq!(Some("elevenlabs"), inserted.provider_code.as_deref());
    assert!(
        inserted
            .consent_json
            .as_deref()
            .is_some_and(|value| value.contains("\"accepted\":true")),
        "consent evidence must round-trip: {:?}",
        inserted.consent_json
    );
    assert_eq!(None, inserted.last_error);

    let ready = store
        .complete_voice_clone(VoiceProfileCloneOutcome {
            id: 9001,
            tenant_id: 7,
            voice_id: Some("provider-voice-1".to_owned()),
            provider_code: Some("elevenlabs".to_owned()),
            status: "ready".to_owned(),
            last_error: None,
        })
        .await
        .expect("successful clone should complete the profile");
    assert_eq!("ready", ready.status);
    assert_eq!(Some("provider-voice-1"), ready.voice_id.as_deref());
    assert_eq!(None, ready.last_error);
    assert_eq!(Some(7001), ready.clone_task_id);

    // A later failure must not erase the provider voice that already exists.
    let failed = store
        .complete_voice_clone(VoiceProfileCloneOutcome {
            id: 9001,
            tenant_id: 7,
            voice_id: None,
            provider_code: None,
            status: "failed".to_owned(),
            last_error: Some("provider rejected the sample".to_owned()),
        })
        .await
        .expect("failed clone should still update the profile");
    assert_eq!("failed", failed.status);
    assert_eq!(Some("provider-voice-1"), failed.voice_id.as_deref());
    assert_eq!(
        Some("provider rejected the sample"),
        failed.last_error.as_deref()
    );
}

#[tokio::test]
async fn clone_completion_is_tenant_scoped() {
    let store = SqlVoiceStore::new(create_voice_pool().await);
    store
        .insert_voice_profile(new_clone_profile())
        .await
        .expect("clone profile should insert");

    let error = store
        .complete_voice_clone(VoiceProfileCloneOutcome {
            id: 9001,
            tenant_id: 999,
            voice_id: Some("hijacked".to_owned()),
            provider_code: Some("elevenlabs".to_owned()),
            status: "ready".to_owned(),
            last_error: None,
        })
        .await
        .expect_err("another tenant must not provision the profile");
    assert_eq!(
        "not-found",
        error.code(),
        "another tenant must not provision the profile: {error:?}"
    );
}
