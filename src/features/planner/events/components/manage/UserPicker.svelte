<script lang="ts">
	import { onMount } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Tick02Icon } from '@hugeicons/core-free-icons';
	import { FetchInvitableUsersStore } from '$houdini';
	import { SearchInput, Skeleton, UserAvatar } from '#lib';

	interface Props {
		selected: string[];
		/** User ids that can't be picked (e.g. the host) */
		exclude?: string[];
		/** User ids shown as already picked that can't be toggled off (e.g. existing guests) */
		locked?: string[];
		lockedEmails?: string[];
	}

	let { selected = $bindable(), exclude = [], locked = [], lockedEmails = [] }: Props = $props();

	const usersStore = new FetchInvitableUsersStore();
	let loading = $state(true);
	let failed = $state(false);
	let search = $state('');

	onMount(async () => {
		try {
			await usersStore.fetch({ policy: 'NetworkOnly' });
		} catch {
			failed = true;
		} finally {
			loading = false;
		}
	});

	const users = $derived(
		($usersStore.data?.fetchUsers?.nodes ?? []).filter((u) => !exclude.includes(u.id))
	);
	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		if (!q) return users;
		return users.filter((u) => `${u.firstname} ${u.lastname} ${u.email}`.toLowerCase().includes(q));
	});
	const lockedUserIds = $derived(
		users
			.filter(
				(user) => locked.includes(user.id) || lockedEmails.includes(user.email.trim().toLowerCase())
			)
			.map((user) => user.id)
	);

	function toggle(id: string) {
		if (lockedUserIds.includes(id)) return;
		selected = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id];
	}
</script>

<div class="space-y-3">
	<div class="flex items-center justify-between gap-3">
		<SearchInput bind:value={search} placeholder="Search people" />
		<span
			class="shrink-0 rounded bg-lk-black-900/6 px-2 py-1 font-mono text-xs font-medium text-lk-black-600"
		>
			{selected.length} selected
		</span>
	</div>

	<div class="max-h-80 space-y-1 overflow-y-auto pr-1">
		{#if loading}
			{#each Array(4) as _, i (i)}
				<div class="flex items-center gap-3 p-2">
					<Skeleton animation="pulse" delay={i * 100} variant="circle" width="32px" height="32px" />
					<div class="flex-1 space-y-2">
						<Skeleton animation="pulse" delay={i * 100} width="45%" height="12px" rounded="999px" />
						<Skeleton animation="pulse" delay={i * 100} width="30%" height="10px" rounded="999px" />
					</div>
				</div>
			{/each}
		{:else if failed}
			<p class="py-6 text-center text-sm text-lk-red-600">Couldn't load people. Try again later.</p>
		{:else if filtered.length === 0}
			<p class="py-6 text-center text-sm text-lk-black-400">No one matches "{search}".</p>
		{:else}
			{#each filtered as user (user.id)}
				{@const isLocked = lockedUserIds.includes(user.id)}
				{@const isOn = isLocked || selected.includes(user.id)}
				<button
					type="button"
					onclick={() => toggle(user.id)}
					aria-pressed={isOn}
					disabled={isLocked}
					class="flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors
						{isLocked ? 'cursor-default opacity-60' : 'cursor-pointer'}
						{isOn ? 'bg-lk-red-600/4' : 'hover:bg-lk-black-50'}"
				>
					<UserAvatar
						firstName={user.firstname}
						lastName={user.lastname}
						photoUrl={user.profilePictureUrl}
						size="sm"
						tone="grey"
					/>
					<span class="min-w-0 flex-1">
						<span class="block truncate text-sm font-medium">
							{user.firstname}
							{user.lastname}
						</span>
						<span class="block truncate text-xs text-lk-black-300">{user.email}</span>
					</span>
					{#if isLocked}
						<span class="shrink-0 text-xs font-medium text-lk-black-400">Invited</span>
					{/if}
					<span
						class="flex h-6 w-6 items-center justify-center rounded border-2 transition-all
							{isOn
							? 'border-lk-red-600 bg-lk-red-600 text-lk-white dark:text-lk-black-900'
							: 'border-lk-black-200'}"
					>
						{#if isOn}
							<HugeiconsIcon icon={Tick02Icon} size={13} color="currentColor" strokeWidth={3} />
						{/if}
					</span>
				</button>
			{/each}
		{/if}
	</div>
</div>
