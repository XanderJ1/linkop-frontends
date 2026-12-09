<script lang="ts">
	import { untrack } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Cancel01Icon } from '@hugeicons/core-free-icons';
	import { toast } from 'svelte-sonner';
	import { UpdateEventStore } from '$houdini';
	import { updateEventInput } from '../../services/eventRequests';
	import EventForm from '../create/EventForm.svelte';
	import type { EventFormValues, EventSummary } from '../../services/types';
	import { Backdrop, runMutation, toDatetimeLocalValue } from '#lib';

	interface Props {
		open: boolean;
		event: EventSummary;
		/** Called after a successful save, e.g. to reload the event */
		onsaved?: () => void;
	}

	let { open = $bindable(), event, onsaved }: Props = $props();

	const updateStore = new UpdateEventStore();
	const savedPin = $derived(event.eventLocation ?? null);

	// A fresh form each time it opens, so a cancelled edit leaves nothing behind
	let session = $state(0);
	$effect(() => {
		if (open) untrack(() => session++);
	});

	// The page behind stays put while the panel is open
	$effect(() => {
		if (!open) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = previous;
		};
	});

	// Escape closes the panel, unless a layer on top of it (calendar, theme list) takes it first
	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !open) return;
		const layerOnTop = document.querySelector(
			'[role="dialog"][aria-modal="true"]:not(#edit-event-panel), [aria-label="Themes"]:not([inert])'
		);
		if (!layerOnTop) open = false;
	}

	async function save(values: EventFormValues) {
		const outcome = await runMutation(
			() => updateStore.mutate({ input: updateEventInput(event, values) }),
			(d) => d.updateEvent,
			"Couldn't save your changes"
		);
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		if (outcome.message.includes('guest notifications could not be sent')) {
			toast.warning(outcome.message, {
				description:
					'Use Send an update in the Updates tab to notify guests. Saving unchanged details will not resend notifications.',
				duration: 10000
			});
		} else {
			toast.success(outcome.message || 'Changes saved');
		}
		open = false;
		onsaved?.();
	}
</script>

<svelte:window {onkeydown} />

<!-- Blocks the page without closing on click, so edits aren't lost by accident -->
<Backdrop {open} class="z-50" />

<!-- No transform while open (translate-none), so the theme list inside can position itself on the screen -->
<div
	id="edit-event-panel"
	class="fixed inset-y-4 right-4 z-50 w-[min(34rem,calc(100%-2rem))] overflow-hidden rounded-3xl border border-lk-black-100 shadow-card-hover transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:border-lk-black-900/15
		{open
		? 'translate-none opacity-100'
		: 'pointer-events-none translate-x-[calc(100%+2rem)] opacity-0'}"
	inert={!open}
	role="dialog"
	aria-modal="true"
	aria-label="Edit {event.eventName}"
	style="background: linear-gradient(160deg, var(--lk-minimal-from), var(--lk-minimal-to))"
>
	<button
		type="button"
		onclick={() => (open = false)}
		aria-label="Close"
		class="absolute top-4 right-4 z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-lk-black-900/6 text-lk-black-900 backdrop-blur-md transition-colors hover:bg-lk-black-900/10"
	>
		<HugeiconsIcon icon={Cancel01Icon} size={15} color="currentColor" strokeWidth={2} />
	</button>

	<!-- The plain Minimal backdrop, so the glass fields read; the theme shows on the cover -->
	<div class="h-full overflow-y-auto overscroll-contain px-5 pt-14 pb-6 sm:px-6">
		<p class="mb-4 text-sm text-lk-black-500">
			Saving changes automatically notifies guests with pending or accepted invitations.
		</p>
		{#key session}
			<EventForm
				mode="edit"
				inPanel
				submitLabel="Save changes"
				initial={{
					name: event.eventName,
					category: event.category as EventFormValues['category'],
					description: event.eventDescription,
					date: toDatetimeLocalValue(event.eventStartDate),
					endDate: toDatetimeLocalValue(event.eventEndDate),
					location: event.locationName,
					imageUrl: event.pictureUrl,
					privacy: event.privacy === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC',
					latitude: savedPin?.latitude ?? null,
					longitude: savedPin?.longitude ?? null
				}}
				pinLocked={!savedPin}
				onsubmit={save}
				oncancel={() => (open = false)}
			/>
		{/key}
	</div>
</div>
