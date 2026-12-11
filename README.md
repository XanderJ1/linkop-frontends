# LinkOp

Event planning frontend built with SvelteKit, Svelte 5, Houdini, Tailwind and Keycloak.

## Local setup

1. Install dependencies using the repository's pnpm lockfile.
2. Populate the root .env and save it:

```dotenv
VITE_APP_SERVER_API_URL=http://localhost:8000/graphql
VITE_APP_SERVER_ORIGIN=http://localhost:8000
VITE_KEYCLOAK_URL=http://localhost:8080
VITE_KEYCLOAK_REALM=linkop
VITE_KEYCLOAK_CLIENT_ID=linkop
```

3. Start the API and Keycloak, then run `npm run dev`.
4. Open http://localhost:5173. In PowerShell environments that block npm.ps1, use `npm.cmd`.

The Keycloak client must allow the frontend origin and its redirect URLs.
VITE_ settings are included in the browser build. Set them before building for deployment.
Development GraphQL requests use the Vite /graphql proxy; production uses VITE_APP_SERVER_API_URL.
Optional image uploads use VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.

## Backend integration

GraphQL documents live with their features under src/features. The shared client attaches the Keycloak bearer token; anonymous event reads omit it. Session setup looks up the signed-in user and registers a backend profile if needed.

The reference project is LinkOp Frontend. Requests are adapted to the live API rather than copying its older schema or changing this frontend's presentation.

- Event templates supply the required backend category. Editing and duplication preserve it.
- Event reads and sorting use eventStartDate. Editing sends startDate and endDate, and validates that the end follows the start. Calendar links use calendarUrl when it matches the current details, with a generated link for older or stale values.
- Event creation sends registered user IDs and external guests together using guestIds and guestsData. Adding guests later uses inviteGuest with guestListIds and guestsData. Each external entry is `{ email, phoneNumber }`, with phoneNumber null when omitted; the old guestListEmail field is no longer sent. Creation does not send a second round of invitations.
- Both request builders share recipient normalization and deduplication. Finishing either guest dialog includes a pending valid email without requiring a separate Add click. Email lookups preserve selected system users; invalid or failed lookups keep the dialog open. A registered user's typed email resolves to their system user ID rather than creating a second guest record.
- Both guest dialogs include an optional phone-number field for external guests, using a telephone keyboard and an explicit country code, such as +233 20 123 4567. Spaces, parentheses, dots, and dashes are removed before sending; invalid numbers show an inline error before a lookup or mutation. Selected guests show their number, and creation drafts preserve external contacts across reloads while older email-only drafts continue to work. Cancelling the selection dialog leaves saved selections unchanged. LinkOp members use their existing profile number, with an explanation when a number was entered for a registered email. Mobile add/invite actions span the dialog width.
- Guest user and userid are nullable. External guest names, email addresses, and phone numbers now come from guestDetails; GuestContext no longer has a top-level email. Host guest lists, search, and CSV exports show the saved external name, falling back to the email until the guest accepts. Available external phone numbers are also shown and exported. Guest management still locks existing guests by user ID or email, and bulk removal sends guestsData with the exact saved guestDetails.email and phoneNumber values. Anonymous event queries omit the entire guestDetails object.
- Signed-in event details use eventById directly. The backend now includes the creator, location, guests, and nested guest users, so the old FetchEventRelations and extra host lookup are removed. Public pages retain their separate query document without guest contact fields. Restricting access to those fields still needs to be enforced by the backend.
- Email/SMS guest links open `/events/{eventId}/accept?token=...`. The route validates the event path and opaque query token, then asks for the guest's name before confirmation. The updated acceptGuestEvent input is `{ name, token }`; the event ID is no longer sent because the token identifies the invitation. The name is trimmed, required, and limited to 200 characters in the form. Confirmation remains a public request without a bearer token or sign-in; failed requests preserve the entered name, and repeated clicks while sending are blocked. Success uses the calendar URL returned in CallResult.message. Event-detail reads are not required, including for private invitations. Links without a token retain the signed-in acceptEvent flow. Tokens are not displayed, logged, stored in local storage, or forwarded to Keycloak; authentication initializes normally when navigating away into the app.
- The backend checks the guest against the event ID inside the decrypted token and saves the external guest's name. Explicit token-purpose and expiry validation still belongs in the backend; the frontend cannot validate an encrypted payload.
- Hosts can select multiple guests with checkboxes, select all guests shown by the current search/status filter, and remove the selection in one request. Individual removal uses the corrected removeGuests endpoint with the saved guest row ID; bulk removal uses unInviteGuests with registered user IDs and saved guest emails. The remove action on each row targets only that guest, independently of the selection. Confirmation lists the affected guests. The frontend verifies removal, reports partial results, and refreshes the list and counts.
- Reminder reads use myReminders with the current backend user ID and include title, description, completion status, and all saved alert times. Only the host loads and manages the schedule. The backend permits one configuration per event; multiple legacy configurations remain visible for cancellation before editing.
- Reminder creation sends the requested explicit UTC alertTimes directly to createReminder, with no follow-up update. Editing sends the actual event ID to updateReminder; cancellation sends the reminder row ID to deleteReminder. Both saving and cancellation verify persistence before reporting success. Inputs deduplicate equivalent instants, preserve PostgreSQL microseconds, reject new past times and times at/after the event start, and allow unchanged historical times when editing. Empty alert lists are not used for cancellation. If a failed mutation nevertheless saved a matching configuration, the form retains it and offers an update retry rather than creating a duplicate or deleting a live schedule. Existing schedules can be edited and saved again to requeue pending alerts after deployment.
- Reminder delivery targets accepted guests. The UI describes fixed send times, offers eventNoticeTemplate for the shared update/reminder email, and labels elapsed times without claiming delivery. The backend can skip late occurrences and treats external delivery as best effort, so isCompleted is displayed as processing finished rather than sent.
- Exact reminder times use separate, labeled Date and Time fields in the user's local time zone, with every minute available. Add time builds a multi-time schedule; saving also includes a fully entered custom time without a separate Add click. Past presets are disabled, and incomplete, past, invalid, or event-start/later custom times show an inline error. Local times are converted to UTC for the backend.
- Mutation failures, missing payloads and GraphQL errors are handled without reporting false success.
- Events and Invites show a persistent error with a retry action when fetching fails or returns no usable payload, instead of presenting a failed request as an empty list.
- Profile details and photo changes are verified with a fresh profile lookup before reporting success. Failed verification preserves the draft. Phone-number clearing sends an empty string, since null means leave unchanged in the backend. Verified updates replace session profile data in place without resetting the whole app.
- The Templates tab and Settings → Email templates open `/planner/templates`. The library reads fetchTemplates, supports search, displays duplicate names, and shows each saved template's HTML, contract, and sandboxed preview. Saved previews use only explicit mappings, matching backend rendering. The add form at `/planner/templates/create` sends addTemplate with a name, the original HTML content, and a contract serialized as `{ key, value }` pairs. It detects the backend's case-sensitive `{placeholder}` syntax and lets the user select a supported event/notification context value for each unique placeholder; standard placeholders have suggested mappings, including `{Title}` → Notification.Title. Empty fields and unmapped placeholders prevent submission; failed saves retain the draft. Current backend names are inviteTemplate, eventNoticeTemplate (updates and reminders), createEventTemplate, and removeTemplate (individual and group removals). Template lookup is global by name; duplicate names do not replace an existing template.
- Template creators can edit their saved HTML, name, and mappings at `/planner/templates/[templateId]/edit`, using the same editor as creation. Updates use the saved template ID, preserve additional saved contract entries and unchanged mappings for context values the frontend does not yet recognize, and prevent duplicate names while allowing the row's existing name. Fresh reads check ownership and stale edits before writing, and verify persistence before showing success. Failed writes retain the draft. Deleting requires confirmation and verifies absence after the server responds; refreshed or renamed rows require another confirmation rather than deleting a changed record.
- Editing and deletion use generated Houdini stores and the same authenticated transport as the other frontend operations. The buttons do not depend on GraphQL introspection or a capability query; creators can open the delete confirmation immediately, and only an active deletion temporarily disables the actions. Both template mutations use inline input objects, supporting either updateTemplateInput or UpdateTemplateInput naming. The saved schema is refreshed from the live API and operations are checked against it. Backend files are not modified by the frontend.
- The header notification bell opens `/planner/notifications`. The inbox uses the authenticated fetchUserNotifications list, rather than the broader fetchNotifications connection, and filters cached rows by the current backend recipient ID. It displays nested notification titles/messages, creator details, and creation timestamps, sorted newest first. It supports search, refresh, loading/error/empty states, and refreshes on focus and every minute while visible. Polling stops when the page is destroyed. If the deployed API lacks the query, the inbox explains the required API update and pauses automatic retries; manual Refresh can check again after deployment. Missing fetchTemplates errors also produce an API update message in the library and name check, without silently skipping duplicate checks. The API has no read/unread status, dismiss mutation, event ID, or subscription, so the frontend does not show unread badges or infer event links from titles.
- Saving changed event details now triggers notifications in the backend; the frontend does not send a second update. The edit panel explains this and surfaces the backend's successful-save/failed-notifications warning, including how to send a separate update. An unchanged save shows the backend's Event unchanged response. Unedited date fields preserve the exact saved instants, including seconds and microseconds hidden by the minute picker, to avoid unintended time changes and notifications. The backend now also saves cover images and privacy and regenerates the calendar URL.
- Hosts send separate announcements from the Updates tab or the Overview shortcut. The composer submits sendUpdate with the event ID, eventNoticeTemplate, and a trimmed plain-text message. Its recipient count includes only pending and accepted invitations, matching the backend; sending is disabled when none qualify. The backend sends email to available guest addresses and creates in-app notifications for system users; SMS depends on server configuration and available member or external-guest phone numbers. External phone numbers are collected during creation or invitation; acceptGuestEvent still accepts only a name and token. The composer validates empty/oversized messages, prevents repeat submission while sending, preserves failed drafts, and clears the message only after a successful response. No live updates are sent by the automated checks.

Template creation checks current saved names before sending addTemplate. Exact duplicate names are rejected in the frontend because adding a row does not replace the template selected by the backend. This check prevents normal duplicate submissions; enforcing uniqueness against simultaneous clients still requires a backend constraint.

The backend now explicitly saves profile updates; the frontend retains its read-back verification. Remaining backend limitations observed in the source: deleteUser has no registered handler. acceptEvent requires an existing linked-user invitation. SendUpdate relies on each stored guest's isSystemUser flag and contact details being populated correctly. Notifications are shared message records with separate UserNotification recipient rows. Notification persistence and external delivery are separate steps, so a failed send may already have reached some guests; automatic retries could duplicate delivery. Co-host and check-in operations are unavailable.

Browser verification uses synthetic local accounts. Test events and Keycloak accounts were removed; synthetic backend profiles remain because the deleteUser handler is missing.

## Validation and schema maintenance

```sh
npm test              # Request mapping, mutation failures and saved-schema validation
npm run check:api     # Compare the live contract and validate every GraphQL document
npm run check         # Svelte and TypeScript checks
npm run build         # Production build
npm run lint          # Formatting and ESLint
npm run pull-schema   # Refresh schema.graphql from the configured backend
npm run generate      # Regenerate Houdini after schema or GraphQL changes
```

Schema pulling removes HotChocolate's reserved schema-search helper types before code generation. It never modifies the backend. Check that the API URL points to the intended environment before pulling.
