# SIM Platform – Courses Database Design

Status: Revision 0.2 — AI lifecycle amendment for review

## Table Definitions
All IDs BIGINT UNSIGNED; primary IDs AUTO_INCREMENT. Timestamps DATETIME UTC, NOT NULL unless stated. All FKs ON UPDATE RESTRICT.

| Table | Columns | Constraints and indexes |
|---|---|---|
| courses | id, name VARCHAR(255), course_code VARCHAR(50), credit_hours TINYINT UNSIGNED, course_type ENUM('specialization','faculty','university'), created_at, updated_at | PK id; UNIQUE course_code; zero hours allowed |
| lectures | id, course_id, number SMALLINT UNSIGNED, topic VARCHAR(255), created_at, updated_at | UNIQUE(course_id, number); CHECK number > 0; course FK DELETE RESTRICT |
| sections | id, course_id, number SMALLINT UNSIGNED, topic VARCHAR(255), created_at, updated_at | UNIQUE(course_id, number); CHECK number > 0; course FK DELETE RESTRICT |
| educational_files | id, lecture_id NULL, section_id NULL, file_path VARCHAR(1024), file_size BIGINT UNSIGNED, version BIGINT UNSIGNED DEFAULT 1, created_at, updated_at | UNIQUE each parent FK; XOR parent; CHECK file_size > 0; parent DELETE CASCADE |
| ai_summaries | id, lecture_id NULL, section_id NULL, file_path VARCHAR(1024) NULL, lifecycle fields below, created_at, updated_at | UNIQUE each parent FK; XOR parent; parent DELETE CASCADE |
| content_views | id, lecture_id NULL, section_id NULL, user_id, created_at | XOR parent; content DELETE CASCADE; user DELETE RESTRICT; INDEX(lecture_id,user_id,created_at), INDEX(section_id,user_id,created_at), INDEX(user_id) |

All unspecified columns NOT NULL. course_type is required, with no default; existing rows, if any, require explicit classification before enforcing NOT NULL. The UI All filter is not a stored value. Every table has PK(id). Lecture and section parent IDs reference their corresponding tables; user_id references users.id.

## Relationships
Courses 1:M lectures and sections. Each lecture/section 1:0..1 educational file and AI summary, 1:M content views. Users 1:M content views.

## Content and Analytics
Store final PDF files and Gemini JSON summaries in File Storage; DB stores paths and metadata. Generate summary on upload and regenerate on replacement. Record successful display reports as immutable view events. Deduplicate student events within 30 minutes per student and content. Preserve approved Admin and Owner view accounting. Failed loads and direct downloads do not count. No updated_at on views. Total Views COUNT(*), Unique Viewers COUNT(DISTINCT user_id), Views Per User grouped by user_id, Last Viewed At MAX(created_at). Course-level unique viewers deduplicate across lectures and sections.

## Deletion
Course deletion/deactivation prohibited. Lecture/section hard deletion cascades metadata, summaries and views. Independent file deletion removes summary metadata and file metadata in one transaction; physical files cleaned after commit. Physical storage cleanup is performed by application after commit. Identity & Access calls Courses to remove user views within coordinated account-deletion transaction before deleting user. Term reset retains course definitions and removes term content and analytics.

## Integration
User Schedule owns enrollments. Courses accesses selections through service interfaces. Audit Log owns administrative records; Courses emits events. File Storage owns physical operations. Weekly schedule options and one-time changes are owned by Courses but documented separately in Schedule Builder design.

## Future Feature
The approved shared AI summary uses ai_summaries. No separate student-summaries table is authorized.

## Standards
MySQL InnoDB, utf8mb4_unicode_ci, snake_case, Laravel migrations, UTC timestamps, transactions, NOT NULL by default, no redundant indexes, ON UPDATE RESTRICT.


## AI lifecycle columns (ai_summaries)
| Column | Type / nullability |
|---|---|
| status | ENUM('pending','processing','ready','deferred','failed') NOT NULL DEFAULT 'pending' |
| source_file_id | BIGINT UNSIGNED NOT NULL (identity snapshot, no FK; parent and identity verified transactionally) |
| source_version | BIGINT UNSIGNED NOT NULL |
| generation_token | CHAR(36) NOT NULL (new UUID per processing claim; invalidate on withdrawal/recovery) |
| model_name | VARCHAR(128) NOT NULL |
| schema_version | VARCHAR(32) NOT NULL |
| prompt_version | VARCHAR(32) NOT NULL |
| attempt_count | TINYINT UNSIGNED NOT NULL DEFAULT 0 |
| next_attempt_at | DATETIME NULL |
| processing_started_at | DATETIME NULL |
| generated_at | DATETIME NULL |
| last_error_code | VARCHAR(64) NULL |
| last_manual_retry_at | DATETIME NULL |

CHECK version > 0 and source_version > 0; CHECK attempt_count <= 3; CHECK ready iff file_path and generated_at are non-NULL (clear both on invalidation); CHECK deferred implies next_attempt_at non-NULL; processing requires processing_started_at. INDEX(status,next_attempt_at), INDEX(status,processing_started_at). Keep existing XOR parent and unique parent keys. Source identity is not an additional FK; source ID/version, parent, term and generation token are checked under the same lock protocol for claims and publication. New upload starts version 1 with new auto-increment ID. No new table or relationship. Manual retry changes token, resets attempt_count, updates last_manual_retry_at atomically; compare Pacific local day under row lock. Reserve attempt before outbound send, never refund ambiguous failure. Quota reservations are atomic Redis state with fail-closed recovery. Persist pending row with PDF metadata; reconcile lost jobs. For preexisting summaries, do not fabricate provenance: migrate by withdrawing/recreating eligible summaries, or validate and explicitly backfill trusted metadata before enforcing constraints. No migrations executed.

## Implementation planning alignment — 2026-12-02

D03 removes course prerequisites entirely. D11 allows one active exception per original option/date and requires revocation before replacement. Temporary conflicts notify without changing selections or completeness. D13 records successful PDF display reported by the frontend and suppresses duplicate student/content events within 30 minutes. D15 publishes only after successful validation, conversion, compression and storage. AI pending or failure does not gate PDF delivery. Apply D05 and D22 to manual summary actions and verify D17/D18/D20 before activation.
