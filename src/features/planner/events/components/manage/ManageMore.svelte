<script lang="ts">
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { DeleteEventStore } from '$houdini';
	import { ConfirmModal, runMutation } from '#lib';
	import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/svelte';
	import {
		Copy01Icon,
		Delete02Icon,
		Globe02Icon,
		QrCodeIcon,
		Task01Icon,
		UserMultiple02Icon,
		UserRemove01Icon,
		SquareLock02Icon
	} from '@hugeicons/core-free-icons';
	import { saveEventDraft } from '../../services/eventDraft';
	import type { EventFormValues, EventSummary } from '../../services/types';

	interface Props {
		event: EventSummary;
		onedit: () => void;
		onguests: () => void;
	}

	let { event, onedit, onguests }: Props = $props();

	const isPrivate = $derived(event.privacy === 'PRIVATE');

	// Opens the create form pre-filled with this event; dates and guests start fresh
	function duplicate() {
		saveEventDraft({
			values: {
				name: `${event.eventName} (copy)`,
				category: event.category as EventFormValues['category'],
				description: event.eventDescription,
				date: '',
				endDate: '',
				location: event.locationName,
				imageUrl: event.pictureUrl,
				privacy: event.privacy === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC',
				latitude: event.eventLocation?.latitude ?? null,
				longitude: event.eventLocation?.longitude ?? null,
				guestIds: []
			},
			template: null
		});
		goto('/planner/events/create');
	}

	const deleteStore = new DeleteEventStore();
	let deleteOpen = $state(false);
	let deleting = $state(false);

	async function deleteEvent() {
		if (deleting) return;
		deleting = true;
		const outcome = await runMutation(
			() => deleteStore.mutate({ input: { eventId: event.id } }),
			(data) => data.deleteEvent,
			"Couldn't delete this event"
		);
		deleting = false;
		if (!outcome.ok) return toast.error(outcome.message);
		deleteOpen = false;
		toast.success('Event deleted');
		await goto('/planner/events', { replaceState: true, invalidateAll: true });
	}

	const SOON: { icon: IconSvgElement; label: string; hint: string }[] = [
		{
			icon: Task01Icon,
			label: 'Registration questions',
			hint: 'Ask guests a few things when they RSVP'
		},
		{ icon: QrCodeIcon, label: 'Check-in', hint: 'Scan guests in at the door' },
		{ icon: UserMultiple02Icon, label: 'Co-hosts', hint: 'Run the event with others' }
	];
</script>

<div class="space-y-8">
	<section class="space-y-3">
		<h2 class="text-lg font-semibold text-lk-black-900">Event settings</h2>
		<div class="lk-card divide-y divide-lk-black-100 overflow-hidden dark:divide-lk-black-900/15">
			<div class="flex items-center gap-3 px-4 py-3.5">
				<span class="text-lk-black-400"
					><HugeiconsIcon
						icon={UserRemove01Icon}
						size={18}
						color="currentColor"
						strokeWidth={1.8}
					/></span
				>
				<div class="min-w-0 flex-1">
					<p class="text-sm font-medium text-lk-black-900">Remove guests</p>
					<p class="text-xs text-lk-black-400">Manage your event's guest list</p>
				</div>
				<button
					type="button"
					onclick={onguests}
					class="cursor-pointer rounded-full bg-lk-black-900/6 px-3.5 py-1.5 text-xs font-medium text-lk-black-900 transition-colors hover:bg-lk-black-900/10"
					>Manage</button
				>
			</div>
			<div class="flex items-center gap-3 px-4 py-3.5">
				<span class="text-lk-black-400">
					<HugeiconsIcon
						icon={isPrivate ? SquareLock02Icon : Globe02Icon}
						size={18}
						color="currentColor"
						strokeWidth={1.8}
					/>
				</span>
				<div class="min-w-0 flex-1">
					<p class="text-sm font-medium text-lk-black-900">{isPrivate ? 'Private' : 'Public'}</p>
					<p class="text-xs text-lk-black-400">
						{isPrivate ? 'Only your guest list sees it' : 'People nearby can discover it'}
					</p>
				</div>
				<button
					type="button"
					onclick={onedit}
					class="cursor-pointer rounded-full bg-lk-black-900/6 px-3.5 py-1.5 text-xs font-medium text-lk-black-900 transition-colors hover:bg-lk-black-900/10"
				>
					Change
				</button>
			</div>
			<div class="flex items-center gap-3 px-4 py-3.5">
				<span class="text-lk-black-400">
					<HugeiconsIcon icon={Copy01Icon} size={18} color="currentColor" strokeWidth={1.8} />
				</span>
				<div class="min-w-0 flex-1">
					<p class="text-sm font-medium text-lk-black-900">Duplicate event</p>
					<p class="text-xs text-lk-black-400">Start a new event with these details</p>
				</div>
				<button
					type="button"
					onclick={duplicate}
					class="cursor-pointer rounded-full bg-lk-black-900/6 px-3.5 py-1.5 text-xs font-medium text-lk-black-900 transition-colors hover:bg-lk-black-900/10"
				>
					Duplicate
				</button>
			</div>
		</div>
	</section>

	<section class="space-y-3">
		<h2 class="text-lg font-semibold text-lk-black-900">Coming soon</h2>
		<div class="grid gap-3 sm:grid-cols-2">
			{#each SOON as item (item.label)}
				<div
					class="flex items-center gap-3 rounded-2xl border border-dashed border-lk-black-200 p-3 dark:border-lk-black-900/20"
				>
					<span
						class="grid size-10 shrink-0 place-items-center rounded-xl bg-lk-black-900/6 text-lk-black-400"
					>
						<HugeiconsIcon icon={item.icon} size={18} color="currentColor" strokeWidth={1.8} />
					</span>
					<div class="min-w-0">
						<p class="text-sm font-medium text-lk-black-700">{item.label}</p>
						<p class="truncate text-xs text-lk-black-400">{item.hint}</p>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section class="space-y-3">
		<h2 class="text-lg font-semibold text-lk-black-900">Danger zone</h2>
		<div class="flex items-center gap-3 rounded-2xl border border-lk-red-600/25 px-4 py-3.5">
			<span class="text-lk-red-600">
				<HugeiconsIcon icon={Delete02Icon} size={18} color="currentColor" strokeWidth={1.8} />
			</span>
			<div class="min-w-0 flex-1">
				<p class="text-sm font-medium text-lk-black-900">Delete event</p>
				<p class="text-xs text-lk-black-400">Permanently delete this event.</p>
			</div>
			<button
				type="button"
				onclick={() => (deleteOpen = true)}
				class="rounded-full bg-lk-red-600/10 px-3.5 py-1.5 text-xs font-medium text-lk-red-600"
			>
				Delete
			</button>
		</div>
	</section>
</div>

<ConfirmModal
	open={deleteOpen}
	title="Delete event?"
	description={`"${event.eventName}" will be permanently deleted. This cannot be undone.`}
	confirmLabel="Delete event"
	loading={deleting}
	onconfirm={deleteEvent}
	onclose={() => {
		if (!deleting) deleteOpen = false;
	}}
/>
