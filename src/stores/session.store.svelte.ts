import { FetchMeStore, RegisterStore } from '$houdini';
import { auth } from '#stores/auth.store.svelte.js';
import { runMutation } from '#lib/helpers/mutation.js';
import { resolveErrorMessage } from '#lib/utils/errorMessages.js';

export interface BackendUser {
	id: string;
	keycloakSub: string;
	firstname: string;
	lastname: string;
	email: string;
	role: string;
	phoneNumber: string | null;
	profilePictureUrl: string | null;
	created_at: string;
}

const fetchMe = new FetchMeStore();
const register = new RegisterStore();

/**
 * Links the Keycloak login to a LinkOp `UserContext` row. Most queries
 * (myEvents, invitedEvents, ...) look the user up by `keycloakSub`, so the row
 * must exist before the app is usable. If it doesn't, we register it.
 */
export const session = $state({
	user: null as BackendUser | null,
	ready: false,
	error: null as string | null
});

let syncPromise: Promise<void> | null = null;

async function lookup(sub: string) {
	const result = await fetchMe.fetch({ variables: { sub }, policy: 'NetworkOnly' });
	if (result.errors?.length) throw result.errors[0];
	if (!result.data?.fetchUsers) throw new Error('The server returned no profile lookup result.');
	return (result.data?.fetchUsers?.nodes?.[0] as BackendUser | undefined) ?? null;
}

export function syncSession() {
	if (!auth.currentUserId) return Promise.resolve();
	if (syncPromise) return syncPromise;
	syncPromise = (async () => {
		const sub = auth.currentUserId;
		if (!sub) return;
		try {
			let user = await lookup(sub);
			if (!user) {
				const outcome = await runMutation(
					() =>
						register.mutate({
							input: {
								keycloakSub: sub,
								email: auth.currentUserEmail ?? '',
								firstName: auth.currentUserFirstName ?? '',
								lastName: auth.currentUserLastName ?? ''
							}
						}),
					(data) => data.register,
					'We could not set up your LinkOp profile.'
				);
				if (!outcome.ok) throw new Error(outcome.message);
				user = await lookup(sub);
			}
			session.user = user;
			session.error = user ? null : 'We could not set up your LinkOp profile.';
		} catch (err) {
			console.error('[Session] sync failed', err);
			session.error = resolveErrorMessage(
				err instanceof Error ? err : (err as { message?: string }),
				'We could not reach the LinkOp server.'
			);
		} finally {
			session.ready = true;
		}
	})();
	return syncPromise;
}

export function resetSession() {
	syncPromise = null;
	session.user = null;
	session.ready = false;
	session.error = null;
}
