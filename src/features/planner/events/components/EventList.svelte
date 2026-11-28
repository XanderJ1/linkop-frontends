<script lang="ts">
	import type { Snippet } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { GridViewIcon, ListViewIcon } from '@hugeicons/core-free-icons';
	import EventGridCard from './EventGridCard.svelte';
	import EventListSkeleton from './EventListSkeleton.svelte';
	import EventTimeline from './EventTimeline.svelte';
	import { CATEGORY_VIBES, type EventCategory } from '../services/categories';
	import { isUpcoming, type EventSummary } from '../services/types';
	import { SearchInput, Skeleton, Tabs } from '#lib';

	interface Props {
		events: (EventSummary & { role?: 'hosting' | 'invited' })[];
		loading: boolean;
		showHost?: boolean;
		/** Bind this to render the search box elsewhere, e.g. in the page header */
		search?: string;
		searchable?: boolean;
		/** Rendered when there are no events at all */
		empty: Snippet;
	}

	let {
		events,
		loading,
		showHost = false,
		search = $bindable(''),
		searchable = true,
		empty
	}: Props = $props();

	const VIEW_KEY = 'lk-events-view';

	let activeTab = $state('upcoming');
	let category = $state<EventCategory | 'ALL'>('ALL');
	let view = $state<'grid' | 'list'>(readView());

	function readView(): 'grid' | 'list' {
		try {
			return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
		} catch {
			return 'grid';
		}
	}

	function setView(next: 'grid' | 'list') {
		view = next;
		try {
			localStorage.setItem(VIEW_KEY, next);
		} catch {
			// Storage can be unavailable (private mode); the choice just won't persist
		}
	}

	const upcoming = $derived(events.filter(isUpcoming));
	const past = $derived(events.filter((e) => !isUpcoming(e)).reverse());
	const tabEvents = $derived(activeTab === 'upcoming' ? upcoming : past);

	// Only offer categories that actually appear in this tab
	const categories = $derived(
		(Object.keys(CATEGORY_VIBES) as EventCategory[]).filter((c) =>
			tabEvents.some((e) => e.category === c)
		)
	);

	const visible = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return tabEvents.filter(
			(e) =>
				(category === 'ALL' || e.category === category) &&
				(!q || `${e.eventName} ${e.locationName} ${e.eventDescription}`.toLowerCase().includes(q))
		);
	});

	$effect(() => {
		if (category !== 'ALL' && !categories.includes(category)) category = 'ALL';
	});
</script>

{#if loading}
	{#if view === 'grid'}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<!-- The card's frame with an inset cover and the detail lines, pulsing in turn -->
			{#each Array(3) as _, i (i)}
				{@const delay = i * 120}
				<div
					class="rounded-3xl border-2 border-lk-white bg-lk-white p-2 dark:border-transparent dark:bg-lk-white"
				>
					<Skeleton
						animation="pulse"
						{delay}
						variant="block"
						height="auto"
						rounded="var(--radius-2xl)"
						class="aspect-[5/4]"
					/>
					<div class="space-y-2.5 px-3 pt-4 pb-2">
						<Skeleton animation="pulse" {delay} width="45%" height="12px" rounded="999px" />
						<Skeleton animation="pulse" {delay} width="75%" height="18px" rounded="999px" />
						<div class="flex items-end justify-between pt-1">
							<Skeleton animation="pulse" {delay} width="40%" height="12px" rounded="999px" />
							<Skeleton animation="pulse" {delay} width="56px" height="24px" rounded="999px" />
						</div>
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<EventListSkeleton />
	{/if}
{:else if events.length === 0}
	{@render empty()}
{:else}
	<div class="mb-8 space-y-3">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<Tabs
				tabs={[
					{ id: 'upcoming', label: 'Upcoming' },
					{ id: 'past', label: 'Past' }
				]}
				bind:activeTab
				counts={{ upcoming: upcoming.length, past: past.length }}
			/>
			<div class="flex flex-1 items-center justify-end gap-2">
				{#if searchable}
					<SearchInput bind:value={search} placeholder="Search events" />
				{/if}
				<div
					class="flex shrink-0 rounded-full border border-lk-black-200 p-0.5"
					role="group"
					aria-label="View"
				>
					{#each [{ id: 'grid', icon: GridViewIcon, label: 'Grid view' }, { id: 'list', icon: ListViewIcon, label: 'List view' }] as option (option.id)}
						<button
							type="button"
							onclick={() => setView(option.id as 'grid' | 'list')}
							aria-label={option.label}
							aria-pressed={view === option.id}
							class="cursor-pointer rounded-full p-1.5 transition-colors
								{view === option.id
								? 'bg-lk-black-900 text-lk-white'
								: 'text-lk-black-400 hover:text-lk-black-900'}"
						>
							<HugeiconsIcon icon={option.icon} size={16} color="currentColor" strokeWidth={2} />
						</button>
					{/each}
				</div>
			</div>
		</div>

		{#if categories.length > 1}
			<div class="flex flex-wrap gap-1.5">
				{#each ['ALL', ...categories] as id (id)}
					{@const active = category === id}
					<button
						type="button"
						onclick={() => (category = id as EventCategory | 'ALL')}
						aria-pressed={active}
						class="cursor-pointer rounded-full border px-3 py-1 text-[13px] font-medium transition-colors
							{active
							? 'border-lk-black-900 bg-lk-black-900 text-lk-white'
							: 'border-lk-black-200 bg-lk-white text-lk-black-500 hover:border-lk-black-400 hover:text-lk-black-900'}"
					>
						{id === 'ALL' ? 'All' : CATEGORY_VIBES[id as EventCategory].label}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	{#if visible.length === 0}
		<p class="py-14 text-center text-sm text-lk-black-400">
			{search
				? `Nothing matches "${search}".`
				: activeTab === 'upcoming'
					? 'Nothing coming up. Time to plan something?'
					: 'No past events yet.'}
		</p>
	{:else if view === 'grid'}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each visible as event, i (event.id)}
				<EventGridCard {event} {showHost} index={i} />
			{/each}
		</div>
	{:else}
		<EventTimeline events={visible} {showHost} />
	{/if}
{/if}
