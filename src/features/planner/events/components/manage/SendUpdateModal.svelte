<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { Button, Modal } from '#lib';
	import type { EventSummary } from '../../services/types';
	import {
		MAX_UPDATE_LENGTH,
		sendUpdateInput,
		updateRecipientCount
	} from '../../services/updateRequests';
	import { sendEventUpdate } from '../../services/sendEventUpdate';

	interface Props {
		open: boolean;
		event: EventSummary;
		onclose: () => void;
	}
	let { open, event, onclose }: Props = $props();
	let message = $state('');
	let sending = $state(false);
	let error = $state<string | null>(null);
	const formId = $props.id();
	const messageId = `${formId}-message`;
	const errorId = `${formId}-error`;
	const recipientCount = $derived(updateRecipientCount(event.guests));

	async function send(e: SubmitEvent) {
		e.preventDefault();
		if (sending) return;
		if (!recipientCount) {
			error = 'Updates need at least one guest with a pending or accepted invitation.';
			return;
		}
		try {
			sendUpdateInput(event.id, message);
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Check your message before sending.';
			return;
		}
		error = null;
		sending = true;
		const outcome = await sendEventUpdate(event.id, message);
		sending = false;
		if (!outcome.ok) {
			error = outcome.message;
			return;
		}
		message = '';
		toast.success('Update sent to your guests');
		onclose();
	}
</script>

<Modal
	{open}
	onclose={() => {
		if (!sending) onclose();
	}}
	title="Send an update"
	description={event.eventName}
>
	<form id={formId} onsubmit={send} class="space-y-4" aria-busy={sending}>
		<p class="text-sm text-lk-black-500">
			{recipientCount
				? `Send to ${recipientCount} ${recipientCount === 1 ? 'guest' : 'guests'} with pending or accepted invitations. Guests with an email address receive email updates; members also get an in-app notification. SMS is available for recipients with a phone number when enabled by the server.`
				: 'Updates need at least one guest with a pending or accepted invitation.'}
		</p>
		<div class="space-y-2">
			<label for={messageId} class="block text-sm font-medium text-lk-black-900">Your message</label
			>
			<textarea
				id={messageId}
				bind:value={message}
				disabled={sending}
				rows="6"
				maxlength={MAX_UPDATE_LENGTH}
				oninput={() => (error = null)}
				aria-invalid={!!error}
				aria-describedby={error ? `${messageId}-count ${errorId}` : `${messageId}-count`}
				placeholder="A change of plan, what to bring, or a quick reminder…"
				class="w-full resize-y rounded-xl border border-lk-black-200 bg-lk-white px-3.5 py-3 text-sm text-lk-black-900 focus:border-lk-black-500 focus:ring-lk-black-500"
			></textarea>
			<p id="{messageId}-count" class="text-right text-xs text-lk-black-400">
				{message.length}/{MAX_UPDATE_LENGTH}
			</p>
		</div>
		{#if error}
			<p id={errorId} role="alert" class="text-sm text-lk-red-600">{error}</p>
		{/if}
	</form>
	{#snippet footer()}
		<div class="flex w-full flex-wrap justify-end gap-2.5">
			<Button variant="secondary" disabled={sending} onclick={onclose}>Cancel</Button>
			<button
				type="submit"
				form={formId}
				disabled={sending || !recipientCount}
				class="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full bg-lk-black-900 px-4 py-2 text-sm font-medium text-lk-white transition-colors hover:bg-lk-black-700 disabled:cursor-default disabled:opacity-50"
				>{sending ? 'Sending…' : 'Send update'}</button
			>
		</div>
	{/snippet}
</Modal>
