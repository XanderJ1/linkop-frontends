import { FetchEventPublicStore } from '$houdini';
import type { EventSummary } from './types';
import { auth } from '#stores/auth.store.svelte.js';
import { syncSession } from '#stores/session.store.svelte.js';
import { createEventDetail } from './eventDetail.svelte';

/** Loads an event for the public register/accept pages without sending a token */
export function createPublicEvent() {
	const store = new FetchEventPublicStore();
	const personal = createEventDetail();

	let event = $state<EventSummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load(id: string, { silent = false } = {}) {
		if (!silent) {
			loading = true;
			event = null;
		}
		error = null;
		try {
			if (auth.isAuthenticated) {
				await syncSession();
				await personal.load(id, { silent });
				event = personal.event;
				error = personal.error;
				return;
			}
			const result = await store.fetch({
				variables: { id },
				policy: 'NetworkOnly',
				metadata: { public: true }
			});
			const found = result.data?.eventById;
			// A failing field inside the event nulls the whole result while the message still says success
			if (result.errors?.length) console.error('[PublicEvent] eventById errors', result.errors);
			event = found?.success ? (found.result as EventSummary | null) : null;
			if (!event && found?.message) error = found.message;
		} catch (err) {
			console.error('[PublicEvent] load failed', err);
			error = "We couldn't load this event.";
		} finally {
			loading = false;
		}
	}

	return {
		get event() {
			return event;
		},
		get loading() {
			return loading;
		},
		get error() {
			return error;
		},
		load
	};
}
