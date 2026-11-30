<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		ArrowLeft02Icon,
		ArrowRight01Icon,
		ArrowUpRight01Icon
	} from '@hugeicons/core-free-icons';
	import { FetchEventRemindersStore } from '$houdini';
	import { session } from '#stores/session.store.svelte.js';
	import EditEventPanel from './edit/EditEventPanel.svelte';
	import ManageGuestsModal from './manage/ManageGuestsModal.svelte';
	import ManageOverview from './manage/ManageOverview.svelte';
	import ManageGuests from './manage/ManageGuests.svelte';
	import ManageUpdates from './manage/ManageUpdates.svelte';
	import ManageInsights from './manage/ManageInsights.svelte';
	import ManageMore from './manage/ManageMore.svelte';
	import { createEventDetail } from '../services/eventDetail.svelte';
	import { guestEmail, type ManageTab } from '../services/types';
	import { Button, EmptyState, Skeleton, Tabs } from '#lib';

	interface Props {
		eventId: string;
	}

	let { eventId }: Props = $props();

	const detail = createEventDetail();
	const remindersStore = new FetchEventRemindersStore();

	const TABS: { id: ManageTab; label: string }[] = [
		{ id: 'overview', label: 'Overview' },
		{ id: 'guests', label: 'Guests' },
		{ id: 'updates', label: 'Updates' },
		{ id: 'insights', label: 'Insights' },
		{ id: 'more', label: 'More' }
	];

	// The tab lives in `?tab=` so a reload or a shared link lands on the same one
	const fromUrl = page.url.searchParams.get('tab');
	let tab = $state<ManageTab>(
		TABS.some((t) => t.id === fromUrl) ? (fromUrl as ManageTab) : 'overview'
	);

	$effect(() => {
		const url = new URL(page.url.href);
		if (tab === 'overview') url.searchParams.delete('tab');
		else url.searchParams.set('tab', tab);
		url.searchParams.delete('edit');
		if (url.href !== page.url.href) replaceState(url, {});
	});

	let editOpen = $state(page.url.searchParams.has('edit'));
	let guestsOpen = $state(false);
	let addingReminder = $state(false);
	let addingUpdate = $state(false);

	$effect(() => {
		detail.load(eventId);
		if (session.user) {
			remindersStore
				.fetch({ variables: { eventId, userId: session.user.id }, policy: 'CacheOrNetwork' })
				.catch(() => {});
		}
	});

	const event = $derived(detail.event);
	const remindersCount = $derived($remindersStore.data?.reminders?.nodes?.length ?? 0);

	// Only hosts manage; guests who land here go to the event page
	$effect(() => {
		if (!detail.loading && event && !detail.isHost) {
			goto(`/planner/events/${eventId}`, { replaceState: true });
		}
	});

	function openTab(next: ManageTab) {
		tab = next;
		if (next === 'updates') addingReminder = true;
		scrollTo({ top: 0, behavior: 'smooth' });
	}

	function openUpdate() {
		tab = 'updates';
		addingReminder = false;
		addingUpdate = true;
		scrollTo({ top: 0, behavior: 'smooth' });
	}
</script>

<svelte:head><title>Manage {event?.eventName ?? 'event'} · LinkOp</title></svelte:head>

{#if detail.loading}
	<div class="space-y-6">
		<div class="space-y-3">
			<Skeleton animation="pulse" width="80px" height="12px" rounded="999px" />
			<Skeleton animation="pulse" delay={80} width="55%" height="34px" rounded="999px" />
			<Skeleton animation="pulse" delay={140} width="340px" height="38px" rounded="999px" />
		</div>
		<div class="grid gap-3 sm:grid-cols-3">
			{#each Array(3) as _, i (i)}
				<Skeleton
					animation="pulse"
					delay={200 + i * 60}
					variant="block"
					height="66px"
					rounded="var(--radius-2xl)"
				/>
			{/each}
		</div>
		<Skeleton
			animation="pulse"
			delay={380}
			variant="block"
			height="320px"
			rounded="var(--radius-2xl)"
		/>
	</div>
{:else if !event || !detail.isHost}
	{#if !event}
		<EmptyState
			title="We can't find this event"
			description={detail.error ?? "It may have been removed, or you're not hosting it."}
		>
			{#snippet actions()}
				<Button variant="secondary" href="/planner/events">
					<HugeiconsIcon icon={ArrowLeft02Icon} size={15} color="currentColor" strokeWidth={2} />
					Back to events
				</Button>
			{/snippet}
		</EmptyState>
	{/if}
{:else}
	<div class="animate-rise space-y-7">
		<header class="space-y-4">
			<nav class="flex items-center gap-1 text-sm text-lk-black-400" aria-label="Breadcrumb">
				<a href="/planner/events" class="transition-colors hover:text-lk-black-900">Events</a>
				<HugeiconsIcon icon={ArrowRight01Icon} size={13} color="currentColor" strokeWidth={2} />
				<span class="text-lk-black-600">Manage</span>
			</nav>
			<div class="flex flex-wrap items-start justify-between gap-3">
				<h1
					class="min-w-0 text-[2rem] leading-tight font-semibold tracking-tight text-lk-black-900"
				>
					{event.eventName}
				</h1>
				<a
					href="/planner/events/{event.id}"
					class="group flex shrink-0 items-center gap-1.5 rounded-full bg-lk-black-900/6 px-3.5 py-2 text-sm font-medium text-lk-black-900 transition-colors hover:bg-lk-black-900/10"
				>
					Event page
					<span
						class="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
					>
						<HugeiconsIcon
							icon={ArrowUpRight01Icon}
							size={14}
							color="currentColor"
							strokeWidth={2}
						/>
					</span>
				</a>
			</div>
			<div class="-mx-1 overflow-x-auto px-1 pb-1">
				<Tabs tabs={TABS} bind:activeTab={tab} counts={{ guests: event.guests.length }} />
			</div>
		</header>

		{#key tab}
			<div class="animate-rise">
				{#if tab === 'overview'}
					<ManageOverview
						{event}
						{remindersCount}
						oninvite={() => (guestsOpen = true)}
						onedit={() => (editOpen = true)}
						onsendupdate={openUpdate}
						ontab={openTab}
					/>
				{:else if tab === 'guests'}
					<ManageGuests
						{event}
						oninvite={() => (guestsOpen = true)}
						onchange={() => detail.load(eventId, { silent: true })}
					/>
				{:else if tab === 'updates'}
					<ManageUpdates {event} bind:addingReminder bind:addingUpdate />
				{:else if tab === 'insights'}
					<ManageInsights {event} />
				{:else}
					<ManageMore {event} onedit={() => (editOpen = true)} onguests={() => openTab('guests')} />
				{/if}
			</div>
		{/key}
	</div>

	<EditEventPanel
		bind:open={editOpen}
		{event}
		onsaved={() => detail.load(eventId, { silent: true })}
	/>
	<ManageGuestsModal
		open={guestsOpen}
		eventId={event.id}
		hostId={event.creatorId}
		currentGuestIds={event.guests.map((g) => g.userid).filter((id): id is string => !!id)}
		currentGuestEmails={event.guests.map(guestEmail).filter(Boolean)}
		onclose={() => (guestsOpen = false)}
		onsaved={() => detail.load(eventId, { silent: true })}
	/>
{/if}
