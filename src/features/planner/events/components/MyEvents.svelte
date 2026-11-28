<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Add01Icon, CalendarAdd01Icon } from '@hugeicons/core-free-icons';
	import { FetchMyEventsStore } from '$houdini';
	import EventList from './EventList.svelte';
	import type { EventSummary } from '../services/types';
	import { Button, EmptyState, PageHeader, SearchInput } from '#lib';

	const myEventsStore = new FetchMyEventsStore();
	let loading = $state(true);
	let search = $state('');

	const events = $derived(($myEventsStore.data?.myEvents?.nodes ?? []) as EventSummary[]);

	onMount(async () => {
		try {
			await myEventsStore.fetch({ policy: 'NetworkOnly' });
		} catch {
			toast.error("Couldn't load your events");
		} finally {
			loading = false;
		}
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
</div>
