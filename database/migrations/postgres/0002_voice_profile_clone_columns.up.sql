-- sdkwork:migration
-- id: 0002_voice_profile_clone_columns
-- engine: postgres
-- module: sdkwork-voice
-- purpose: Add the voice cloning columns to voice_profile: the accepted
--   speaker consent (`consent_json`), the clone task that provisions the
--   provider voice (`clone_task_id`), and the last provisioning error
--   (`last_error`). The fresh-install baseline carries the same columns.
-- reversible: false
-- rollback: forward-fix (the columns are additive and nullable; dropping them
--   would discard stored consent evidence)
-- transactional: true
-- lock: light
-- lock_timeout: 2s
-- statement_timeout: 30s

BEGIN;

ALTER TABLE voice_profile ADD COLUMN IF NOT EXISTS consent_json TEXT;
ALTER TABLE voice_profile ADD COLUMN IF NOT EXISTS clone_task_id BIGINT;
ALTER TABLE voice_profile ADD COLUMN IF NOT EXISTS last_error TEXT;

COMMIT;
