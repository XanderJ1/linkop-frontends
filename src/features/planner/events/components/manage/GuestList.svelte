<script lang="ts">
	import GuestStatusBadge from './GuestStatusBadge.svelte';
	import { guestName, type GuestSummary } from '../../services/types';
	import { UserAvatar } from '#lib';

	interface Props {
		guests: GuestSummary[];
		isHost: boolean;
		onmanage?: () => void;
	}

	let { guests, isHost, onmanage }: Props = $props();

	const counts = $derived({
		going: guests.filter((g) => g.status === 'ACCEPTED').length,
		pending: guests.filter((g) => g.status === 'PENDING').length,
		declined: guests.filter((g) => g.status === 'DECLINED' || g.status === 'CANCELLED').length
	});
</script>

<section>
	<div
		class="flex items-center justify-between gap-2 border-b border-lk-black-100 pb-2 text-sm font-medium text-lk-black-400"
	>
		<h2>{counts.going} Going</h2>
		{#if isHost && onmanage}
			<button onclick={onmanage} class="cursor-pointer text-lk-black-900 hover:text-lk-black-500">
				Invite
			</button>
		{/if}
	</div>

	<p class="mt-3 text-sm text-lk-black-400">
		{counts.pending} invited · {counts.declined} not going
	</p>

	{#if guests.length === 0}
		<p class="mt-3 text-sm text-lk-black-400">
			{isHost ? 'No one invited yet. A party of one is still a party, but…' : 'No guests yet.'}
		</p>
	{:else}
		<ul class="mt-2">
			{#each guests as guest (guest.id)}
				<li class="flex items-center gap-2.5 py-1.5">
					<UserAvatar
						firstName={guest.user?.firstname}
						lastName={guest.user?.lastname}
						photoUrl={guest.user?.profilePictureUrl}
						size="xs"
						tone="grey"
					/>
					<p class="min-w-0 flex-1 truncate text-sm font-medium text-lk-black-900">
						{guestName(guest, isHost)}
					</p>
					{#if guest.status === 'PENDING'}
						<span class="shrink-0 text-[11px] font-medium text-lk-black-400">Invited</span>
					{:else}
						<GuestStatusBadge status={guest.status} />
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>
