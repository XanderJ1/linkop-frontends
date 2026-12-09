<script lang="ts">
	import { onMount } from 'svelte';
	import { FetchUserNotificationsStore } from '$houdini';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Notification03Icon } from '@hugeicons/core-free-icons';
	import { Button, EmptyState, PageHeader, SearchInput, Skeleton, UserAvatar } from '#lib';
	import { session } from '#stores/session.store.svelte.js';
	import { missingQueryField } from '#lib/helpers/graphql.js';
	import {
		notificationDate,
		notificationItems,
		notificationSender
	} from '../services/notifications';

	const store = new FetchUserNotificationsStore();
	let loading = $state(true);
	let refreshing = $state(false);
	let error = $state<string | null>(null);
	let search = $state('');
	let active = false;
	let unavailable = false;
	const items = $derived(
		notificationItems($store.data?.fetchUserNotifications ?? [], session.user?.id)
	);
	const shown = $derived(notificationItems(items, session.user?.id, search));

	async function refresh() {
		if (!active || refreshing) return;
		refreshing = true;
		try {
			const result = await store.fetch({ policy: 'NetworkOnly' });
			if (result.errors?.length) throw result.errors;
			if (!result.data?.fetchUserNotifications) throw new Error('Notifications were not returned');
			if (active) {
				error = null;
				unavailable = false;
			}
		} catch (cause) {
			if (active) {
				unavailable = missingQueryField(cause, 'fetchUserNotifications');
				error = unavailable
					? 'Notifications are not available on this server yet. Ask the administrator to update the API, then click Refresh.'
					: "Couldn't refresh your notifications. Try again.";
			}
		} finally {
			if (active) {
				loading = false;
				refreshing = false;
			}
		}
	}

	onMount(() => {
		active = true;
		void refresh();
		const refreshVisible = () => {
			if (!unavailable && document.visibilityState === 'visible') void refresh();
		};
		const interval = setInterval(refreshVisible, 60_000);
		window.addEventListener('focus', refreshVisible);
		document.addEventListener('visibilitychange', refreshVisible);
		return () => {
			active = false;
			clearInterval(interval);
			window.removeEventListener('focus', refreshVisible);
			document.removeEventListener('visibilitychange', refreshVisible);
		};
	});
</script>

<div class="space-y-6">
	<PageHeader
		title="Notifications"
		description="Invitations, event updates, and messages from your hosts."
	>
		{#snippet actions()}
			<Button variant="secondary" disabled={refreshing} onclick={() => void refresh()}>
				{refreshing ? 'Refreshing…' : 'Refresh'}
			</Button>
		{/snippet}
	</PageHeader>

	<SearchInput bind:value={search} placeholder="Search notifications" />
	{#if error}
		<div role="alert" class="lk-card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
			<p class="text-sm text-lk-red-600">{error}</p>
			<Button variant="secondary" disabled={refreshing} onclick={() => void refresh()}
				>Try again</Button
			>
		</div>
	{/if}

	<div aria-busy={loading}>
		{#if loading}
			<div class="space-y-4" role="status" aria-label="Loading notifications">
				{#each Array(4) as _, index (index)}
					<div class="lk-card flex gap-4 p-5">
						<Skeleton variant="circle" width="40px" height="40px" />
						<div class="flex-1 space-y-3">
							<Skeleton width="40%" height="16px" />
							<Skeleton width="85%" height="12px" />
						</div>
					</div>
				{/each}
			</div>
		{:else if !shown.length && (!error || items.length)}
			<EmptyState
				title={search.trim() ? 'No matching notifications' : 'You’re all caught up'}
				description={search.trim()
					? 'Try a different name or message.'
					: 'Your invitations and event updates will appear here.'}
			>
				{#snippet icon()}<HugeiconsIcon
						icon={Notification03Icon}
						size={28}
						strokeWidth={1.6}
					/>{/snippet}
			</EmptyState>
		{:else if shown.length}
			<ul class="space-y-3" aria-label="Your notifications">
				{#each shown as item (item.id)}
					{@const creator = item.notification.creator}
					{@const date = notificationDate(item.createdAt)}
					<li class="lk-card p-5 sm:p-6">
						<article class="flex items-start gap-3 sm:gap-4">
							<UserAvatar
								firstName={creator?.firstname}
								lastName={creator?.lastname}
								photoUrl={creator?.profilePictureUrl}
								tone="grey"
							/>
							<div class="min-w-0 flex-1 space-y-2">
								<div
									class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-lk-black-500"
								>
									<span class="break-words">{notificationSender(item)}</span>
									{#if date}<time datetime={item.createdAt}>{date}</time>{/if}
								</div>
								<h2 class="text-base font-medium break-words text-lk-black-900">
									{item.notification.title || 'Event notification'}
								</h2>
								<p
									class="text-sm leading-relaxed break-words whitespace-pre-wrap text-lk-black-600"
								>
									{item.notification.message}
								</p>
							</div>
						</article>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
