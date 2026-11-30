<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Calendar03Icon, Location01Icon, Video01Icon } from '@hugeicons/core-free-icons';
	import { AcceptEventStore } from '$houdini';
	import EventCover from '../EventCover.svelte';
	import { isVirtualLink, splitLocation } from '../../services/location';
	import type { EventSummary } from '../../services/types';
	import { session } from '#stores/session.store.svelte.js';
	import { Modal, Button, UserAvatar, formatTime, runMutation } from '#lib';

	interface Props {
		open: boolean;
		event: EventSummary;
		onclose: () => void;
		onregistered: () => void;
	}

	let { open, event, onclose, onregistered }: Props = $props();

	const acceptStore = new AcceptEventStore();
	let saving = $state(false);

	const me = $derived(session.user);
	const online = $derived(isVirtualLink(event.locationName));
	const when = $derived(
		`${new Date(event.eventStartDate).toLocaleDateString('en-US', {
			weekday: 'short',
			month: 'short',
			day: 'numeric'
		})} · ${formatTime(event.eventStartDate)}`
	);

	async function register() {
		saving = true;
		const outcome = await runMutation(
			() => acceptStore.mutate({ input: { eventId: event.id } }),
			(d) => d.acceptEvent,
			"Couldn't register you for this event"
		);
		saving = false;
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		toast.success(`You're going to ${event.eventName}`);
		onregistered();
		onclose();
	}
</script>

<Modal {open} {onclose} title="Register for this event">
	<div class="space-y-5">
		<div class="flex items-center gap-3">
			<EventCover
				pictureUrl={event.pictureUrl}
				seed={event.id}
				class="size-16 shrink-0 rounded-xl"
			/>
			<div class="min-w-0 space-y-1">
				<p class="truncate font-semibold text-lk-black-900">{event.eventName}</p>
				<p class="flex items-center gap-1.5 text-sm text-lk-black-500">
					<HugeiconsIcon icon={Calendar03Icon} size={14} color="currentColor" strokeWidth={1.8} />
					{when}
				</p>
				{#if event.locationName.trim()}
					<p class="flex min-w-0 items-center gap-1.5 text-sm text-lk-black-500">
						<HugeiconsIcon
							icon={online ? Video01Icon : Location01Icon}
							size={14}
							color="currentColor"
							strokeWidth={1.8}
						/>
						<span class="truncate"
							>{online ? 'Online event' : splitLocation(event.locationName).name}</span
						>
					</p>
				{/if}
			</div>
		</div>

		{#if me}
			<div class="space-y-2">
				<p class="text-sm font-medium text-lk-black-900">Registering as</p>
				<div class="flex items-center gap-3 rounded-xl bg-lk-black-900/4 px-3 py-2.5">
					<UserAvatar
						firstName={me.firstname}
						lastName={me.lastname}
						photoUrl={me.profilePictureUrl}
						size="sm"
					/>
					<div class="min-w-0">
						<p class="truncate text-sm font-medium text-lk-black-900">
							{me.firstname}
							{me.lastname}
						</p>
						<p class="truncate text-xs text-lk-black-400">{me.email}</p>
					</div>
				</div>
				<p class="text-xs text-lk-black-400">
					The host will see your name and email on the guest list.
				</p>
			</div>
		{/if}
	</div>

	{#snippet footer()}
		<Button variant="secondary" onclick={onclose}>Cancel</Button>
		<Button variant="primary" loading={saving} onclick={register}>Register</Button>
	{/snippet}
</Modal>
