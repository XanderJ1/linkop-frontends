<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Mail01Icon,
		Megaphone01Icon,
		Message01Icon,
		Notification03Icon
	} from '@hugeicons/core-free-icons';
	import EventReminders from '../../../reminders/components/EventReminders.svelte';
	import SendUpdateModal from './SendUpdateModal.svelte';
	import { isUpcoming, type EventSummary } from '../../services/types';
	import { UserAvatar } from '#lib';

	interface Props {
		event: EventSummary;
		/** Opens the reminder scheduler; bound so the overview checklist can open it too */
		addingReminder?: boolean;
		addingUpdate?: boolean;
	}

	let {
		event,
		addingReminder = $bindable(false),
		addingUpdate = $bindable(false)
	}: Props = $props();

	const CHANNELS = [
		{ icon: Notification03Icon, label: 'In-app', ready: true },
		{ icon: Mail01Icon, label: 'Email', ready: true },
		{ icon: Message01Icon, label: 'SMS', ready: false }
	];
</script>

<div class="space-y-8">
	<section class="space-y-3">
		<button
			type="button"
			onclick={() => (addingUpdate = true)}
			class="lk-card flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition-colors hover:border-lk-black-300"
		>
			{#if event.creator}
				<UserAvatar
					firstName={event.creator.firstname}
					lastName={event.creator.lastname}
					photoUrl={event.creator.profilePictureUrl}
					size="sm"
				/>
			{/if}
			<span class="flex-1 text-lk-black-400">Send an update to your guests…</span>
			<span class="grid size-9 place-items-center rounded-full bg-lk-red-600/10 text-lk-red-600">
				<HugeiconsIcon icon={Megaphone01Icon} size={17} color="currentColor" strokeWidth={1.8} />
			</span>
		</button>

		<div
			class="rounded-2xl border border-dashed border-lk-black-200 p-4 dark:border-lk-black-900/20"
		>
			<p class="text-sm font-medium text-lk-black-900">Keep everyone in the loop</p>
			<p class="mt-1 text-sm text-lk-black-500">
				Updates reach everyone on the guest list. Use them for changes of plan, what to bring, or a
				last call.
			</p>
			<div class="mt-3 flex flex-wrap gap-1.5">
				{#each CHANNELS as channel (channel.label)}
					<span
						class="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium {channel.ready
							? 'bg-lk-red-600/10 text-lk-red-600'
							: 'bg-lk-black-900/6 text-lk-black-400'}"
					>
						<HugeiconsIcon icon={channel.icon} size={13} color="currentColor" strokeWidth={2} />
						{channel.label}{channel.ready ? '' : ' · soon'}
					</span>
				{/each}
			</div>
		</div>
	</section>

	<EventReminders
		eventId={event.id}
		eventStartDate={event.eventStartDate}
		isHost
		upcoming={isUpcoming(event)}
		bind:adding={addingReminder}
	/>
</div>

<SendUpdateModal {event} open={addingUpdate} onclose={() => (addingUpdate = false)} />
