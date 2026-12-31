# CabinBuddy Changelog

Version format: Major.Minor.Patch
- Major: big changes to how CabinBuddy works for everyone
- Minor: new features or noticeable improvements
- Patch: small fixes and cleanups

The newest version at the top is the one shown at the bottom of the side menu.

## [2.11.0] - 2026-12-31
### Added
- Cabin Details in the guided setup now has a "See an example" preview with a made-up cabin, shared key-person roles, and three sample family groups; it is read-only and saves nothing

## [2.10.3] - 2026-12-31
### Changed
- The guided setup topic list now reads "What to decide before you start", and Cabin Details lists how many family groups will make up the cabin organization

## [2.10.2] - 2026-12-30
### Added
- Access-code requests now ask "How did you hear about us?" and include the answer in Incoming Requests and supervisor email alerts

## [2.10.1] - 2026-12-30
### Changed
- Added a spam-folder reminder to the access-code request form and its confirmation screen

## [2.10.0] - 2026-12-25
### Added
- Supervisors can text or email any phone number or address from CabinBuddy, using the new Send Message tab or Reply on an incoming access-code request
- Replies to an access-code request are added to its private notes
- The access-code request form has an optional mobile phone field

## [2.9.1] - 2026-12-22
### Changed
- Guest Access stays hidden from members, cabin administrators, and public feature lists while it is being refined; only supervisors see the preview controls

## [2.9.0] - 2026-12-22
### Added
- Cabin Account Setup offers administrator-only expiring guest links with replacement and revocation controls
- Guests receive a limited read-only overview, not member information or booking access; secure token-checked reads require the accompanying Supabase SQL update

## [2.8.1] - 2026-12-22
### Fixed
- The public feature list no longer advertises Guest Access, which members cannot turn on today; the entry can be switched back on from the feature admin screen

## [2.8.0] - 2026-12-22
### Added
- Explore Features now opens a full public page describing CabinBuddy's long-term family and administrator capabilities
- Visitors can move between the feature page, CB guide preview, and Start a New Cabin without creating an account or changing settings

## [2.7.1] - 2026-12-22
### Fixed
- Preview CB Guide is now available directly on the public welcome screen; the tour changes no settings and requires no account

## [2.7.0] - 2026-12-22
### Changed
- Cabin Account Setup now explains one topic at a time with CB's advice, clear links to existing settings, and optional family/rules/checklist follow-ups
- CB's introductory tour uses the same setup topics, supports keyboard navigation and small screens, and clearly distinguishes touring from saving settings
- Advanced financial access settings remain available to administrators without crowding the initial setup journey

## [2.6.2] - 2026-12-10
### Fixed
- Back-to-back stays with an unassigned host now avoid mid-visit arrival and departure reminders; explicitly different hosts still get normal handoff reminders
- Departure Checklist waits for the final stay segment, and transition day shows the new segment without combining reservations or billing

## [2.6.1] - 2026-12-09
### Changed
- Starting a new cabin always requires a valid access code (supervisors excepted); the code is used up only when the cabin is actually created

## [2.6.0] - 2026-12-09
### Added
- Access Codes now includes Incoming Requests with applicant details, dates, response filters, and private supervisor notes
- New requests are saved before email/text alerts; track New, In Review, Code Sent, or Declined without losing requests when an alert fails

## [2.5.3] - 2026-12-09
### Added
- Access-code requests now also send a text to each active supervisor who has a phone number in Supervisor → Supervisors
- Supervisor phone numbers are edited in that same tab, so a supervisor handoff is a single update

## [2.5.2] - 2026-12-09
### Changed
- Welcome screen buttons now read "Existing Member Sign In", "Join My Family's Cabin", "Start a New Cabin" and appear in that left-to-right order
- Button actions are unchanged: sign in, join with a cabin code, or start a new cabin

## [2.5.1] - 2026-12-09
### Changed
- Start a New Cabin now offers two clear choices: I Have a Code or Request an Access Code, on both the welcome screen and sign-in page
- Existing sign-up and access-code requests are unchanged; no organization data or permissions changed

## [2.5.0] - 2026-12-09
### Added
- Welcome screen and sign-in page now offer clear "Join My Family's Cabin" and "Start a New Cabin" choices
- People without an access code can request one from the welcome screen, sign-in page, or sign-up page; the request is emailed to the supervisor

## [2.4.8] - 2026-11-20
### Changed
- Reduced background traffic to the database: the calendar no longer checks every minute for free selection to open, live updates pause while the tab is hidden, and newly uploaded photos are remembered by the browser
- Booking rules, turns, and financial records are unchanged

## [2.4.7] - 2026-11-18
### Changed
- Removed the role and family-group labels from the top of the Financial Dashboard; the "View as" banner already tells you whose view you are in
- Tabs, billing adjustment access, and which records you can see are unchanged

## [2.4.6] - 2026-11-18
### Changed
- Removed Sync Data and the Admin Tools shortcut from Current & Past Stays
- Moved Adjust Billing for Reservation into Financial Dashboard; retired the separate Financial Admin Tools page and sidebar link, with old links redirected to the dashboard
- Existing payments, stays, and automatic refresh behavior are unchanged

## [2.4.5] - 2026-11-18
### Changed
- Removed the bulk "Link Orphaned Payments" action from Current & Past Stays; existing payments and stays are unchanged

## [2.4.4] - 2026-11-18
### Changed
- Removed the "Sync Payments" tool from Financial Admin Tools and Stay History, so payment records are no longer created in bulk from check-in logs

## [2.4.3] - 2026-11-18
### Changed
- Financial Admin Tools: removed outdated debugging tools (Fix Empty Occupancy Charges, Link Orphaned Payments, Cleanup Duplicate Payments)

## [2.4.2] - 2026-11-18
### Changed
- The version window now opens with the three newest releases and a "Show older updates" button for the rest

## [2.4.1] - 2026-11-18
### Added
- Clickable version number at the bottom of the side menu opens this changelog
### Changed
- Removed the minimum-nights line from the Calendar status dropdown
- Season Readiness no longer flags seasons whose selection is already finished
### Fixed
- "Yes, I've Paid" after Venmo now records the payment in one step, with a clear reminder to return to CabinBuddy
- Completed maintenance to-dos now appear in the Maintenance Log

## [2.4.0] - 2026-11-17
### Baseline
- Starting point for the changelog. Includes Current & Past Stays, Payment History, post-rotation free selection hold, season setup reminders, print layouts for Stay History and Family Group Overview, and the Avenger Initiative.
