# KORA | Private pilot readiness

18 December 2026 · Nador · Local source export

**Decision:** Keep the pilot private while the owner collects deployment evidence and reviews identity handling. This is a defensive control plan based on the implementation and test results already documented in this workspace. It does not establish public reachability, identify vulnerabilities or certify production. No domain was probed. No credentials, customer records or production logs were requested. The attachment contains templates with unfilled evidence fields.

## Confirmed local evidence

Severity describes the observation. A missing production record is an open question. No vulnerability severity has been assigned to a hypothetical failure.

| Severity | Evidence | Risk | Recommended fix | Verification | Confidence and missing evidence |
|---|---|---|---|---|---|
| Informational | README.md and app/chatgpt-auth.ts describe provider sign-in. app/api/route.js uses getChatGPTUser and KORA_ADMIN. | Confusing provider sign-in with player eligibility could lead to incorrect operational decisions. | Document separate identity, eligibility and staff approval decisions. | Obtain a dated approval record for each role. | High for design. Provider recovery and session policy unknown. |
| Informational | app/api/route.js uses private, no-store JSON responses, a JSON request check and short public error codes. | Hosting behavior can differ from application intent. | Retain these contracts and obtain sanitized deployment settings. | Record cache and error policy approval. | High for local code. Edge behavior unknown. |
| Informational | scripts/vite/kora-demo.mjs uses in-memory SQLite. The prior build check reported no demo markers in dist. | A local screenshot cannot establish hosted access policy. | Keep test fixtures separate from hosted identities. | Retain the release artifact manifest and CI result for each release. | High for the earlier local run only. |
| Informational | app/VideoCheck.jsx and app/Terms.jsx describe optional Google Meet review. app/LobbyPass.jsx describes a short-lived pass and manual comparison. | A live identity review involves personal information even without uploading a card. | Require documented reviewer training and privacy approval. | Use fictional identities to walk through the process. | High for workflow. No provider retention evidence or legal sign-off. |
| Informational | tests.mjs uses SQLite in memory. The earlier development run passed application tests, lint and build. | A passing local build cannot demonstrate recovery or operational readiness. | Keep separate deployment and recovery records. | Attach a dated, sanitized rehearsal report. | Local results only. See the local rehearsal below. Hosted recovery remains untested. |

## Proposed controls by request number

All rows below are recommendations. Confidence concerns applicability. No statement here asserts that a production control is absent.

| Severity | Evidence | Risk | Recommended fix | Verification | Confidence and missing evidence |
|---|---|---|---|---|---|
| Informational | 01, 04 · README.md distinguishes local and hosted execution. | Configuration drift | Owner approves a release manifest and intended audience. Keep development tooling local. | Compare approved and generated release manifests offline. | High. Hosted manifest and access policy needed. |
| Informational | 02, 14 · app/api/route.js reads a server environment setting. | Sensitive configuration copied into client assets or support material | Classify names only. Public labels and map search terms can be client data. Keep credentials, staff policy, signing material and database access server-side. | Record configuration owners and approved build inputs without values. | High. Provider secret inventory unknown. |
| Informational | 03, 07 · Provider identity, optional maps, QR camera and external Meet navigation | A blanket policy may interrupt sign-in, camera or maps. | Have platform staff review HTTPS, redirect ownership, cookie scope, session lifecycle and origin policy. Use the rollout below. | Save sanitized provider policy and normal-flow browser results. | High. No hosted response headers supplied. |
| Informational | 05, 06, 08 · app/api/logic.mjs and tests.mjs model distinct roles. | Staff and player permissions may be misunderstood. | Approve the role policy below. Assign recovery and session revocation to the identity provider owner. | Sign off role descriptions and existing synthetic workflow results. | High. Actual staff roster unknown. |
| Informational | 09, 10 · Match, team, chat and profile forms | Inconsistent data handling | Use shared field contracts, bound database values and text rendering. Keep user input separate from commands, templates and service destinations. | Review field specifications and normal round-trip fixtures. | High. No independent assurance assessment. |
| Informational | 11, 16 · Current product brief specifies no CIN uploads or platform payments. | New data flows could change obligations. | Keep card uploads out of scope. Require separate design approval before uploads or third-party event processing. | Product owner records applicability at release. | Conditional. No upload or webhook specification supplied. |
| Informational | 12 · db/schema.ts, app/Terms.jsx | Personal records can outlive their purpose. | Agree retention, deletion and processor terms before expanding the pilot. | Review a fictional account lifecycle and deletion register. | High. Retention schedule and counsel review pending evidence. |
| Informational | 13 · package.json and package-lock.json | Unowned updates or build drift | Assign a dependency owner, use npm ci and review lockfile changes in small releases. | Record build, lint and application test outcomes against a release identifier. | High. No package advisory assessment performed. |
| Informational | 15, 17 · App refresh, chat, QR and booking workflows | Expensive repeated work or confusing outcomes after interruption | Set usage budgets from normal activity, cap concurrency and make retry outcomes explicit. Preserve drafts and use short error messages. | Walk through synthetic offline, pending and completed states. | Medium. Traffic, cost and service objectives unknown. |
| Informational | 18, 19 · D1 storage and manual reviews | Recovery or response may be delayed without named owners. | Approve logging and recovery plans below. | Tabletop exercise and isolated restore report. | High. Logs, plan tier and recovery history not supplied. |

## Intended role policy for owner approval

| Role | Intended work | Decision owner |
|---|---|---|
| Visitor admitted to private pilot | Read general information and field directory, start sign-in | Site owner |
| Signed-in applicant | Manage own application and choose a review method | Identity lead |
| Verified adult | Join eligible matches, manage own team membership, opt into rankings | Product lead |
| Captain or lobby creator | Manage own roster or present own match pass | Product lead |
| Assigned attendant | Compare the presenter with the matching booking during the assigned check | Venue lead |
| Assigned reviewer | Review the assigned applicant only. Owner approval requires a separate verified adult. | Identity lead |
| Organizer | Coordinate bookings, moderation and attendance under written rules | Site owner |
| Local tester | Use fictional records in a disposable database | Engineering |

Keep minors outside the pilot pending safeguarding and legal review. Review assignments when a staff member leaves. A qualified security reviewer should independently validate the hosted role and identity boundaries.

## Data and browser policy

- Names and profiles — normalize names once, limit length, display abbreviated names to peers and reserve legal names for necessary checks. No identity documents in chat, support tickets or logs.
- Bookings — use Nador time for display, UTC instants in storage, consistent match duration, valid venue identifiers and explicit fee units. Preserve the distinction between a request, a confirmed pitch and attendance.
- Chat, team names and reviews — bound lengths and score ranges, retain moderation, render as text and keep contact details private.
- QR and video — use opaque temporary codes and fixed provider destinations. Keep camera frames local. Never retain screenshots or recordings. Make expiry and cancellation clear.
- Future file handling — require approved types, size limits, generated names, isolated private storage, scanning and authorized delivery before enabling uploads. Future event handling needs provider authentication, freshness checks, deduplication and atomic bookkeeping.
- Browser rollout — first document required script, font, image and frame sources. Trial CSP in report-only mode with redacted reporting. Check hydration, inline styles, animation and optional Google Maps embedding. Meet opens separately. Confirm legitimate parent frames before restricting embedding. Allow camera only where QR scanning needs it. Review nosniff against actual MIME types and minimize referrers. Confirm HTTPS coverage before HSTS or broader subdomain commitments. Have the provider review Secure, HttpOnly, SameSite, renewal, logout and recovery compatibility. See [OWASP browser header guidance](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html) and [authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

## Proposed operational events

Use UTC time, event type, outcome, random correlation ID and a pseudonymous actor reference only where necessary. Exclude names, emails, CIN details, authentication headers, tokens, codes, video links, chat text, request bodies and payment details. Restrict access to named responders. Start with 14 days for operational events and 30 days for staff decisions, subject to privacy review. Document holds and deletion. Thresholds are proposals for tuning against observed usage. See [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

| Event | Additional fields | Initial alert threshold | Owner and response |
|---|---|---|---|
| Provider login or recovery errors | Provider category | More than 10 failures in 10 minutes | Identity lead checks provider health |
| Role, reviewer or sensitive configuration change | Role, change reference | Every privileged change | Owner reconciles approval record |
| CIN decision, suspension or appeal | Decision category, case reference | Any decision without assigned reviewer | Safety lead pauses case for review |
| Venue confirmation and QR check | Booking reference, outcome category | Five failures per venue in 10 minutes | Venue lead checks staffing and workflow |
| Service errors and resource use | Operation class, duration band | Five server errors in five minutes or 80% of approved budget | Engineering checks release and capacity |
| Deletion and restore outcomes | Job reference, completion state | Any failed job | Data lead reconciles deletion and recovery records |

## Isolated recovery rehearsal

1. Record provider plan, region, encryption, backup window and access separation. Require separate recovery authorization. Confirm available capabilities against [Cloudflare D1 recovery documentation](https://developers.cloudflare.com/d1/reference/time-travel/). No current backup coverage is assumed.
2. Propose a 24-hour maximum data-loss window and four-hour recovery target for owner review. Neither target is measured.
3. Build a disposable environment from migrations and fictional fixtures. Record a baseline, make a sample change and record a fictional deletion.
4. Restore a sanitized snapshot into a separate disposable target. Reapply the deletion register before allowing reads. Compare expected counts, booking state, roles and moderation decisions. Discard expired appointments and passes.
5. Record elapsed time and recovered timestamp. Rehearse reverting to the last compatible application build. For incompatible schema changes, pause writes and rehearse a forward repair on a copy. Do not replay applied migrations.
6. Remove rehearsal material after approval. Repeat quarterly and after substantial schema changes.

## 20 · Prioritized owner plan

Order reflects impact on identity records, staff responsibility and reversibility. Exposure and exploitability are unassessed. Owners are proposed roles.

| Queue | Owner | Smallest change | Dependency | Rollback | Completion evidence | Remaining risk |
|---|---|---|---|---|---|---|
| Fix immediately | Site owner | Confirm private access and release scope | Hosting administrator | Retain prior private release | Signed manifest and audience record | Provider drift |
| Fix immediately | Privacy and safety leads | Approve video review, staff access and retention before real identity processing | Moroccan privacy counsel and qualified security reviewer | Suspend video intake, preserve approved in-person process | Dated review and training record | Human handling |
| Fix this sprint | Platform lead | Document identity lifecycle and trial browser policy | Provider settings and staging | Revert policy revision | Redacted normal-flow results | Browser differences |
| Fix this sprint | Engineering lead | Adopt field contracts, release checks and usage budgets | Baseline metrics | Restore prior compatible release | CI report and budget dashboard | Unmeasured peak demand |
| Fix this sprint | Operations lead | Enable minimum events and rehearse response | Approved retention and assigned responders | Disable new event categories | Redacted sample and tabletop record | Alert quality |
| Schedule | Data lead | Complete isolated restore and rollback rehearsal | Disposable environment | Discard rehearsal environment | Timed report and deletion reconciliation | Provider outage |
| Accept or monitor | Product owner | Keep uploads, payments, youth access and new integrations outside this release | Scope review | Withdraw proposed feature | Quarterly scope decision | Future requirements |

The tables above preserve the original plan. The implementation record below supersedes the original local status. No hosted control has been changed.

## Implementation record · 18 December 2026

Scope is the local source export. The [release record](release-record.json) identifies the tested artifact. The [operating procedure](../README.md#kora-release-procedure) covers owners, rollout and rollback.

| Workstream | Local evidence | Remaining external work |
|---|---|---|
| 01, 02, 04, 13, 14 | scripts/release-record.mjs records file hashes, lockfile hash and dependency versions and checks client file types and development markers. Ignore rules cover common database, key and log files. | Confirm release audience, actual server configuration, CI access, artifact provenance and vendor advisory process. A manifest is no substitute for approval. |
| 03, 07 | worker/index.ts adds no-referrer, nosniff, camera restricted to self, no microphone, payment or location, no-store for HTML, base and object restrictions, plus a production report-only CSP. app/api/controls.mjs checks supplied origin and fetch metadata. | Confirm hosted HTTPS, redirects, cookies, HSTS coverage and provider framing. Trial the report-only policy before enforcement. No violation collector was enabled. |
| 05, 06, 08, 12 | Stable administrator ID takes precedence over legacy email. Production video intake requires explicit opt-in. Profile responses omit unnecessary verification details. Deletion and suspension clear temporary passes and checker assignments. | Provider lifecycle, role sign-off, reviewer training, processor terms, operator details, retention approval and Moroccan privacy review remain owner tasks. |
| 09, 10, 15, 17 | Shared field limits, streamed 2048-byte request ceiling, known action names, fixed one-minute user budgets, retry headers and draft preservation on network errors. | Measure realistic load and tune limits. Provider quotas and upstream concurrency require deployment access. |
| 11, 16 | No new uploads, payment handling or webhooks. | Keep these features outside the pilot unless separately designed and reviewed. |
| 18 | Migration 0006 applied locally. D1 events use random references, timestamps, operation categories and outcomes. Staff decisions expire in 30 days and operational events in 14. Warnings use selected categories. | No provider alert delivery, per-venue dashboard or identity attribution was configured. Name responders and review log access, retention and escalation. |
| 19 | scripts/rehearse-recovery.mjs restored a fictional snapshot to a separate SQLite target, verified integrity and replayed deletion. It checked booking, attendance records, review state, reports and expired temporary data. The release run took 31 ms for the local restore and checks. | The sample timing is not a service objective. Validate D1 backup coverage, region, recovery permissions, deletion reconciliation, recovery time and rollback with the hosting owner. |
| 20 | npm run check:release passed application and retention tests, SQLite rehearsal, lint, build and manifest checks for 91 files. | No public launch, hosted release, professional assurance assessment or legal approval. |

Cleanup runs on eligible traffic at most once per five-minute window. Physical deletion can be delayed while idle. Provider logs, snapshots and rollback copies have separate lifecycles. Restrict access and arrange scheduled cleanup if a strict deletion deadline is required.
