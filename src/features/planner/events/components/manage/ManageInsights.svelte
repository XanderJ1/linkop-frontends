<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Analytics01Icon } from '@hugeicons/core-free-icons';
	import type { EventSummary } from '../../services/types';

	interface Props {
		event: EventSummary;
	}

	let { event }: Props = $props();

	const guests = $derived(event.guests);
	const going = $derived(guests.filter((g) => g.status === 'ACCEPTED').length);
	const pending = $derived(guests.filter((g) => g.status === 'PENDING').length);
	const declined = $derived(guests.length - going - pending);
	const replied = $derived(going + declined);
	const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);

	const stats = $derived([
		{ label: 'Invited', value: String(guests.length), hint: 'on the guest list' },
		{ label: 'Going', value: String(going), hint: `${pct(going, guests.length)}% of invites` },
		{ label: 'Reply rate', value: `${pct(replied, guests.length)}%`, hint: `${replied} replied` },
		{ label: 'Waiting', value: String(pending), hint: "haven't replied" }
	]);

	// Invites sent per day, oldest first, so the host sees when the list grew
	const byDay = $derived.by(() => {
		const days: Record<string, number> = {};
		for (const g of [...guests].sort((a, b) =>
			(a.invitedAt ?? '').localeCompare(b.invitedAt ?? '')
		)) {
			if (!g.invitedAt) continue;
			const key = new Date(g.invitedAt).toLocaleDateString('en-US', {
				month: 'short',
				day: 'numeric'
			});
			days[key] = (days[key] ?? 0) + 1;
		}
		return Object.entries(days).slice(-14);
	});
	const peak = $derived(Math.max(1, ...byDay.map(([, n]) => n)));
</script>

<div class="space-y-8">
	<div class="grid grid-cols-2 gap-3 md:grid-cols-4">
		{#each stats as stat (stat.label)}
			<div class="lk-card p-4">
				<p class="lk-eyebrow">{stat.label}</p>
				<p class="mt-2 text-3xl font-semibold tracking-tight text-lk-black-900 tabular-nums">
					{stat.value}
				</p>
				<p class="mt-0.5 text-xs text-lk-black-400">{stat.hint}</p>
			</div>
		{/each}
	</div>

	<section class="space-y-3">
		<h2 class="text-lg font-semibold text-lk-black-900">Replies</h2>
		<div class="lk-card space-y-3 p-4">
			{#each [{ label: 'Going', n: going, bar: 'bg-lk-red-600' }, { label: 'Waiting', n: pending, bar: 'bg-lk-red-600/35' }, { label: 'Not going', n: declined, bar: 'bg-lk-black-300' }] as row (row.label)}
				<div class="grid grid-cols-[5.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm">
					<span class="text-lk-black-500">{row.label}</span>
					<div class="h-2 overflow-hidden rounded-full bg-lk-black-900/6">
						<div
							class="h-full rounded-full {row.bar} transition-[width] duration-500"
							style:width="{pct(row.n, guests.length)}%"
						></div>
					</div>
					<span class="text-right font-medium text-lk-black-900 tabular-nums">{row.n}</span>
				</div>
			{/each}
		</div>
	</section>

	<section class="space-y-3">
		<h2 class="text-lg font-semibold text-lk-black-900">Invites over time</h2>
		{#if byDay.length === 0}
			<div class="lk-card flex flex-col items-center gap-3 px-6 py-12 text-center">
				<span
					class="grid size-12 place-items-center rounded-full bg-lk-black-900/6 text-lk-black-400"
				>
					<HugeiconsIcon icon={Analytics01Icon} size={22} color="currentColor" strokeWidth={1.8} />
				</span>
				<p class="text-sm text-lk-black-400">Invite people to see how your list grows.</p>
			</div>
		{:else}
			<div class="lk-card p-4">
				<div class="flex h-36 items-end gap-2">
					{#each byDay as [day, n] (day)}
						<div class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
							<span class="text-xs font-medium text-lk-black-900 tabular-nums">{n}</span>
							<div
								class="w-full max-w-10 rounded-t-md bg-lk-red-600/80 transition-[height] duration-500"
								style:height="calc({n / peak} * (100% - 1.5rem))"
							></div>
						</div>
					{/each}
				</div>
				<div class="mt-2 flex gap-2 border-t border-lk-black-100 pt-2 dark:border-lk-black-900/15">
					{#each byDay as [day] (day)}
						<span class="min-w-0 flex-1 truncate text-center text-[11px] text-lk-black-400"
							>{day}</span
						>
					{/each}
				</div>
			</div>
		{/if}
	</section>
</div>
