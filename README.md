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
- Event creation sends registered user IDs and email-only guests together using guestIds and guestListEmail. Adding guests later uses inviteGuest with guestListIds and guestListEmail; creation no longer sends a second round of invitations.
- Both request builders share recipient normalization and deduplication. Finishing either guest dialog includes a pending valid email without requiring a separate Add click. Email lookups preserve selected system users; invalid or failed lookups keep the dialog open. A registered user's typed email resolves to their system user ID rather than creating a second guest record.
- Guest user and userid are nullable. Host guest lists, search and CSV exports fall back to the guest email when there is no linked profile. Guest management accepts email invitations and locks existing guests by user ID or email. Anonymous queries omit guest email addresses.
- Signed-in event details use myEvents/invitedEvents projections to load nested guest profiles. eventById includes the host and location and remains the fallback for visitors outside those lists and anonymous links.
- Email guest links open `/events/{eventId}/accept?token=...`. The route reads the event ID from the path and the opaque token from the query, validates the link, and shows an Accept invite button. Confirmation calls acceptGuestEvent with `{ input: { eventId, token } }` as a public request without a bearer token or sign-in. Success uses the calendar URL returned in CallResult.message. Event-detail reads are not required, including for private invitations. Links without a token retain the signed-in acceptEvent flow. Tokens are not displayed, logged, stored in local storage, or forwarded to Keycloak; authentication initializes normally when navigating away into the app.
- The current backend checks the decrypted guest against the token's event ID, but does not compare the request's eventId with that token or explicitly validate its purpose/expiresAt. Those checks must be enforced in the backend; the frontend cannot validate an encrypted payload.
- Hosts can select multiple guests with checkboxes, select all guests shown by the current search/status filter, and remove the selection in one request. The remove action on each row targets only that guest, independently of the selection. Confirmation lists the affected guests. Both actions use unInviteGuests with registered user IDs and saved guest emails; the frontend verifies removal, reports partial results, and refreshes the list and counts.
- Reminder reads use myReminders with the current backend user ID. The general reminders query rejects normal accounts.
- Reminder creation currently substitutes default alert times. Scheduling identifies the new reminder, writes the selected times using updateReminder, and verifies persistence before reporting success. The update input's eventId actually identifies the reminder row. Failed scheduling attempts cancel the newly identified reminder. The deleteReminder resolver currently fails in the backend; cancellation uses updateReminder with an empty alertTimes list, and queries exclude reminders with no pending times.
- Mutation failures, missing payloads and GraphQL errors are handled without reporting false success.
- Settings → Email templates opens `/planner/templates`. The form sends `addTemplate` with a name, the original HTML content, and a contract serialized as `{ key, value }` pairs. It detects the backend's case-sensitive `{placeholder}` syntax and lets the user select a supported event/notification context value for each unique placeholder; standard placeholders have suggested mappings. A sandboxed preview replaces mapped placeholders with sample data and disables scripts/forms. Empty fields and unmapped placeholders prevent submission; failed saves retain the draft. Known backend template names are suggested, including `inviteTemplate` and `sendUpdateTemplate`. The current API provides creation only, with no query to list templates or check for an existing name.
- Hosts send updates from the Updates tab or the Overview shortcut. The composer submits sendUpdate with the event ID, sendUpdateTemplate, and a trimmed plain-text message. The backend selects recipients from the guest list, sends email, and creates in-app notifications for system users. The composer validates empty/oversized messages, prevents repeat submission while sending, preserves failed drafts, and clears the message only after a successful response. No live updates are sent by the automated checks.

Backend limitations observed in the source: updateEvent leaves calendarUrl, imageUrl and privacy unchanged. The separate removeGuests handler looks up a guest by the event ID instead of input.guestId, so individual removal uses the unInviteGuests list endpoint with one guest. updateProfile has a handler but does not explicitly save its changes; deleteUser has no registered handler. acceptEvent requires an existing linked-user invitation. SendUpdate relies on each stored guest's isSystemUser flag and email/profile being populated correctly; the InviteGuest handler currently leaves the flag at its default for new system-user invitations. Co-host and check-in operations are unavailable.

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
