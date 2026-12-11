<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { FetchGuestIdsStore, RemoveGuestStore, UninviteGuestsStore } from '$houdini';
	import {
		removeGuestInput,
		removeGuestsFromEvent,
		uninviteGuestInput
	} from '../../services/guestRequests';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Download04Icon,
		QrCodeIcon,
		Share08Icon,
		UserAdd01Icon,
		UserGroupIcon,
		UserRemove01Icon
	} from '@hugeicons/core-free-icons';
	import ActionTile from './ActionTile.svelte';
	import GuestStatusBadge from './GuestStatusBadge.svelte';
	import { copyEventLink } from '../../services/share';
	import {
		guestEmail,
		guestPhone,
		guestName,
		type EventSummary,
		type GuestSummary
	} from '../../services/types';
	import { Button, Modal, SearchInput, UserAvatar, runMutation } from '#lib';

	interface Props {
		event: EventSummary;
		oninvite: () => void;
		onchange: () => Promise<void>;
	}

	let { event, oninvite, onchange }: Props = $props();
	const uninviteStore = new UninviteGuestsStore();
	const removeStore = new RemoveGuestStore();
	const guestIdsStore = new FetchGuestIdsStore();
	let removalTargets = $state<GuestSummary[]>([]);
	let selectedIds = $state<string[]>([]);
	let selectionEventId = $state('');
	let removing = $state(false);
	const selectedGuests = $derived(
		event.guests.filter(
			(guest) => selectedIds.includes(guest.id) && uninviteGuestInput(event.id, guest)
		)
	);

	$effect(() => {
		if (event.id !== selectionEventId) {
			selectionEventId = event.id;
			selectedIds = [];
			removalTargets = [];
		}
	});

	async function removeGuests() {
		if (!removalTargets.length || removing) return;
		const eventId = event.id;
		removing = true;
		const outcome = await removeGuestsFromEvent(eventId, removalTargets, {
			removeOne: (input) =>
				runMutation(
					() => removeStore.mutate({ input }),
					(data) => data.removeGuests,
					"Couldn't remove this guest"
				),
			remove: (input) =>
				runMutation(
					() => uninviteStore.mutate({ input }),
					(data) => data.unInviteGuests,
					"Couldn't remove the selected guests"
				),
			remainingGuestIds: async () => {
				const result = await guestIdsStore.fetch({
					variables: { eventId },
					policy: 'NetworkOnly'
				});
				const saved = result.data?.myEvents?.nodes?.[0];
				if (result.errors?.length || !saved) throw new Error('Guest list could not be loaded');
				return saved.guests.map((guest) => guest.id);
			}
		});
		const removedIds = new Set(outcome.removedGuestIds ?? []);
		selectedIds = selectedIds.filter((id) => !removedIds.has(id));
		removalTargets = [];
		if (!outcome.ok) {
			toast.error(outcome.message);
		} else {
			toast.success(outcome.message);
		}
		try {
			await onchange();
		} finally {
			removing = false;
		}
	}

	type Filter = 'all' | 'going' | 'pending' | 'declined';
	const matches: Record<Filter, (g: GuestSummary) => boolean> = {
		all: () => true,
		going: (g) => g.status === 'ACCEPTED',
		pending: (g) => g.status === 'PENDING',
		declined: (g) => g.status === 'DECLINED' || g.status === 'CANCELLED'
	};

	let filter = $state<Filter>('all');
	let search = $state('');

	const counts = $derived({
		all: event.guests.length,
		going: event.guests.filter(matches.going).length,
		pending: event.guests.filter(matches.pending).length,
		declined: event.guests.filter(matches.declined).length
	});

	const shown = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return event.guests
			.filter(matches[filter])
			.filter(
				(g) => !q || `${guestName(g)} ${guestEmail(g)} ${guestPhone(g)}`.toLowerCase().includes(q)
			);
	});
	const selectableShown = $derived(shown.filter((guest) => uninviteGuestInput(event.id, guest)));
	const selectedShownCount = $derived(
		selectableShown.filter((guest) => selectedIds.includes(guest.id)).length
	);
	const allShownSelected = $derived(
		selectableShown.length > 0 && selectedShownCount === selectableShown.length
	);
	const hiddenSelectedCount = $derived(selectedGuests.length - selectedShownCount);

	function toggleGuest(id: string) {
		if (removing) return;
		selectedIds = selectedIds.includes(id)
			? selectedIds.filter((value) => value !== id)
			: [...selectedIds, id];
	}

	function toggleShown() {
		if (removing) return;
		const shownIds = new Set(selectableShown.map((guest) => guest.id));
		selectedIds = allShownSelected
			? selectedIds.filter((id) => !shownIds.has(id))
			: [...new Set([...selectedIds, ...shownIds])];
	}

	const FILTERS: { id: Filter; label: string }[] = [
		{ id: 'all', label: 'All' },
		{ id: 'going', label: 'Going' },
		{ id: 'pending', label: 'Invited' },
		{ id: 'declined', label: 'Not going' }
	];

	const share = (n: number) => (counts.all ? (n / counts.all) * 100 : 0);

	function exportCsv() {
		const STATUS: Record<string, string> = {
			ACCEPTED: 'Going',
			PENDING: 'Invited',
			DECLINED: 'Not going',
			CANCELLED: 'Cancelled'
		};
		const cell = (v: string) => `"${v.replaceAll('"', '""')}"`;
		const rows = [
			['Name', 'Email', 'Phone', 'Status', 'Invited'],
			...event.guests.map((g) => [
				guestName(g),
				guestEmail(g),
				guestPhone(g),
				STATUS[g.status] ?? g.status,
				g.invitedAt ? new Date(g.invitedAt).toLocaleString() : ''
			])
		];
		const blob = new Blob([rows.map((r) => r.map(cell).join(',')).join('\n')], {
			type: 'text/csv'
		});
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `${event.eventName.replace(/[^\w-]+/g, '-').toLowerCase()}-guests.csv`;
		a.click();
		URL.revokeObjectURL(a.href);
	}
</script>

<div class="space-y-8">
	<section class="space-y-4">
		<div>
			<p class="text-4xl font-semibold tracking-tight text-lk-black-900 tabular-nums">
				{counts.going}
				<span class="text-base font-medium text-lk-black-400">going</span>
			</p>
			<p class="mt-1 text-sm text-lk-black-400">
				{counts.all}
				{counts.all === 1 ? 'person' : 'people'} invited · {counts.pending} haven't replied · {counts.declined}
				not going
			</p>
		</div>
		<div
			class="flex h-2.5 overflow-hidden rounded-full bg-lk-black-900/8"
			role="img"
			aria-label="{counts.going} going, {counts.pending} invited, {counts.declined} not going"
		>
			<div
				class="bg-lk-red-600 transition-[width] duration-500"
				style:width="{share(counts.going)}%"
			></div>
			<div
				class="bg-lk-red-600/35 transition-[width] duration-500"
				style:width="{share(counts.pending)}%"
			></div>
			<div
				class="bg-lk-black-300 transition-[width] duration-500"
				style:width="{share(counts.declined)}%"
			></div>
		</div>
		<div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-lk-black-500">
			<span class="flex items-center gap-1.5"
				><span class="size-2 rounded-full bg-lk-red-600"></span>Going</span
			>
			<span class="flex items-center gap-1.5"
				><span class="size-2 rounded-full bg-lk-red-600/35"></span>Invited</span
			>
			<span class="flex items-center gap-1.5"
				><span class="size-2 rounded-full bg-lk-black-300"></span>Not going</span
			>
		</div>
	</section>

	<div class="grid gap-3 sm:grid-cols-3">
		<ActionTile
			icon={UserAdd01Icon}
			label="Invite guests"
			hint="Pick people to invite"
			onclick={oninvite}
		/>
		<ActionTile
			icon={Share08Icon}
			label="Share link"
			hint="Anyone with it can view"
			onclick={() => copyEventLink(event.id)}
		/>
		<ActionTile
			icon={QrCodeIcon}
			label="Check in guests"
			hint="Scan tickets at the door"
			soon
			onclick={() => {}}
		/>
	</div>

	<section class="space-y-3">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-lg font-semibold text-lk-black-900">Guest list</h2>
			<div class="flex items-center gap-2">
				<SearchInput bind:value={search} placeholder="Search guests" />
				<button
					type="button"
					onclick={exportCsv}
					disabled={counts.all === 0}
					title="Download the guest list as CSV"
					aria-label="Download the guest list as CSV"
					class="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-lk-black-100 text-lk-black-500 transition-colors hover:bg-lk-black-50 hover:text-lk-black-900 disabled:cursor-default disabled:opacity-50 dark:border-lk-black-900/15"
				>
					<HugeiconsIcon icon={Download04Icon} size={16} color="currentColor" strokeWidth={2} />
				</button>
			</div>
		</div>

		<div class="flex flex-wrap gap-1.5">
			{#each FILTERS as f (f.id)}
				{@const active = filter === f.id}
				<button
					type="button"
					onclick={() => (filter = f.id)}
					aria-pressed={active}
					class="cursor-pointer rounded-full border px-3 py-1 text-[13px] font-medium transition-colors
						{active
						? 'border-lk-black-900 bg-lk-black-900 text-lk-white'
						: 'border-lk-black-200 bg-lk-white text-lk-black-500 hover:border-lk-black-400 hover:text-lk-black-900'}"
				>
					{f.label}
					<span class="ml-1 tabular-nums opacity-60">{counts[f.id]}</span>
				</button>
			{/each}
		</div>

		{#if selectableShown.length || selectedGuests.length}
			<div
				class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-lk-black-900/4 px-3 py-2"
			>
				<label class="flex min-h-11 items-center gap-2 text-sm text-lk-black-700">
					<input
						type="checkbox"
						checked={allShownSelected}
						indeterminate={selectedShownCount > 0 && !allShownSelected}
						disabled={removing || !selectableShown.length}
						onchange={toggleShown}
						class="size-4 rounded border-lk-black-300 text-lk-red-600 focus:ring-lk-red-600"
					/>
					Select all shown
				</label>
				<div class="flex flex-wrap items-center gap-3">
					<p role="status" class="text-xs text-lk-black-500">
						{selectedGuests.length} selected{hiddenSelectedCount
							? ` (${hiddenSelectedCount} outside this filter)`
							: ''}
					</p>
					{#if selectedGuests.length}
						<button
							type="button"
							disabled={removing}
							onclick={() => (selectedIds = [])}
							class="min-h-11 cursor-pointer text-xs font-medium text-lk-black-600 hover:text-lk-black-900 disabled:cursor-default disabled:opacity-50"
							>Clear</button
						>
						<Button
							variant="softdanger"
							disabled={removing}
							onclick={() => (removalTargets = [...selectedGuests])}
							>Remove selected ({selectedGuests.length})</Button
						>
					{/if}
				</div>
			</div>
		{/if}

		{#if counts.all === 0}
			<div class="lk-card flex flex-col items-center gap-3 px-6 py-12 text-center">
				<span
					class="grid size-12 place-items-center rounded-full bg-lk-black-900/6 text-lk-black-400"
				>
					<HugeiconsIcon icon={UserGroupIcon} size={22} color="currentColor" strokeWidth={1.8} />
				</span>
				<div>
					<p class="font-medium text-lk-black-900">No guests yet</p>
					<p class="text-sm text-lk-black-400">Invite people or share the link to get started.</p>
				</div>
			</div>
		{:else if shown.length === 0}
			<p class="py-10 text-center text-sm text-lk-black-400">No guests match.</p>
		{:else}
			<ul class="lk-card divide-y divide-lk-black-100 overflow-hidden dark:divide-lk-black-900/15">
				{#each shown as guest (guest.id)}
					<li class="flex items-center gap-2 px-4 py-3 sm:gap-3">
						<label class="grid size-11 shrink-0 place-items-center">
							<input
								type="checkbox"
								checked={selectedIds.includes(guest.id)}
								disabled={removing || !uninviteGuestInput(event.id, guest)}
								onchange={() => toggleGuest(guest.id)}
								aria-label="Select {guestName(guest)}"
								class="size-4 rounded border-lk-black-300 text-lk-red-600 focus:ring-lk-red-600"
							/>
						</label>
						<UserAvatar
							firstName={guest.user?.firstname}
							lastName={guest.user?.lastname}
							photoUrl={guest.user?.profilePictureUrl}
							size="sm"
							tone="grey"
						/>
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-medium text-lk-black-900">{guestName(guest)}</p>
							{#if (guest.user || guest.guestDetails?.name?.trim()) && guestEmail(guest)}
								<p class="truncate text-xs text-lk-black-400">{guestEmail(guest)}</p>
							{/if}
							{#if guestPhone(guest)}<p class="truncate text-xs text-lk-black-400">
									{guestPhone(guest)}
								</p>{/if}
							<div class="mt-1 sm:hidden"><GuestStatusBadge status={guest.status} /></div>
						</div>
						{#if guest.invitedAt}
							<span class="hidden shrink-0 text-xs text-lk-black-400 sm:block">
								Invited {new Date(guest.invitedAt).toLocaleDateString('en-US', {
									month: 'short',
									day: 'numeric'
								})}
							</span>
						{/if}
						<span class="hidden sm:inline-flex"><GuestStatusBadge status={guest.status} /></span>
						<button
							type="button"
							disabled={removing || !removeGuestInput(event.id, guest)}
							onclick={() => (removalTargets = [guest])}
							aria-label="Remove {guestName(guest)}"
							title="Remove guest"
							class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-lk-black-400 transition-colors hover:bg-lk-red-600/10 hover:text-lk-red-600 disabled:cursor-default disabled:opacity-50"
						>
							<HugeiconsIcon
								icon={UserRemove01Icon}
								size={16}
								color="currentColor"
								strokeWidth={2}
							/>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<Modal
	open={removalTargets.length > 0}
	title={removalTargets.length === 1 ? 'Remove guest?' : `Remove ${removalTargets.length} guests?`}
	size="sm"
	onclose={() => {
		if (!removing) removalTargets = [];
	}}
>
	<p class="text-sm text-lk-black-500">
		{removalTargets.length === 1
			? 'This person will be removed from the guest list.'
			: 'These people will be removed from the guest list.'}
	</p>
	<ul class="mt-3 max-h-48 space-y-1 overflow-y-auto text-sm text-lk-black-900">
		{#each removalTargets as guest (guest.id)}
			<li class="break-words">{guestName(guest)}</li>
		{/each}
	</ul>
	{#snippet footer()}
		<div class="flex w-full flex-wrap justify-end gap-2.5">
			<Button variant="secondary" disabled={removing} onclick={() => (removalTargets = [])}
				>Cancel</Button
			>
			<Button variant="danger" loading={removing} onclick={removeGuests}
				>{removalTargets.length === 1
					? 'Remove guest'
					: `Remove ${removalTargets.length} guests`}</Button
			>
		</div>
	{/snippet}
</Modal>
