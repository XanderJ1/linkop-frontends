<script lang="ts">
	import { onMount } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Add01Icon, CalendarAdd01Icon } from '@hugeicons/core-free-icons';
	import { FetchMyEventsStore } from '$houdini';
	import EventList from './EventList.svelte';
	import type { EventSummary } from '../services/types';
	import { Button, EmptyState, PageHeader, SearchInput } from '#lib';

	const myEventsStore = new FetchMyEventsStore();
	let loading = $state(true);
	let search = $state('');
	let error = $state<string | null>(null);
	let active = false;
	let fetching = false;

	const events = $derived(($myEventsStore.data?.myEvents?.nodes ?? []) as EventSummary[]);

	async function load() {
		if (!active || fetching) return;
		fetching = true;
		loading = true;
		error = null;
		try {
			const result = await myEventsStore.fetch({ policy: 'NetworkOnly' });
			if (result.errors?.length || !result.data?.myEvents?.nodes)
				throw new Error('Events were not returned');
		} catch {
			if (active) error = "Couldn't load your events. Check your connection and try again.";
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
	<PageHeader title="Events">
		{#snippet actions()}
			{#if events.length > 0}
				<SearchInput bind:value={search} placeholder="Search events" />
			{/if}
			<Button variant="primary" href="/planner/events/create">
				<HugeiconsIcon icon={Add01Icon} size={16} color="currentColor" strokeWidth={2.4} />
				New event
			</Button>
		{/snippet}
	</PageHeader>

	{#if error}
		<div role="alert" class="lk-card flex flex-wrap items-center justify-between gap-3 p-5">
			<p class="text-sm text-lk-red-600">{error}</p>
			<Button variant="secondary" onclick={() => void load()}>Try again</Button>
		</div>
	{/if}
	{#if !error || events.length}
		<EventList {events} {loading} bind:search searchable={false}>
			{#snippet empty()}
				<EmptyState
					title="You haven't hosted anything yet"
					description="Meetups, parties, happy hours, formal meetings. Set one up in under a minute."
				>
					{#snippet icon()}
						<HugeiconsIcon
							icon={CalendarAdd01Icon}
							size={26}
							color="currentColor"
							strokeWidth={1.8}
						/>
					{/snippet}
					{#snippet actions()}
						<Button variant="primary" href="/planner/events/create">Host your first event</Button>
					{/snippet}
				</EmptyState>
			{/snippet}
		</EventList>
	{/if}
</div>
