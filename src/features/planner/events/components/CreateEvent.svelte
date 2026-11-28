<script lang="ts">
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import { CreateEventStore } from '$houdini';
	import EventForm from './create/EventForm.svelte';
	import type { EventFormValues } from '../services/types';
	import { clearEventDraft } from '../services/eventDraft';
	import { runMutation } from '#lib';
	import { createEventInput } from '../services/eventRequests';

	interface Props {
		/** Template to pre-fill, e.g. from `?template=party` */
		templateId?: string | null;
	}

	let { templateId = null }: Props = $props();

	const createStore = new CreateEventStore();

	async function handleCreate(values: EventFormValues) {
		const outcome = await runMutation(
			() => createStore.mutate({ input: createEventInput(values) }),
			(d) => d.createEvent,
			"Couldn't create your event"
		);
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		clearEventDraft();
		toast.success(`${values.name.trim()} is on the calendar 🎉`);
		// createEvent doesn't return the new id, so land on the list
		goto('/planner/events');
	}
</script>

<h1 class="sr-only">Create an event</h1>

<EventForm
	submitLabel="Create Event"
	{templateId}
	keepDraft
	onsubmit={handleCreate}
	oncancel={() => {
		clearEventDraft();
		history.back();
	}}
/>
