<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Add01Icon, AlarmClockIcon, Delete02Icon } from '@hugeicons/core-free-icons';
	import { FetchEventRemindersStore, CancelReminderStore } from '$houdini';
	import { session } from '#stores/session.store.svelte.js';

	import CreateReminderModal from './CreateReminderModal.svelte';
	import { Badge, Skeleton, ConfirmModal, runMutation, formatDateTime } from '#lib';

	interface Props {
		eventId: string;
		eventStartDate: string;
		isHost: boolean;
		upcoming: boolean;
		/** Opens the schedule modal; bound so the page's action bar can open it too */
		adding?: boolean;
	}

	let { eventId, eventStartDate, isHost, upcoming, adding = $bindable(false) }: Props = $props();

	const remindersStore = new FetchEventRemindersStore();
	const deleteStore = new CancelReminderStore();

	let loading = $state(true);
	let deletingId = $state<string | null>(null);
	let deleting = $state(false);

	// The API can repeat a time within a reminder, so dedupe before rendering keyed lists
	const reminders = $derived(
		($remindersStore.data?.reminders?.nodes ?? []).map((r) => ({
			...r,
			alerts: [...new Set(r.alertTime)].sort()
		}))
	);
	const nextSend = $derived(
		reminders
			.flatMap((r) => r.alerts)
			.sort()
			.find((t) => new Date(t).getTime() > Date.now())
	);

	async function load() {
		try {
			if (!session.user) return;
			await remindersStore.fetch({
				variables: { eventId, userId: session.user.id },
				policy: 'NetworkOnly'
			});
		} catch {
			if (isHost) toast.error("Couldn't load reminders for this event");
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		loading = true;
		load();
	});

	function isSent(t: string) {
		return new Date(t).getTime() <= Date.now();
	}

	async function confirmDelete() {
		if (!deletingId) return;
		deleting = true;
		const outcome = await runMutation(
			() => deleteStore.mutate({ reminderId: deletingId! }),
			(d) => d.cancelReminder,
			"Couldn't delete that reminder"
		);
		deleting = false;
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		toast.success('Reminder cancelled');
		deletingId = null;
		await load();
	}
</script>

<!-- Guests only see this when the host has scheduled something -->
{#if isHost || reminders.length > 0}
	<section>
		<div
			class="flex items-center justify-between gap-2 border-b border-lk-black-100 pb-2 text-sm font-medium text-lk-black-400"
		>
			<h2>Reminders</h2>
			{#if isHost && upcoming}
				<button
					onclick={() => (adding = true)}
					class="flex cursor-pointer items-center gap-1 text-lk-black-900 transition-colors hover:text-lk-black-500"
				>
					<HugeiconsIcon icon={Add01Icon} size={14} color="currentColor" strokeWidth={2.4} />
					Schedule
				</button>
			{/if}
		</div>
		<p class="mt-3 text-sm text-lk-black-400">
			{isHost ? 'Your guests get a nudge at each of these times.' : 'The host will nudge you at:'}
		</p>

		{#if loading}
			<div class="mt-4 space-y-2">
				<Skeleton animation="pulse" variant="block" height="56px" rounded="var(--radius-2xl)" />
				<Skeleton
					animation="pulse"
					delay={120}
					variant="block"
					height="56px"
					rounded="var(--radius-2xl)"
				/>
			</div>
		{:else if reminders.length === 0}
			<p class="mt-2 text-sm text-lk-black-400">
				{upcoming ? 'No reminders yet. Schedule one so nobody forgets.' : 'This event has passed.'}
			</p>
		{:else}
			{#if nextSend}
				<div class="mt-4">
					<Badge variant="strong" size="xs">Next nudge {formatDateTime(nextSend)}</Badge>
				</div>
			{/if}
			<ul class="mt-3 space-y-2">
				{#each reminders as reminder (reminder.id)}
					<li class="lk-card flex items-start gap-3 p-3">
						<span class="mt-0.5 shrink-0 rounded-md bg-lk-red-50 p-1.5 text-lk-red-700">
							<HugeiconsIcon icon={AlarmClockIcon} size={15} color="currentColor" strokeWidth={2} />
						</span>
						<div class="flex min-w-0 flex-1 flex-wrap gap-1.5">
							{#each reminder.alerts as t (t)}
								<Badge size="xs" variant={isSent(t) ? 'success' : 'default'}>
									{isSent(t) ? 'Sent · ' : ''}{formatDateTime(t)}
								</Badge>
							{/each}
						</div>
						{#if isHost}
							<button
								onclick={() => (deletingId = reminder.id)}
								aria-label="Cancel reminder"
								class="shrink-0 cursor-pointer rounded-full p-1.5 text-lk-black-300 transition-colors
									hover:bg-lk-red-600/10 hover:text-lk-red-600"
							>
								<HugeiconsIcon icon={Delete02Icon} size={15} color="currentColor" strokeWidth={2} />
							</button>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}

{#if isHost}
	<CreateReminderModal
		open={adding}
		{eventId}
		{eventStartDate}
		onclose={() => (adding = false)}
		onsaved={load}
	/>
	<ConfirmModal
		open={!!deletingId}
		title="Cancel this reminder?"
		description="Guests won't get the nudges that haven't gone out yet."
		loading={deleting}
		onconfirm={confirmDelete}
		onclose={() => (deletingId = null)}
	/>
{/if}
