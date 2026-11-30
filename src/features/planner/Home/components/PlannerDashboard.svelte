<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Calendar03Icon,
		CalendarAdd01Icon,
		Clock01Icon,
		UserGroupIcon,
		Mail01Icon
	} from '@hugeicons/core-free-icons';
	import { FetchMyEventsStore, FetchInvitedEventsStore } from '$houdini';
	import DashboardHero from './DashboardHero.svelte';
	import NextEventCard from './NextEventCard.svelte';
	import { isUpcoming, type EventSummary } from '../../events/services/types';
	import { session } from '#stores/session.store.svelte.js';
	import { Button, EmptyState, FloatingCalendar, Skeleton, StatsCard } from '#lib';

	const WEEK_MS = 7 * 86_400_000;

	const myEventsStore = new FetchMyEventsStore();
	const invitedStore = new FetchInvitedEventsStore();

	let loading = $state(true);

	onMount(async () => {
		// One failing list shouldn't blank the whole page
		const results = await Promise.allSettled([
			myEventsStore.fetch({ policy: 'NetworkOnly' }),
			invitedStore.fetch({ policy: 'NetworkOnly' })
		]);
		if (results.some((result) => result.status === 'rejected')) {
			toast.error("Couldn't load all your events. Refresh to try again.");
		}
		loading = false;
	});

	const hosting = $derived(($myEventsStore.data?.myEvents?.nodes ?? []) as EventSummary[]);
	const invited = $derived(($invitedStore.data?.invitedEvents?.nodes ?? []) as EventSummary[]);

	const all = $derived(
		[
			...hosting.map((e) => ({ ...e, role: 'hosting' as const })),
			...invited.map((e) => ({ ...e, role: 'invited' as const }))
		].sort((a, b) => new Date(a.eventStartDate).getTime() - new Date(b.eventStartDate).getTime())
	);
	const upcoming = $derived(all.filter(isUpcoming));
	const next = $derived(upcoming[0]);
	// What a planner checks first: what's soon, what needs them, what they run, who hasn't answered
	const stats = $derived({
		thisWeek: upcoming.filter((e) => new Date(e.eventStartDate).getTime() - Date.now() < WEEK_MS)
			.length,
		needReply: invited.filter(
			(e) =>
				isUpcoming(e) &&
				e.guests.some((g) => g.userid === session.user?.id && g.status === 'PENDING')
		).length,
		hosting: hosting.filter(isUpcoming).length,
		awaiting: hosting
			.filter(isUpcoming)
			.reduce((sum, e) => sum + e.guests.filter((g) => g.status === 'PENDING').length, 0)
	});
</script>

<!-- Same width as the create event page. Data sections appear the moment the data arrives. -->
<div class="mx-auto max-w-205 space-y-8">
	<div class="animate-rise">
		<DashboardHero firstName={session.user?.firstname ?? ''} />
	</div>

	<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
		{#if loading}
			{#each Array(4) as _, i (i)}
				<Skeleton
					animation="pulse"
					delay={i * 100}
					variant="block"
					height="74px"
					rounded="var(--radius-2xl)"
				/>
			{/each}
		{:else}
			<div class="animate-rise">
				<StatsCard label="This week" value={stats.thisWeek}>
					{#snippet icon()}
						<HugeiconsIcon icon={Clock01Icon} size={22} color="currentColor" strokeWidth={1.6} />
					{/snippet}
				</StatsCard>
			</div>
			<div class="animate-rise">
				<StatsCard label="Unreplied invites" value={stats.needReply}>
					{#snippet icon()}
						<HugeiconsIcon icon={Mail01Icon} size={22} color="currentColor" strokeWidth={1.6} />
					{/snippet}
				</StatsCard>
			</div>
			<div class="animate-rise">
				<StatsCard label="Hosting" value={stats.hosting}>
					{#snippet icon()}
						<HugeiconsIcon icon={Calendar03Icon} size={22} color="currentColor" strokeWidth={1.6} />
					{/snippet}
				</StatsCard>
			</div>
			<div class="animate-rise">
				<StatsCard label="Awaiting RSVP" value={stats.awaiting}>
					{#snippet icon()}
						<HugeiconsIcon icon={UserGroupIcon} size={22} color="currentColor" strokeWidth={1.6} />
					{/snippet}
				</StatsCard>
			</div>
		{/if}
	</div>
	<!-- Extra room above sets Up next apart from the stats -->
	<section class="pt-6" aria-labelledby="upcoming-label">
		<h2 id="upcoming-label" class="mb-3 text-sm font-medium text-lk-black-500">Upcoming event</h2>
		{#if loading}
			<!-- Mirrors the Up next layout: the date on the left, the card on the right -->
			<div class="grid gap-3 md:grid-cols-[8rem_minmax(0,1fr)] md:gap-6">
				<div class="space-y-2.5 md:py-2">
					<Skeleton animation="pulse" delay={120} width="36px" height="12px" rounded="999px" />
					<Skeleton
						animation="pulse"
						delay={120}
						width="56px"
						height="36px"
						rounded="var(--radius-md)"
					/>
					<Skeleton animation="pulse" delay={120} width="72px" height="12px" rounded="999px" />
				</div>
				<Skeleton
					animation="pulse"
					delay={200}
					variant="block"
					height="220px"
					rounded="var(--radius-4xl)"
				/>
			</div>
		{:else}
			{#if next}
				<div class="animate-rise">
					<NextEventCard event={next} />
				</div>
			{:else}
				<div class="lk-card animate-rise">
					<EmptyState
						title="Nothing on the calendar"
						description="Host something or wait for an invite. Your next event shows up here."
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
							<Button href="/planner/events/create">Create an event</Button>
						{/snippet}
					</EmptyState>
				</div>
			{/if}
		{/if}
	</section>

	<!-- Room for the floating calendar, so it never covers the content above -->
	<div class="h-[30vh]" aria-hidden="true"></div>
</div>

<!-- Rises only once the page has its data -->
<FloatingCalendar events={all} ready={!loading} />
