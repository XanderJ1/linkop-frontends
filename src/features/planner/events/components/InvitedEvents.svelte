<script lang="ts">
	import { onMount } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Ticket01Icon } from '@hugeicons/core-free-icons';
	import { FetchInvitedEventsStore } from '$houdini';
	import EventList from './EventList.svelte';
	import type { EventSummary } from '../services/types';
	import { Button, EmptyState, PageHeader } from '#lib';

	const invitedStore = new FetchInvitedEventsStore();
	let loading = $state(true);
	let error = $state<string | null>(null);
	let active = false;
	let fetching = false;

	const events = $derived(($invitedStore.data?.invitedEvents?.nodes ?? []) as EventSummary[]);

	async function load() {
		if (!active || fetching) return;
		fetching = true;
		loading = true;
		error = null;
		try {
			const result = await invitedStore.fetch({ policy: 'NetworkOnly' });
			if (result.errors?.length || !result.data?.invitedEvents?.nodes)
				throw new Error('Invites were not returned');
		} catch {
			if (active) error = "Couldn't load your invites. Check your connection and try again.";
		} finally {
			if (active) loading = false;
			fetching = false;
		}
	}

	onMount(() => {
		active = true;
		void load();
		return () => {
			active = false;
		};
	});
</script>

<div class="space-y-6">
	<PageHeader title="Invites" description="Events other people want you at." />

	{#if error}
		<div role="alert" class="lk-card flex flex-wrap items-center justify-between gap-3 p-5">
			<p class="text-sm text-lk-red-600">{error}</p>
			<Button variant="secondary" onclick={() => void load()}>Try again</Button>
		</div>
	{/if}
	{#if !error || events.length}
		<EventList {events} {loading} showHost>
			{#snippet empty()}
				<EmptyState
					title="No invites yet"
					description="When someone adds you to their guest list, it'll show up here."
				>
					{#snippet icon()}
						<HugeiconsIcon icon={Ticket01Icon} size={26} color="currentColor" strokeWidth={1.8} />
					{/snippet}
					{#snippet actions()}
						<Button variant="secondary" href="/planner/events/create">Or host your own</Button>
					{/snippet}
				</EmptyState>
			{/snippet}
		</EventList>
	{/if}
</div>
