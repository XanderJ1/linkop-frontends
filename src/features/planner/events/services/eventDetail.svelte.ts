import { FetchEventStore, FetchEventRelationsStore, FetchUserByIdStore } from '$houdini';
import { session } from '#stores/session.store.svelte.js';
import type { EventSummary, PersonSummary } from './types';

export function createEventDetail() {
	const store = new FetchEventStore();
	const relationsStore = new FetchEventRelationsStore();
	const hostStore = new FetchUserByIdStore();

	let event = $state<EventSummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function findHost(id: string) {
		try {
			const result = await hostStore.fetch({ variables: { id }, policy: 'CacheOrNetwork' });
			return (result.data?.fetchUsers?.nodes?.[0] as PersonSummary | undefined) ?? undefined;
		} catch {
			return undefined;
		}
	}

	const isHost = $derived(!!event && !!session.user && event.creatorId === session.user.id);

	/** `silent` refreshes in place (e.g. after an edit) without showing the skeleton */
	async function load(id: string, { silent = false } = {}) {
		if (!silent) {
			loading = true;
			event = null;
		}
		error = null;
		try {
			const relations = await relationsStore.fetch({ variables: { id }, policy: 'NetworkOnly' });
			let loaded = (relations.data?.hosting?.nodes?.[0] ?? relations.data?.invited?.nodes?.[0]) as
				EventSummary | undefined;
			if (!loaded) {
				// Visitors discovering a public event are not on either personal list yet.
				const result = await store.fetch({ variables: { id }, policy: 'NetworkOnly' });
				const found = result.data?.eventById;
				loaded = (found?.success ? found.result : undefined) as EventSummary | undefined;
				if (!loaded) error = found?.message ?? "We couldn't load this event.";
			}
			event = loaded
				? { ...loaded, creator: loaded.creator ?? (await findHost(loaded.creatorId)) }
				: null;
		} catch (err) {
			console.error('[EventDetail] load failed', err);
			error = "We couldn't load this event.";
		} finally {
			loading = false;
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
