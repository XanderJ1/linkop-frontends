<script lang="ts">
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Add01Icon, AlarmClockIcon, Delete02Icon } from '@hugeicons/core-free-icons';
	import { FetchEventRemindersStore } from '$houdini';
	import { session } from '#stores/session.store.svelte.js';
	import { cancelReminder } from '../services/scheduleReminder';
	import CreateReminderModal from './CreateReminderModal.svelte';
	import { Badge, Button, Skeleton, ConfirmModal, formatDateTime } from '#lib';

	interface Props {
		eventId: string;
		eventStartDate: string;
		isHost: boolean;
		upcoming: boolean;
		adding?: boolean;
	}
	let { eventId, eventStartDate, isHost, upcoming, adding = $bindable(false) }: Props = $props();
	const store = new FetchEventRemindersStore();
	let loading = $state(true);
	let loadError = $state<string | null>(null);
	let deletingId = $state<string | null>(null);
	let deleting = $state(false);
	let requestVersion = 0;
	const reminders = $derived(
		($store.data?.reminders?.nodes ?? [])
			.filter((item) => item.eventContextId === eventId)
			.map((item) => ({ ...item, alerts: [...new Set(item.alertTime)].sort() }))
	);
	const nextSend = $derived(
		reminders
			.filter((item) => !item.isCompleted)
			.flatMap((item) => item.alerts)
			.sort()
			.find(
				(time) => Date.parse(time) > Date.now() && Date.parse(time) < Date.parse(eventStartDate)
			)
	);

	async function load(id = eventId, userId = session.user?.id) {
		if (!userId) return;
		const version = ++requestVersion;
		loading = true;
		loadError = null;
		try {
			const result = await store.fetch({
				variables: { eventId: id, userId },
				policy: 'NetworkOnly'
			});
			if (result.errors?.length || !result.data?.reminders?.nodes)
				throw new Error('Reminder schedule was not returned');
		} catch {
			if (version === requestVersion) loadError = "Couldn't load the reminder schedule. Try again.";
		} finally {
			if (version === requestVersion) loading = false;
		}
	}

	$effect(() => {
		const id = eventId;
		const userId = session.user?.id;
		const allowed = isHost;
		untrack(() => {
			if (allowed && userId) void load(id, userId);
		});
		return () => {
			requestVersion++;
		};
	});

	async function confirmDelete() {
		if (!deletingId || deleting || !session.user) return;
		deleting = true;
		const outcome = await cancelReminder(eventId, session.user.id, deletingId);
		if (outcome.ok) {
			toast.success(outcome.message);
			deletingId = null;
		} else toast.error(outcome.message);
		await load();
		if (!loadError && !reminders.some((item) => item.id === deletingId)) deletingId = null;
		deleting = false;
	}
</script>

{#if isHost}
	<section class="space-y-3" aria-label="Event reminder schedule">
		<div
			class="flex flex-wrap items-center justify-between gap-2 border-b border-lk-black-100 pb-2 text-sm font-medium text-lk-black-400"
		>
			<h2>Reminders</h2>
			{#if upcoming}
				<button
					type="button"
					onclick={() => (adding = true)}
					disabled={loading || deleting || !!loadError || reminders.length > 1}
					class="flex min-h-10 cursor-pointer items-center gap-1 text-lk-black-900 hover:text-lk-black-500 disabled:cursor-default disabled:opacity-40"
				>
					<HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.4} />
					{reminders.length ? 'Edit schedule' : 'Schedule'}
				</button>
			{/if}
		</div>
		<p class="text-sm text-lk-black-500">
			Guests who accepted their invitation receive reminders at these times. Times are shown in your
			local time zone.
		</p>
		{#if loading}
			<Skeleton animation="pulse" variant="block" height="72px" rounded="var(--radius-2xl)" />
		{:else if loadError}
			<div role="alert" class="space-y-3">
				<p class="text-sm text-lk-red-600">{loadError}</p>
				<Button variant="secondary" onclick={() => void load()}>Try again</Button>
			</div>
		{:else if !reminders.length}
			<p class="text-sm text-lk-black-400">
				{upcoming
					? 'No reminder schedule yet. Add the times you want guests to be reminded.'
					: 'This event has passed.'}
			</p>
		{:else}
			{#if reminders.length > 1}
				<p role="alert" class="text-sm text-lk-red-600">
					This event has multiple older reminder schedules. Cancel the extras below before editing.
					One schedule can contain several send times.
				</p>
			{/if}
			{#if nextSend}<Badge variant="strong" size="xs">Next send {formatDateTime(nextSend)}</Badge
				>{/if}
			<ul class="space-y-3">
				{#each reminders as reminder (reminder.id)}
					<li class="lk-card flex items-start gap-3 p-4">
						<span class="shrink-0 rounded-md bg-lk-red-50 p-1.5 text-lk-red-700"
							><HugeiconsIcon icon={AlarmClockIcon} size={16} strokeWidth={2} /></span
						>
						<div class="min-w-0 flex-1 space-y-2">
							<h3 class="text-sm font-medium break-words text-lk-black-900">
								{reminder.title || 'Upcoming event'}
							</h3>
							{#if reminder.description}<p
									class="text-sm break-words whitespace-pre-wrap text-lk-black-500"
								>
									{reminder.description}
								</p>{/if}
							<div class="flex flex-wrap gap-1.5">
								{#each reminder.alerts as time (time)}
									<Badge size="xs"
										>{Date.parse(time) <= Date.now() ? 'Elapsed · ' : ''}{formatDateTime(
											time
										)}</Badge
									>
								{/each}
							</div>
							{#if reminder.isCompleted}<p class="text-xs text-lk-black-500">
									Processing finished. Delivery is not confirmed by this status.
								</p>{/if}
						</div>
						<button
							type="button"
							onclick={() => (deletingId = reminder.id)}
							disabled={deleting}
							aria-label="Cancel reminder {reminder.title || 'Upcoming event'}"
							title="Cancel reminder"
							class="min-h-10 min-w-10 shrink-0 cursor-pointer rounded-full p-2 text-lk-black-400 hover:bg-lk-red-600/10 hover:text-lk-red-600 disabled:opacity-40"
							><HugeiconsIcon icon={Delete02Icon} size={17} strokeWidth={2} /></button
						>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
	{#if !loading && !loadError && reminders.length <= 1}
		<CreateReminderModal
			open={adding}
			{eventId}
			{eventStartDate}
			reminder={reminders[0] ?? null}
			onclose={() => {
				adding = false;
				void load();
			}}
		/>
	{/if}
	<ConfirmModal
		open={!!deletingId}
		title="Cancel this reminder?"
		description="This removes the schedule. Pending reminders will stop; messages already sent cannot be recalled."
		loading={deleting}
		onconfirm={confirmDelete}
		onclose={() => {
			if (!deleting) deletingId = null;
		}}
	/>
{/if}
