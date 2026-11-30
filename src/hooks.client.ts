import type { ClientInit, HandleClientError } from '@sveltejs/kit/hooks';
import { initAuth } from '#stores/auth.store.svelte.js';
import { isGuestInvitationLink } from './features/planner/events/services/guestInvitation';

export const init: ClientInit = async () => {
	if (isGuestInvitationLink(new URL(window.location.href))) return;
	await initAuth();
};

// SvelteKit shows "Internal Error" for any unexpected error. In development,
// surface the real message on the error page so problems are easy to spot.
export const handleError: HandleClientError = ({ kind, error }) => {
	console.error('[App] Unexpected error', error);
	if (import.meta.env.DEV && kind === 'unknown' && error instanceof Error) {
		return { message: error.message };
	}
};
