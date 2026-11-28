<script lang="ts">
	import { tick } from 'svelte';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
	import Modal from './Modal.svelte';
	import { toDatetimeLocalValue } from '../../helpers/datetime';

	interface Props {
		/** `YYYY-MM-DDTHH:mm`, the same shape as <input type="datetime-local"> */
		value: string;
		/** Earliest allowed moment, same shape */
		min?: string;
		label: string;
		id?: string;
		readonly?: boolean;
		invalid?: boolean;
		/** Light text for the trigger on dark backdrops */
		dark?: boolean;
		onchange?: (value: string) => void;
	}

	let {
		value = $bindable(),
		min,
		label,
		id,
		readonly = false,
		invalid = false,
		dark = false,
		onchange
	}: Props = $props();

	const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
	const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
	const MINUTES = Array.from({ length: 60 }, (_, i) => i);
	const pad = (n: number) => String(n).padStart(2, '0');

	const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
	const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
	const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
	const at = (day: Date, hours: number, minutes: number) =>
		new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes);
	const fullText = (d: Date) =>
		`${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} at ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;

	const today = startOfDay(new Date());
	const selected = $derived(value ? new Date(value) : null);
	const minDate = $derived(min ? new Date(min) : null);

	let open = $state(false);
	// Changes stay in the draft until Done, so Cancel leaves the value untouched
	let draft = $state(new Date());
	let month = $state(new Date(today.getFullYear(), today.getMonth(), 1));
	let error = $state<string | null>(null);
	let timeEl = $state<HTMLDivElement>();

	const hour12 = $derived(((draft.getHours() + 11) % 12) + 1);
	const period = $derived<'AM' | 'PM'>(draft.getHours() < 12 ? 'AM' : 'PM');

	const weeks = $derived.by(() => {
		const first = new Date(month.getFullYear(), month.getMonth(), 1);
		const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
		const rows: Date[][] = [];
		for (let d = addDays(first, -((first.getDay() + 6) % 7)); d <= last; d = addDays(d, 7)) {
			rows.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)));
		}
		return rows;
	});

	const dayDisabled = (d: Date) => !!minDate && addDays(d, 1) <= minDate;

	// Empty fields start on the next whole hour after `min`, or 9:00 AM today
	function startingPoint(): Date {
		if (selected) return selected;
		// Hour 24 rolls over to the next day on its own
		if (minDate) return at(minDate, minDate.getHours() + 1, 0);
		return at(today, 9, 0);
	}

	async function openPicker() {
		if (readonly) return;
		draft = startingPoint();
		daysHeight = 0;
		month = new Date(draft.getFullYear(), draft.getMonth(), 1);
		error = null;
		open = true;
		await tick();
		// Center each column on its current value
		timeEl?.querySelectorAll<HTMLElement>('[data-column]').forEach((column) => {
			const current = column.querySelector<HTMLElement>('[aria-pressed="true"]');
			if (current) {
				column.scrollTop = current.offsetTop - column.clientHeight / 2 + current.clientHeight / 2;
			}
		});
	}

	// 1 = forward, -1 = back; sets which way the next month slides in
	let direction = $state(1);
	let daysHeight = $state(0);

	function shiftMonth(step: 1 | -1) {
		direction = step;
		month = new Date(month.getFullYear(), month.getMonth() + step, 1);
	}

	function pickDay(day: Date) {
		draft = at(day, draft.getHours(), draft.getMinutes());
		error = null;
	}

	function setHour(h: number) {
		draft = at(draft, (h % 12) + (period === 'PM' ? 12 : 0), draft.getMinutes());
		error = null;
	}

	function setMinute(m: number) {
		draft = at(draft, draft.getHours(), m);
		error = null;
	}

	function setPeriod(p: 'AM' | 'PM') {
		if (p === period) return;
		draft = at(draft, (draft.getHours() + 12) % 24, draft.getMinutes());
		error = null;
	}

	function confirm() {
		if (minDate && draft < minDate) {
			error = `Pick a time after ${fullText(minDate)}.`;
			return;
		}
		value = toDatetimeLocalValue(draft);
		onchange?.(value);
		open = false;
	}

	const ui = $derived(
		dark
			? {
					trigger: 'bg-lk-white/10 text-lk-white hover:bg-lk-white/15',
					placeholder: 'text-lk-white/65',
					divider: 'border-lk-white/15',
					heading: 'text-lk-white',
					nav: 'text-lk-white/75 hover:bg-lk-white/10 hover:text-lk-white',
					muted: 'text-lk-white/60',
					day: 'text-lk-white hover:bg-lk-white/10',
					today: 'font-semibold text-lk-red-300 hover:bg-lk-white/10',
					faded: 'text-lk-white/20',
					selected: 'bg-lk-red-400/25 font-semibold text-lk-red-200',
					split: 'sm:border-lk-white/10',
					column: 'bg-lk-white/6',
					option: 'text-lk-white/90 hover:bg-lk-white/10',
					error: 'text-lk-red-300',
					cancel: 'bg-lk-white/10 text-lk-white hover:bg-lk-white/15',
					done: 'bg-lk-white text-lk-black-900 hover:bg-lk-white/85'
				}
			: {
					trigger: 'bg-lk-black-900/5 text-lk-black-900 hover:bg-lk-black-900/8',
					placeholder: 'text-lk-black-400 dark:text-lk-black-600',
					divider: 'border-lk-black-900/10',
					heading: 'text-lk-black-900',
					nav: 'text-lk-black-500 hover:bg-lk-black-900/6 hover:text-lk-black-900',
					muted: 'text-lk-black-400 dark:text-lk-black-600',
					day: 'font-medium text-lk-black-950 hover:bg-lk-black-900/6',
					today: 'font-semibold text-lk-red-600 hover:bg-lk-black-900/6',
					faded: 'text-lk-black-300',
					selected: 'bg-lk-red-100 font-semibold text-lk-red-600',
					split: 'sm:border-lk-black-900/8',
					column: 'bg-lk-black-900/4',
					option: 'text-lk-black-700 hover:bg-lk-white',
					error: 'text-lk-red-600',
					cancel: 'bg-lk-black-900/6 text-lk-black-700 hover:bg-lk-black-900/10',
					done: 'bg-lk-black-900 text-lk-white hover:bg-lk-black-700'
				}
	);

	const columnButton =
		'w-full cursor-pointer rounded-lg py-1.5 text-center font-mono text-sm transition-colors';
	const footerButton =
		'inline-flex h-9.5 cursor-pointer items-center rounded-full px-4 text-sm font-medium transition-colors active:scale-[0.98]';
</script>

<button
	{id}
	type="button"
	onclick={openPicker}
	disabled={readonly}
	aria-haspopup="dialog"
	class="flex w-full cursor-pointer items-stretch overflow-hidden rounded-lg text-sm font-medium transition-colors disabled:cursor-default disabled:opacity-60
		{ui.trigger} {invalid ? 'ring-1 ring-lk-red-600' : ''}"
>
	<span class="flex-1 truncate px-3 py-2 text-left {selected ? '' : ui.placeholder}">
		{selected
			? selected.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
			: 'Pick a date'}
	</span>
	<span class="shrink-0 border-l px-3 py-2 font-mono {ui.divider} {selected ? '' : ui.placeholder}">
		{selected
			? selected.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
			: '--:--'}
	</span>
</button>

<!-- Frosted glass that follows the page: light on light themes, smoky on dark ones -->
<Modal
	{open}
	onclose={() => (open = false)}
	title="{label} date & time"
	description={fullText(draft)}
	size="lg"
	tone={dark ? 'dark' : 'light'}
>
	<div class="grid gap-6 sm:grid-cols-[minmax(0,1fr)_14.5rem]">
		<!-- Month -->
		<div>
			<div class="mb-3 flex items-center justify-between">
				{#key month.getTime()}
					<p
						in:fly={{ y: 6 * direction, duration: 240, easing: cubicOut }}
						class="text-base font-semibold {ui.heading}"
					>
						{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
					</p>
				{/key}
				<div class="flex gap-1">
					<button
						type="button"
						aria-label="Previous month"
						onclick={() => shiftMonth(-1)}
						class="grid size-8 cursor-pointer place-items-center rounded-full transition-colors {ui.nav}"
					>
						<HugeiconsIcon icon={ArrowLeft01Icon} size={16} color="currentColor" strokeWidth={2} />
					</button>
					<button
						type="button"
						aria-label="Next month"
						onclick={() => shiftMonth(1)}
						class="grid size-8 cursor-pointer place-items-center rounded-full transition-colors {ui.nav}"
					>
						<HugeiconsIcon icon={ArrowRight01Icon} size={16} color="currentColor" strokeWidth={2} />
					</button>
				</div>
			</div>
			<div class="grid grid-cols-7 text-center">
				{#each WEEKDAYS as day (day)}
					<span class="pb-2 text-xs font-medium {ui.muted}">{day}</span>
				{/each}
			</div>
			<!-- The new month slides in from the side you're heading to, and the height eases between 5- and 6-week months -->
			<div
				class="overflow-y-clip transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
				style:height={daysHeight ? `${daysHeight}px` : undefined}
			>
				<div bind:clientHeight={daysHeight}>
					{#key month.getTime()}
						<div
							in:fly={{ x: 28 * direction, duration: 280, easing: cubicOut }}
							class="grid grid-cols-7 gap-y-1 text-center"
						>
							{#each weeks.flat() as day (day.toDateString())}
								{@const isSelected = sameDay(day, draft)}
								{@const inMonth = day.getMonth() === month.getMonth()}
								<button
									type="button"
									onclick={() => pickDay(day)}
									disabled={dayDisabled(day)}
									aria-pressed={isSelected}
									aria-label={day.toDateString()}
									class="mx-auto grid size-10 cursor-pointer place-items-center rounded-full text-sm transition-colors disabled:cursor-not-allowed sm:size-11
							{isSelected
										? ui.selected
										: dayDisabled(day) || !inMonth
											? ui.faded
											: sameDay(day, today)
												? ui.today
												: ui.day}"
								>
									{day.getDate()}
								</button>
							{/each}
						</div>
					{/key}
				</div>
			</div>
		</div>

		<!-- Time -->
		<div bind:this={timeEl} class="flex flex-col sm:border-l sm:pl-6 {ui.split}">
			<p class="text-base font-semibold {ui.heading}">Time</p>
			<p class="mt-2 font-mono text-4xl font-medium tracking-tight tabular-nums {ui.heading}">
				{pad(hour12)}:{pad(draft.getMinutes())}
				<span class="text-xl {ui.muted}">{period}</span>
			</p>

			<div class="mt-4 grid grid-cols-3 gap-2 text-center">
				<span class="text-[11px] font-medium tracking-wide uppercase {ui.muted}">Hour</span>
				<span class="text-[11px] font-medium tracking-wide uppercase {ui.muted}">Min</span>
				<span></span>

				<div
					data-column
					class="h-52 space-y-0.5 overflow-y-auto overscroll-contain rounded-xl p-1 {ui.column}"
				>
					{#each HOURS as h (h)}
						<button
							type="button"
							onclick={() => setHour(h)}
							aria-pressed={h === hour12}
							class="{columnButton} {h === hour12 ? ui.selected : ui.option}"
						>
							{pad(h)}
						</button>
					{/each}
				</div>
				<div
					data-column
					class="h-52 space-y-0.5 overflow-y-auto overscroll-contain rounded-xl p-1 {ui.column}"
				>
					{#each MINUTES as m (m)}
						<button
							type="button"
							onclick={() => setMinute(m)}
							aria-pressed={m === draft.getMinutes()}
							class="{columnButton} {m === draft.getMinutes() ? ui.selected : ui.option}"
						>
							{pad(m)}
						</button>
					{/each}
				</div>
				<div class="flex flex-col gap-1 rounded-xl p-1 {ui.column}">
					{#each ['AM', 'PM'] as const as p (p)}
						<button
							type="button"
							onclick={() => setPeriod(p)}
							aria-pressed={p === period}
							class="{columnButton} {p === period ? ui.selected : ui.option}"
						>
							{p}
						</button>
					{/each}
				</div>
			</div>
		</div>
	</div>

	{#if error}
		<p class="mt-4 text-sm font-medium {ui.error}">{error}</p>
	{/if}

	{#snippet footer()}
		<button type="button" class="{footerButton} {ui.cancel}" onclick={() => (open = false)}>
			Cancel
		</button>
		<button type="button" class="{footerButton} {ui.done}" onclick={confirm}>Done</button>
	{/snippet}
</Modal>
