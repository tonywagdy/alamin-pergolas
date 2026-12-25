# Isolated continuation from 43b261d

This branch has no remote. Never run the normal application against production for QA.
Use synthetic records in a fresh browser profile and a demo-only Firebase module with loopback endpoints for all services. Block external requests, including analytics. Discard the profile after testing. Never deploy test adapters.

## Legacy requests

- Firestore document ID wins. A nonempty matching ID suppresses cached copies in the display. Equal contact fields never establish identity.
- Keep unmatched local entries read-only, including repeated IDs and absent IDs. A row key is for rendering only. No bulk purge, automatic upload, fuzzy merge or backfill.
- Before any real migration, verify a restorable backup and inventory counts per device, including malformed records omitted from display. Do not log personal data. Preserve malformed input for review.
- Have an authorized reviewer compare independent request evidence. Leave ambiguous entries untouched. Any approved migration needs its own reversible mapping and dry run. Reconcile counts on two devices and verify rollback before retiring any cache.
- The existing explicit confirmed lead delete cleans matching IDs only. Deleting an activity requires confirmed cloud IDs, no queued matching task and at most 450 selected entries. Larger sets require a paginated workflow. This is a mutable activity feed, not an immutable audit trail.

## Checks and gates

Run npm test and tsc --noEmit. On this Windows sandbox Vite needs build --configLoader runner. The render test injects synthetic initial state in memory and stubs Firebase. It does not drive browser events. Firestore tests target loopback and demo-alamin-security only, with DEMO_FIRESTORE_PORT for a dedicated emulator.

Next gate: browser checks with isolated Auth, Firestore and Storage, including offline/reconnect, permission refusal, corrupt cache, two tabs and reload. Confirm older rows stay visible without mutation and unrelated rows survive deletion. Test Storage rules and Linux Node 22 CI separately. Recheck snapshot races and the 450-entry limit before broader changes. Do not switch lead ingestion or migrate media until these checks and a restore drill are complete.
