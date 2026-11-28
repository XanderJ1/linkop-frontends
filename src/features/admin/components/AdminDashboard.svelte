<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { FetchUsersStore } from '$houdini';
	import UsersTable from './UsersTable.svelte';
	import { PageHeader, SearchInput, Skeleton } from '#lib';

	const usersStore = new FetchUsersStore();
	let loading = $state(true);
	let search = $state('');

	const users = $derived($usersStore.data?.fetchUsers?.nodes ?? []);
	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		if (!q) return users;
		return users.filter((u) => `${u.firstname} ${u.lastname} ${u.email}`.toLowerCase().includes(q));
	});

	onMount(async () => {
		try {
			await usersStore.fetch({ policy: 'NetworkOnly' });
		} catch {
			toast.error("Couldn't load people");
		} finally {
			loading = false;
		}
	});
</script>

<div class="space-y-6">
	<PageHeader
		title="People"
		description="{users.length} {users.length === 1 ? 'person has' : 'people have'} joined LinkOp."
	>
		{#snippet actions()}
			<SearchInput bind:value={search} placeholder="Search people" />
		{/snippet}
	</PageHeader>

	{#if loading}
		<div class="space-y-5 px-1">
			{#each Array(6) as _, i (i)}
				{@const delay = i * 100}
				<div class="flex items-center gap-3">
					<Skeleton animation="pulse" {delay} variant="circle" width="32px" height="32px" />
					<div class="flex-1 space-y-2">
						<Skeleton animation="pulse" {delay} width="35%" height="12px" rounded="999px" />
						<Skeleton animation="pulse" {delay} width="22%" height="10px" rounded="999px" />
					</div>
				</div>
			{/each}
		</div>
	{:else if filtered.length === 0}
		<p class="lk-card py-14 text-center text-sm text-lk-black-400">
			{search ? `No one matches "${search}".` : 'No one has joined yet.'}
		</p>
	{:else}
		<UsersTable users={filtered} />
	{/if}
</div>
