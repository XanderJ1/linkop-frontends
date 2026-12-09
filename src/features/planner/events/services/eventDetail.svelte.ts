import { FetchEventStore } from '$houdini';
import { session } from '#stores/session.store.svelte.js';
import type { EventSummary } from './types';

export function createEventDetail() {
	const store = new FetchEventStore();

	let event = $state<EventSummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let requestVersion = 0;

	const isHost = $derived(!!event && !!session.user && event.creatorId === session.user.id);

	/** `silent` refreshes in place (e.g. after an edit) without showing the skeleton */
	async function load(id: string, { silent = false } = {}) {
		const version = ++requestVersion;
		if (!silent) {
			loading = true;
			event = null;
		}
		error = null;
		try {
			const result = await store.fetch({ variables: { id }, policy: 'NetworkOnly' });
			if (version !== requestVersion) return;
			if (result.errors?.length) throw new Error('Event details were not returned');
			const found = result.data?.eventById;
			event = (found?.success ? found.result : null) as EventSummary | null;
			if (!event) error = found?.message ?? "We couldn't load this event.";
		} catch (err) {
			console.error('[EventDetail] load failed', err);
			if (version === requestVersion) error = "We couldn't load this event.";
		} finally {
			if (version === requestVersion) loading = false;
		}
	}

	return {
		get event() {
			return event;
		},
		get isHost() {
			return isHost;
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
