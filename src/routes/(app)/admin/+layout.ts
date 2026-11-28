import { redirect } from '@sveltejs/kit';
import { auth } from '#stores/auth.store.svelte.js';

// Signed-out users are handled by the (app) layout; signed-in non-admins go back to the planner.
export const load = () => {
	if (auth.isAuthenticated && auth.userRole !== 'ADMIN') redirect(307, '/planner');
};
