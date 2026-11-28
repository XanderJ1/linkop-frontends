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
- Event creation sends registered user IDs and email-only guests together using guestIds and guestListEmail. Adding guests later uses inviteGuest with guestListIds and guestListEmail; creation no longer sends a second round of invitations.
- Guest user and userid are nullable. Host guest lists, search and CSV exports fall back to the guest email when there is no linked profile. Guest management accepts email invitations and locks existing guests by user ID or email. Anonymous queries omit guest email addresses.
- Signed-in event details use myEvents/invitedEvents to load hosts, locations and guest responses. eventById currently omits those relations; it remains the fallback for visitors outside those lists and anonymous links.
- Reminder reads use myReminders with the current backend user ID. The general reminders query rejects normal accounts.
- Reminder creation currently substitutes default alert times. Scheduling identifies the new reminder, writes the selected times using updateReminder, and verifies persistence before reporting success. The update input's eventId actually identifies the reminder row. Failed scheduling attempts cancel the newly identified reminder. The deleteReminder resolver currently fails in the backend; cancellation uses updateReminder with an empty alertTimes list, and queries exclude reminders with no pending times.
- Mutation failures, missing payloads and GraphQL errors are handled without reporting false success.

Backend limitations: updateProfile and deleteUser have no registered backend handlers in the local API. Profile requests therefore report failure without changing the saved profile. acceptEvent requires an existing invitation, so registration without a host invitation returns an error. The live schema has no createNotification operation, so the existing announcement placeholder remains. The backend also has no event end-time update, guest removal, co-host or check-in operation used by this UI.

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
