# Project conventions

- Consecutive-stay reminders, preview, and Departure Checklist share the read-only `functions/_shared/consecutive-stays` projection; organization/family boundaries and explicit host handoffs stop continuity, while unassigned hosts preserve family occupancy. Saved stay and billing dates are never merged.

- Incoming access-code requests are platform-scoped feedback rows saved by the notification function before alerts; the shared AccessCodeRequests view uses secure wrappers with explicit isolation bypass and existing supervisor RLS, so unaffiliated applicants cannot read requests and cabin data remains scoped. Stable submission IDs prevent retry duplicates; response statuses and private notes never imply an email was sent automatically.

- Welcome and sign-in use the shared StartNewCabinDialog to choose existing-code sign-up or the existing request form; sharing the chooser keeps both entry points consistent without changing creation permissions.

- Reservation billing adjustments live in the Financial Dashboard's Adjust Billing tab using organization-scoped query wrappers; the retired financial-admin-tools route redirects there to preserve old links.

- Family directory printing uses a body-level print-only report of already-loaded organization members, with two-column flow and family-level page-break protection; this excludes navigation and account diagnostics without changing access or queries.

- Stay printing uses a body-level print-only report projected from the already-scoped visible ledger and selected tab; this keeps navigation, editing controls, and duplicate current-stay forms off paper without changing accounting.

- Orphaned-payment warnings use `orphaned-payments` to exclude actual source/recipient split connections, with legacy notes as a fallback; intentionally isolated split records must not be reported as broken reservation links.

- Reservation date expansions are validated by `reservation-edit-limits` in the shared update hook, using freshly read organization-scoped settings and stays; this covers both Edit Booking and Combine Into One Stay without double-counting the original stay.
- Reservation edit policy tests use Bun's test runner because the project has no existing test runner.
- New reservations use `reservation-create-limits` with exact target-year settings and explicit saved turns, re-read in the shared creation hook before saving; this prevents stale forms and used-pick counts from bypassing the Done handoff. Booking previews use a year-scoped snapshot rather than selection hooks with side effects.
- Historical stay settlement uses `stay-settlement` over each person's full chronological ledger, independent of year filters, without rewriting closing balances; later charges must not reopen debt already settled.
- Incoming transfers use `transfer-balance` to consume existing debt before adding surplus to forward-credit pools; latest-stay actions use the final personal balance while historical closing balances remain unchanged, preventing duplicate credit use.
- Primary-to-secondary handoff uses exact target-year settings and fresh explicit completion records, activates reverse rotation idempotently, and refreshes phase state; this prevents stale usage or unstarted status rows from blocking the last primary family's secondary pick.
- Family role resolution prioritizes organization-scoped claimed profiles and saved account links before legacy email/name matching; shared resolution keeps direct login and read-only impersonation consistent without changing contact or login emails.
- SecondarySelectionManager receives the calendar's selection year and loads exact-year settings, usage, and status; independent date calculations must not split the banner from booking eligibility.
- Selection-year data hooks discard stale-year responses and phase detection retries failed reads rather than falling back to Round 1.
- Selection banners/status use `useSelectionUsageDisplay` for read-only scoped refreshes, never booking reconciliation; booking success and explicit Done emit a shared display-refresh event so independent counters refresh together without advancing turns.
- Status dates use the pure `selection-display-schedule` projection from saved active dates and extensions; waiting estimates are never persisted, preventing display changes from rewriting active seasons.
- Selection-turn notification completion uses the saved active round and current secondary family, never primary completion during secondary selection; skipped or failed sends must not be recorded as delivered.
- Post-rotation settings always edit the active selection season (getSelectionRotationYear), never the rotation anchor year; the last Round 2 finish schedules the opening immediately via `schedule-free-selection`.
- Free selection after both rounds uses `post-rotation-hold` (`freeSelectionState`) in the shared booking check, the calendar status, and the daily checker (copy in `functions/_shared`); hold settings save only their own columns so active-season setup is never re-saved, and announcement/reminder timestamps are written only after a successful send.
- The post-booking "Are you done selecting?" prompt only points to the I'm Done Selecting button; it never ends a turn itself, keeping handoff an explicit family action.
- Calendar and reminder completion reads use `selection-round-completion`: legacy Done is primary-only, bookings never imply Done, and wrong-year records fail closed; the external additive fields and compatibility triggers are confirmed installed.
- Secondary handoffs re-read scoped completion and guard the saved outgoing family/start timestamp; its database trigger records Done atomically, preventing stale/repeated handoffs and allocation-based skips.
- The turn-notification sender owns primary and secondary successful-delivery tracking; both immediate and scheduled paths use it to avoid duplicate history and retries after delivery.
- Usage reconciliation uses `selection-usage-reconciliation` to skip active/finished seasons and write counts only; handoff compatibility triggers must be installed before switching separate-round consumers so outgoing completion and pointer changes share one transaction.
- Season readiness uses `selection-preflight` as a pure projection over already-loaded, organization-scoped rows, treating fully finished seasons as history (turn-shape and allowance checks pass); the readiness card and `useSelectionPreflight` only read, so a failing check is reported for a human to fix and never repairs selection state on its own.
- Yearly season-setup reminders use the pure `_shared/season-setup-reminders` decision inside `auto-create-selection-season`, which runs automatic setup before reminders and logs delivery per season in notification_log; this prevents duplicate or pointless reminders.
- The app version shown in the sidebar is read from the newest entry in root `CHANGELOG.md` (plus build date); add a changelog entry with a bumped Major.Minor.Patch for each user-visible release so there is only one version source.

- The Master Template org is a normal organization flagged `is_template_source`; supervisors reach it through ordinary admin membership and the org switcher, and `MasterTemplateBanner` marks it in the layout, so no special access paths exist.

- New organizations are created only through `create_organization_with_user_link`, which requires and consumes a valid access code unless the caller is a supervisor; direct inserts into organizations are supervisor-only so no signed-in member can start a cabin without a code.

- Guest links use token-checked limited snapshots and hashed stored tokens; administrator create/revoke RPCs check exact cabin admin membership, never broad financial/calendar roles, so links grant no member or booking access.
