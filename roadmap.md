# Task Roadmap

## Active (email change process — plan approved 2026-09-15)
- [x] SQL script written: sql-scripts/change-member-email.sql (user runs manually — external Supabase)
- [x] GroupMemberProfile: self-service "Change sign-in email" section (mounted in Account Security card)
- [x] SupervisorUserTools: preview → confirm flow
- [x] useUserRole: lead by name match
- [x] FamilyGroupSetup: redirect guard honors canEdit* flags
- [x] Holly migration: hcook@kw.com → lavenderlily33@gmail.com (applied; duplicate member entry removed)


## Open
- [x] Cabin Details example (v2.11.0): a read-only "See an example" pop-up shows a made-up cabin, one person covering two roles, and three family groups; no cabin data or settings change.
- [x] Guided setup wording (v2.10.3): topic list heading reads "What to decide before you start", and Cabin Details now lists how many family groups will make up the cabin organization. Copy-only change; no settings, records, or access changes.
- [x] Supervisor direct messages (v2.10.0): text or email any typed phone/address from the Send Message tab or Reply on an access request; supervisor check enforced by the sender, visitors refused live, screens checked with sample data. No real message sent yet.
- [ ] Older family message sender (`send-message`) accepts requests without a sign-in, including typed recipients; confirmed live 2026-12-25 with a no-recipient probe. Richard chose Leave it for now on 2026-12-25; keep unchanged as an open security item. Any future lockdown needs renewed approval and must preserve scheduled announcements and invites.
- [ ] Publish: the live site is still v2.5.3, so live access-code requests alert by email/text but are not saved to Incoming Requests.
- [x] Add Guest Access controls to Cabin Account Setup and a limited token-checked guest overview; no guest bookings or contact/financial information.
- [x] Keep Guest Access preview controls supervisor-only and omit Guest Access from public/member lists regardless of the managed active flag.
- [ ] Guest Access refinement and broader rollout — deferred until Richard explicitly approves it; the prior guest-link SQL and live supervisor checks remain pending.
- [x] Guided onboarding home and CB tour (v2.7.0): one topic at a time, plain-language CB advice, existing settings links, and optional family/rules/checklist follow-ups. Desktop/mobile presentation, topic navigation, tour completion/skip/Escape, focus return, and form-link destinations checked with isolated sample cabin details; no live records or alerts changed.
- [x] Public capability overview (v2.8.0): Explore Features opens a full page with 20 managed family/admin features, CB preview, and new-cabin choices; desktop/mobile navigation checked without account changes.
- [x] Stop advertising Guest Access in the public list (v2.8.1): public lists now honor the feature's active flag, and the guest_access row is hidden by SQL the user runs; the supervisor-only plumbing is untouched.
- [ ] Richard to test the full new-account onboarding journey and access-code consumption; external Supabase cannot provide a signed-in test session. Broader individual-form simplification awaits scope choice.
- [x] Tighten back-to-back reminders and Departure Checklist using shared read-only visit detection (v2.6.2); 20 focused safeguards and all 148 regression tests pass. Scheduled reminder flow verified with isolated sample stays; function deployed without sending test alerts. Signed-in Departure Checklist remains unverified because external Supabase cannot provide a test session.
- [x] Log incoming access-code requests and add supervisor-only status/notes tracking to the Access Codes tab (v2.6.0); notification function deployed, 12 tests pass. Public form checked at desktop/mobile sizes with simulated save; signed-in supervisor list unavailable on external Supabase. Earlier email-only requests are not backfilled.
- [x] Connect Start a New Cabin to an existing-code/request-code chooser on the welcome and sign-in screens (v2.5.1); preserve existing sign-up and request handling.
- [x] Remove the role and family-group labels from the Financial Dashboard header (v2.4.7); the "View as" banner remains the indicator. No access, tab, or record-scoping changes.
- [x] Remove Sync Data and Admin Tools from Current & Past Stays; move Adjust Billing into Financial Dashboard and redirect the retired financial admin page (v2.4.6). All 120 regression tests pass; redirect checked with no runtime errors. Signed-in billing checks unavailable for external Supabase.
- [x] Tighten Family Group Overview printing into a two-column contact directory with family-level page-break protection; signed-in checks unavailable for external Supabase.
- [x] Add Print beside Export on Current & Past Stays, with selected-tab reports and existing year/family scope; authenticated checks unavailable for external Supabase.
- [x] Repair notification-only active-round completion checks; deployed sender and scheduled checker. Holly's email accepted and text queued Nov 8 at 9:01 PM Denver; waiting-family and repeat-send checks skipped correctly. Eight notification tests and fifteen selection regressions passed; all 46 reservations, secondary turns, and usage fingerprints unchanged. Future handoffs await the families' actual Done actions.
- [ ] Verify the Departure Checklist box only appears while the current stay is in progress — external Supabase does not provide a test session.

- [x] Apply incoming transferred credit to current debt across years, retain surplus, and show subsequent transfers and current balance on the latest stay; covered by focused accounting tests.
- [ ] Verify Tina’s $80 transfer in her signed-in Current & Past Stays — external Supabase does not provide an authenticated test session.
- [x] Read-only 2027 selection audit completed; primary complete, secondary active, saved-limit and phase-display concerns identified without changing data.
- [x] Record the agreed selection-hardening sequence and safeguards below.
- [x] Fix direct-login claimed-profile recognition and align the secondary banner with the calendar selection year; 34 identity and selection safeguard tests passed.
- [x] Fix primary-to-secondary handoff using fresh target-year completion and reverse rotation; 28 selection safeguard tests passed.
- [ ] Verify Tina's third-week selection in the signed-in UI — external Supabase cannot provide a test session.
- [x] Use target-year settings and fresh primary/secondary turn checks for every new reservation; preserve explicit Done handoff. Eleven new tests and nine extension regressions passed.
- [ ] Verify new-booking turn enforcement in the signed-in UI — external Supabase cannot provide a test session.
- [x] Replace blanket reservation-extension block with availability, turn, and family-limit checks; nine safeguard tests passed.
- [ ] Verify reservation extension through the signed-in UI — external Supabase does not provide a test session.
- [x] Selection-process conversation: back-to-back picks vs one multi-week pick (Debbie's case) — resolved, no change needed; one two-week stay stays allowed inside the existing 14-night limit and combine prompt.
- [ ] Verify selection counter + multi-week booking prompts in preview (needs a sign-in)
- [x] Family Group Setup hint about delegate checkboxes (optional)
- [ ] Template-layer supervisor propagation — deferred to off-season queue
- [ ] Payment transaction ledger — off-season queue
- [x] Security scan review: zero Critical findings; function search paths pinned for check_bulk_family_group_update and log_allocation_model_change (SQL run, both report search_path=public, findings marked fixed). Remaining open by choice: 2 supervisor-email function warnings, organizations insert policy warning, 2 info notices.
- [x] Single version source: root CHANGELOG.md drives the sidebar number; the window shows the three newest releases with a "Show older updates" button for the rest (v2.4.2).
- [x] Remove the bulk "Sync Payments" tool from Financial Admin Tools and Stay History so payments are never created from check-in logs; Adjust Billing for Reservation remains the only financial repair tool (v2.4.4).
- [x] Remove the bulk "Link Orphaned Payments" button and its action from Current & Past Stays without changing payments or stays (v2.4.5).

## Phase 1 — after Round 2 (Nov 12)
- [x] Status menu shows free-selection state (on hold / open / not enabled) instead of a family order.
- [x] Hold period setting (days + Mountain opening time, default 7 PM) with booking lock, announcement, and day-before reminder.
- [x] Hold SQL applied and 2027 opening configured; Richard confirmed the calendar and published Phase 1.
- [x] "Are you done selecting?" prompt after a family's last pick of the round.
- [ ] Verify all three in the signed-in calendar (no test session available).

## Selection hardening — agreed sequence

- [x] Phase 2 saved-limit cleanup applied by Richard Nov 12; read-only verification confirms 2026/2027 primary limit 2, secondary limit 1, no active turn, and unlimited post-rotation weeks.
- [x] Separate round completion plan approved; reader/writer and database-trigger inventory recorded in docs/SELECTION_ROUND_COMPLETION_TRANSITION.md.
- [x] Additive separate-completion SQL prepared with finished-season guards and legacy-field preservation; shared completion reader covered by focused tests, not yet enabled in calendar consumers.
- [x] Separate completion fields applied by Richard and independently verified: all twelve reviewed family/year rows have both flags true; original usage counts preserved. Debbie's saved secondary count is 1 in 2026 and 0 in 2027; neither is proof of her actual bookings.
- [x] Usage reconciliation now uses protected organization queries, never infers Done from bookings, and skips active or finished seasons.
- [x] Richard confirmed atomic completion triggers installed Nov 12: secondary handoff plus primary INSERT/UPDATE compatibility.
- [x] Switched separate-round calendar/reminder readers and guarded handoff progression; 90 policy tests and 11 notification tests pass, preview compiles, both functions deployed. Live completed-family notification skipped; all 178 reservations retained identical fingerprint.
- [x] Richard approved calendar and reminder checks together, including protected reminder queries.
- [x] Prepared read-only preview checks in docs/SELECTION_PREVIEW_CHECKLIST.md; future Done handoffs need a test season, never reset the finished live season.
- [x] Richard confirmed the preview checklist Nov 12 (hold displays, year switching, View As stays, Notification Management, Reservation Setup values); separate-round readers approved for publishing.
- [x] Richard published the separate-round completion checkpoint himself Nov 12; live site updated.
- [x] Reservation Setup now writes the allocation-model change through the protected wrappers: organization-scoped update plus secureInsert audit row.

**Safeguards:** Preserve every existing reservation for every year. Never reset completed turns, move the season backward, rewrite active-round limits or usage, or disable working booking features.

1. [x] Dana Grandy finished her turn, reported by Richard Nov 7; Richard's quiet window is available.
2. [ ] In that window, implement and verify display-only hardening: load the banner and status dropdown from consistent saved target-year state, refresh when the viewed person or year changes and after handoffs, and replace hardcoded/default phase text with accurate loading and saved-state displays. No stored selection data changes. Publish only with Richard's explicit approval.
   - [x] Early piece done (Nov 2, in preview, not yet published): late answers for the wrong year are ignored and failed reads retry instead of showing Round 1. Remaining: hardcoded "Selection begins October 1st" text and a clear loading state.
   - [x] Preview implementation: compact schedule for both rounds, loading barrier, refresh on accepted bookings/person changes/Done, read-only reservation tally when saved usage lags; no saved records changed. Focused schedule/count and booking regression tests pass.
   - [ ] Richard to verify Andrew's banner and booking count in signed-in preview, then approve publishing; external Supabase does not provide an authenticated test session.
3. [ ] Confirm Andrew's secondary turn displays correctly and existing reservations and completed turns remain unchanged before Richard resumes selecting.
4. [x] Entire 2027 secondary round finished; Richard applied saved-limit corrections and approved the separate-round completion plan. External Supabase SQL remains manual.
5. [x] Annual pre-flight readiness check built and verified against live 2027 rows: `src/lib/selection-preflight.ts` (20 tests), read-only `useSelectionPreflight` hook, and a **{year} Season Readiness** card on Reservation Setup. It reads only through organization-scoped wrappers and never writes; initialization still never resets an active or completed round.
   - [ ] Fix what the 2027 check flagged: per-family Round 1 and Round 2 pick counts are saved as 0 for all six families (the app falls back to defaults 2/1), and 2027 turn rows overlap (Cook/Andrew, Andrew/Grandy, Grandy/Comeau). Both need a database change and Richard's approval.
6. [x] Yearly Admin/calendar-keeper reminders: Admin-configurable, default 14 days and 2 days before selection opens; skip the second if the season is already set up and passing readiness. Wire automatic season setup (default 2 days ahead) into the daily job. Built; needs supabase/sql/2026-11-13_season_setup_reminders.sql run by Richard.
7. [x] Reservation Setup floating unsaved-changes save bar; default minimum nights 1; automatic setup default 2 days ahead.

**Current blockers:** Signed-in checks are unavailable through external Supabase; Richard will check the preview before publishing. Yearly Admin/calendar-keeper reminders remain, plus the two 2027 data items the readiness check flagged. Existing reservations and completed turn state must remain unchanged.

## Done
- [x] Exclude actual split-connected payments from orphaned-payment warnings without modifying financial records; covered by five focused tests.
- [x] Removed the second duplicate $80 Mallory-to-Tina credit transfer; verified only the original $80 transfer remains.
- [x] Credit-transfer math verified by user ($1 to Sam)
- [x] "Didn't use this stay" (Option A) — Stay History, Upcoming Reservations, standalone button
- [x] Notification Management: Delivery History tab, dropdown sections, mobile layout
- [x] Selection counter counts main-round picks and short stays (weeks booked)
- [x] Multi-week booking clarity: nights label, drag tip, Combine / Keep Separate prompt
- [x] Single cost breakdown on Current & Past Stays: top section no longer repeats the newest stay's bill when that stay's card is shown in the ledger below



- [x] Payment lines: each payment is a dated, editable line in Payment History (payer + Admin/Treasurer), with change log, double-click and overpayment guards. Needs supabase/sql/2026-10-31_payment_transactions.sql run in Supabase.
- [x] Dana Oct 9-15 payment confirmed at $848.53 in saved payment and transaction; old $2,614.12 appears only in deletion audit history.
