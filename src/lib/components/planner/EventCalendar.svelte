<script lang="ts" module>
	export interface CalendarEvent {
		id: string;
		eventName: string;
		eventStartDate: string;
		locationName?: string;
		category?: string;
		role?: 'hosting' | 'invited';
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		ArrowLeft01Icon,
		ArrowRight01Icon,
		FilterHorizontalIcon,
		Location01Icon,
		Search01Icon,
		Tick02Icon
	} from '@hugeicons/core-free-icons';
	import SearchInput from '../general/SearchInput.svelte';
	import Tabs from '../general/Tabs.svelte';

	interface Props {
		events: CalendarEvent[];
		/** Extra header controls, e.g. a close button */
		actions?: Snippet;
	}

	let { events, actions }: Props = $props();

	type View = 'month' | 'week' | 'day';

	const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
	const MAX_CHIPS = 2;

	// Chip colors per category; past events fade to gray
	const CATEGORIES: { id: string; label: string; chip: string }[] = [
		{
			id: 'ENTERTAINMENT',
			label: 'Party',
			chip: 'bg-lk-red-600 text-lk-white dark:text-lk-black-900'
		},
		{
			id: 'HAPPY_HOUR',
			label: 'Happy hour',
			chip: 'bg-lk-red-400 text-lk-white dark:text-lk-black-900'
		},
		{ id: 'MEETING', label: 'Meeting', chip: 'bg-lk-black-900 text-lk-white' },
		{ id: 'OTHER', label: 'Meetup', chip: 'bg-lk-black-600 text-lk-white' }
	];
	const PAST_CHIP = 'bg-lk-black-50 text-lk-black-400';

	const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
	const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
	// Weeks start on Monday
	const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
	const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
	const time = (iso: string) =>
		new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
	const longDate = (d: Date) =>
		d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

	const today = startOfDay(new Date());

	let view = $state<View>('month');
	let cursor = $state(today);
	let searchOpen = $state(false);
	let query = $state('');
	let filterOpen = $state(false);
	let filterEl = $state<HTMLDivElement>();
	let hiddenCategories = $state<string[]>([]);
	let hiddenRoles = $state<string[]>([]);

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return events.filter(
			(e) =>
				!hiddenCategories.includes(e.category ?? 'OTHER') &&
				!(e.role && hiddenRoles.includes(e.role)) &&
				(!q || `${e.eventName} ${e.locationName ?? ''}`.toLowerCase().includes(q))
		);
	});

	const byDay = $derived.by(() => {
		const map: Record<string, CalendarEvent[]> = {};
		for (const e of [...filtered].sort((a, b) =>
			a.eventStartDate.localeCompare(b.eventStartDate)
		)) {
			const key = new Date(e.eventStartDate).toDateString();
			(map[key] ??= []).push(e);
		}
		return map;
	});
	const eventsOn = (d: Date) => byDay[d.toDateString()] ?? [];

	const weeks = $derived.by(() => {
		const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
		const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
		const rows: Date[][] = [];
		for (let d = startOfWeek(first); d <= last; d = addDays(d, 7)) {
			rows.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)));
		}
		return rows;
	});
	const weekDays = $derived(Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i)));

	const title = $derived(
		view === 'day'
			? cursor.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
			: `${cursor.toLocaleDateString('en-US', { month: 'long' })}, ${cursor.getFullYear()}`
	);
	const subtitle = $derived(
		view === 'month'
			? `${longDate(new Date(cursor.getFullYear(), cursor.getMonth(), 1))} - ${longDate(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0))}`
			: view === 'week'
				? `${longDate(weekDays[0])} - ${longDate(weekDays[6])}`
				: longDate(cursor)
	);

	function shift(dir: 1 | -1) {
		cursor =
			view === 'month'
				? new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1)
				: addDays(cursor, view === 'week' ? 7 * dir : dir);
	}

	function openDay(d: Date) {
		cursor = d;
		view = 'day';
	}

	const chipClass = (e: CalendarEvent) =>
		new Date(e.eventStartDate) < new Date()
			? PAST_CHIP
			: (CATEGORIES.find((c) => c.id === e.category)?.chip ?? CATEGORIES[3].chip);

	function toggle(list: string[], id: string) {
		return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
	}

	function closeFilterOnOutside(event: MouseEvent) {
		if (filterOpen && !filterEl?.contains(event.target as Node)) filterOpen = false;
	}
</script>

<svelte:window onclick={closeFilterOnOutside} />

{#snippet chip(e: CalendarEvent)}
	<a
		href="/planner/events/{e.id}"
		title={e.eventName}
		class="pointer-events-auto relative flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] leading-none font-medium transition-opacity hover:opacity-85 {chipClass(
			e
		)}"
	>
		<span class="shrink-0 font-mono opacity-75">{time(e.eventStartDate)}</span>
		<span class="truncate">{e.eventName}</span>
	</a>
{/snippet}

<div class="flex h-full flex-col">
	<!-- Header -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-3 sm:gap-5">
			<div class="min-w-0">
				<h2 class="text-xl font-semibold text-lk-black-900">{title}</h2>
				<p class="text-xs text-lk-black-400">{subtitle}</p>
			</div>
			<div class="flex items-center gap-2">
				<button
					type="button"
					onclick={() => (cursor = today)}
					class="h-9 cursor-pointer rounded-full border border-lk-black-100 px-4 text-sm font-medium text-lk-black-700 transition-colors hover:bg-lk-black-50 dark:border-lk-black-900/15"
				>
					Today
				</button>
				<button
					type="button"
					onclick={() => shift(-1)}
					aria-label="Previous"
					class="grid size-9 cursor-pointer place-items-center rounded-full border border-lk-black-100 text-lk-black-500 transition-colors hover:bg-lk-black-50 hover:text-lk-black-900 dark:border-lk-black-900/15"
				>
					<HugeiconsIcon icon={ArrowLeft01Icon} size={16} color="currentColor" strokeWidth={2} />
				</button>
				<button
					type="button"
					onclick={() => shift(1)}
					aria-label="Next"
					class="grid size-9 cursor-pointer place-items-center rounded-full border border-lk-black-100 text-lk-black-500 transition-colors hover:bg-lk-black-50 hover:text-lk-black-900 dark:border-lk-black-900/15"
				>
					<HugeiconsIcon icon={ArrowRight01Icon} size={16} color="currentColor" strokeWidth={2} />
				</button>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			{#if searchOpen}
				<SearchInput bind:value={query} placeholder="Search events" />
			{:else}
				<button
					type="button"
					onclick={() => (searchOpen = true)}
					aria-label="Search events"
					class="grid size-9 cursor-pointer place-items-center rounded-full border border-lk-black-100 text-lk-black-500 transition-colors hover:bg-lk-black-50 hover:text-lk-black-900 dark:border-lk-black-900/15"
				>
					<HugeiconsIcon icon={Search01Icon} size={16} color="currentColor" strokeWidth={2} />
				</button>
			{/if}

			<div class="relative" bind:this={filterEl}>
				<button
					type="button"
					onclick={() => (filterOpen = !filterOpen)}
					aria-expanded={filterOpen}
					class="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors
						{hiddenCategories.length || hiddenRoles.length
						? 'border-lk-black-900 text-lk-black-900'
						: 'border-lk-black-100 text-lk-black-700 hover:bg-lk-black-50 dark:border-lk-black-900/15'}"
				>
					<HugeiconsIcon
						icon={FilterHorizontalIcon}
						size={15}
						color="currentColor"
						strokeWidth={2}
					/>
					Filter
				</button>
				{#if filterOpen}
					<div
						class="absolute top-full right-0 z-20 mt-2 w-56 rounded-xl border border-lk-black-100 bg-lk-white p-2 shadow-card-hover dark:border-lk-black-900/15"
					>
						<p class="lk-eyebrow px-2 pt-1 pb-1.5">Category</p>
						{#each CATEGORIES as c (c.id)}
							{@const on = !hiddenCategories.includes(c.id)}
							<button
								type="button"
								onclick={() => (hiddenCategories = toggle(hiddenCategories, c.id))}
								class="flex w-full cursor-pointer items-center gap-2.5 rounded-[0.625rem] px-2 py-2 text-sm text-lk-black-700 hover:bg-lk-black-50"
							>
								<span class="size-2.5 rounded-full {c.chip}"></span>
								<span class="flex-1 text-left">{c.label}</span>
								{#if on}
									<HugeiconsIcon
										icon={Tick02Icon}
										size={14}
										color="currentColor"
										strokeWidth={2.4}
									/>
								{/if}
							</button>
						{/each}
						<p class="lk-eyebrow px-2 pt-3 pb-1.5">Role</p>
						{#each [{ id: 'hosting', label: 'Hosting' }, { id: 'invited', label: 'Invited' }] as r (r.id)}
							{@const on = !hiddenRoles.includes(r.id)}
							<button
								type="button"
								onclick={() => (hiddenRoles = toggle(hiddenRoles, r.id))}
								class="flex w-full cursor-pointer items-center justify-between rounded-[0.625rem] px-2 py-2 text-sm text-lk-black-700 hover:bg-lk-black-50"
							>
								{r.label}
								{#if on}
									<HugeiconsIcon
										icon={Tick02Icon}
										size={14}
										color="currentColor"
										strokeWidth={2.4}
									/>
								{/if}
							</button>
						{/each}
					</div>
				{/if}
			</div>

			<Tabs
				tabs={[
					{ id: 'month', label: 'Monthly' },
					{ id: 'week', label: 'Weekly' },
					{ id: 'day', label: 'Daily' }
				]}
				bind:activeTab={view}
			/>

			{@render actions?.()}
		</div>
	</div>

	<!-- Body -->
	<div class="mt-5 min-h-0 flex-1">
		{#if view === 'day'}
			{@const dayEvents = eventsOn(cursor)}
			<div
				data-scroll
				class="h-full overflow-y-auto rounded-xl border border-lk-black-100 dark:border-lk-black-900/15"
			>
				{#if dayEvents.length === 0}
					<p class="py-16 text-center text-sm text-lk-black-400">Nothing planned for this day.</p>
				{:else}
					<ul class="divide-y divide-lk-black-100 dark:divide-lk-black-900/15">
						{#each dayEvents as e (e.id)}
							<li>
								<a
									href="/planner/events/{e.id}"
									class="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-lk-black-50"
								>
									<span class="w-12 shrink-0 font-mono text-sm text-lk-black-500">
										{time(e.eventStartDate)}
									</span>
									<span class="h-8 w-1 shrink-0 rounded-full {chipClass(e)}"></span>
									<span class="min-w-0 flex-1">
										<span class="block truncate text-sm font-medium text-lk-black-900">
											{e.eventName}
										</span>
										{#if e.locationName}
											<span class="flex items-center gap-1 truncate text-xs text-lk-black-400">
												<HugeiconsIcon
													icon={Location01Icon}
													size={12}
													color="currentColor"
													strokeWidth={2}
												/>
												{e.locationName}
											</span>
										{/if}
									</span>
									{#if e.role}
										<span class="shrink-0 text-xs text-lk-black-400">
											{e.role === 'hosting' ? 'Hosting' : 'Invited'}
										</span>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		{:else}
			{@const rows = view === 'month' ? weeks : [weekDays]}
			<!-- 1px gaps over a gray fill draw the grid lines -->
			<div
				class="flex h-full flex-col overflow-hidden rounded-xl border border-lk-black-100 bg-lk-black-100 dark:border-lk-black-900/7 dark:bg-lk-black-900/8"
			>
				<div class="grid grid-cols-7 gap-px">
					{#each WEEKDAYS as day, i (day)}
						<div class="bg-lk-black-50 py-2.5 text-center text-xs font-medium text-lk-black-900">
							{day}
							{#if view === 'week'}
								<span class="ml-1 text-lk-black-900">{weekDays[i].getDate()}</span>
							{/if}
						</div>
					{/each}
				</div>
				<div
					class="grid flex-1 grid-cols-7 gap-px pt-px"
					style:grid-template-rows="repeat({rows.length}, minmax({view === 'week'
						? '16rem'
						: '6.5rem'}, 1fr))"
				>
					{#each rows.flat() as day (day.toDateString())}
						{@const dayEvents = eventsOn(day)}
						{@const inMonth = view === 'week' || day.getMonth() === cursor.getMonth()}
						{@const limit = view === 'week' ? dayEvents.length : MAX_CHIPS}
						{@const hasEvents = dayEvents.length > 0}
						{@const numberClass = sameDay(day, today)
							? 'bg-lk-red-600 font-medium text-lk-white dark:text-lk-black-900'
							: inMonth
								? 'text-lk-black-900'
								: 'text-lk-black-300'}
						<div
							class="relative flex min-w-0 flex-col p-2 transition-colors
								{inMonth ? 'bg-lk-white' : 'bg-lk-white/70'}
								{hasEvents ? 'hover:bg-lk-black-50' : ''}"
						>
							{#if hasEvents}
								<!-- The whole box opens the day; chips sit above it and open their own event -->
								<button
									type="button"
									onclick={() => openDay(day)}
									aria-label="Open {longDate(day)}, {dayEvents.length} {dayEvents.length === 1
										? 'event'
										: 'events'}"
									class="absolute inset-0 cursor-pointer"
								></button>
								<span
									class="pointer-events-none relative grid size-6 place-items-center rounded-full text-sm {numberClass}"
								>
									{day.getDate()}
								</span>
							{:else}
								<button
									type="button"
									onclick={() => openDay(day)}
									aria-label="Open {longDate(day)}"
									class="grid size-6 cursor-pointer place-items-center rounded-full text-sm transition-colors hover:bg-lk-black-50 {numberClass}"
								>
									{day.getDate()}
								</button>
							{/if}
							<div class="pointer-events-none relative mt-auto space-y-1 pt-1.5">
								{#each dayEvents.slice(0, limit) as e (e.id)}
									{@render chip(e)}
								{/each}
								{#if dayEvents.length > limit}
									<span
										class="block rounded-md border border-lk-black-100 bg-lk-white px-1.5 py-1 text-[11px] text-lk-black-500 dark:border-lk-black-900/15"
									>
										+{dayEvents.length - limit} more
									</span>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</div>
</div>
