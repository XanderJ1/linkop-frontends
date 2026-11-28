<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { FindUserByEmailStore, InviteGuestStore } from '$houdini';
	import { invitees } from '../../services/eventRequests';
	import { session } from '#stores/session.store.svelte.js';
	import UserPicker from './UserPicker.svelte';
	import { Modal, Button, runMutation } from '#lib';

	interface Props {
		open: boolean;
		eventId: string;
		hostId: string;
		currentGuestIds: string[];
		currentGuestEmails: string[];
		onclose: () => void;
		onsaved: () => void;
	}

	let { open, eventId, hostId, currentGuestIds, currentGuestEmails, onclose, onsaved }: Props =
		$props();

	const updateStore = new InviteGuestStore();
	const emailStore = new FindUserByEmailStore();
	let selected = $state<string[]>([]);
	let addedByEmail = $state<{ id: string; email: string }[]>([]);
	let saving = $state(false);
	let email = $state('');
	let looking = $state(false);
	let note = $state<string | null>(null);
	const emailInputId = $props.id();
	const invitedEmails = $derived(currentGuestEmails.map((value) => value.trim().toLowerCase()));

	$effect(() => {
		if (open) {
			selected = [];
			addedByEmail = [];
			email = '';
			note = null;
		}
	});

	// The backend only adds guests (it has no way to remove one) and rejects
	// duplicates, so existing guests are locked and only new picks are sent.
	const newGuestIds = $derived(selected.filter((id) => !currentGuestIds.includes(id)));
	const selectedEmails = $derived(addedByEmail.filter((guest) => selected.includes(guest.id)));

	async function addEmail() {
		if (looking || saving) return;
		const typed = email.trim();
		const normalized = typed.toLowerCase();
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed)) {
			note = 'Enter a full email address, like jamie@example.com';
			return;
		}
		if (invitedEmails.includes(normalized)) {
			note = 'This email is already invited.';
			return;
		}
		looking = true;
		note = null;
		try {
			const result = await emailStore.fetch({
				variables: { emails: [...new Set([typed, normalized])] },
				policy: 'NetworkOnly'
			});
			if (result.errors?.length || !result.data?.fetchUsers) throw new Error('Email lookup failed');
			const user = result.data.fetchUsers.nodes?.[0];
			if (user?.id === hostId || normalized === session.user?.email.toLowerCase()) {
				note = 'The host is already part of this event.';
				return;
			}
			const id = user?.id ?? `email:${normalized}`;
			if (currentGuestIds.includes(id) || selected.includes(id)) {
				note = 'This guest is already invited or selected.';
				return;
			}
			selected = [...selected, id];
			addedByEmail = [
				...addedByEmail.filter((guest) => guest.id !== id),
				{ id, email: normalized }
			];
			email = '';
		} catch {
			note = "Couldn't look that email up. Try again.";
		} finally {
			looking = false;
		}
	}

	async function save() {
		if (saving || looking) return;
		if (email.trim()) {
			note = 'Add the email address before sending your invites.';
			return;
		}
		if (newGuestIds.length === 0) {
			onclose();
			return;
		}
		saving = true;
		const guests = invitees(newGuestIds);
		const outcome = await runMutation(
			() =>
				updateStore.mutate({
					input: { eventId, guestListIds: guests.guestIds, guestListEmail: guests.guestListEmail }
				}),
			(d) => d.inviteGuest,
			"Couldn't update the guest list"
		);
		saving = false;
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		toast.success('Guest list updated — invites are out');
		onsaved();
		onclose();
	}
</script>

<Modal
	{open}
	{onclose}
	title="Who's coming?"
	description="Pick people or add an email. Guests can't be removed once they're invited."
>
	{#if open}
		<div class="space-y-4">
			<div class="space-y-2">
				<label for={emailInputId} class="block text-sm font-medium text-lk-black-900"
					>Invite by email</label
				>
				<div class="flex gap-2">
					<input
						id={emailInputId}
						type="email"
						autocomplete="email"
						bind:value={email}
						disabled={saving || looking}
						oninput={() => (note = null)}
						onkeydown={(event) => {
							if (event.key === 'Enter') {
								event.preventDefault();
								addEmail();
							}
						}}
						aria-invalid={!!note}
						aria-describedby={note ? `${emailInputId}-note` : undefined}
						placeholder="jamie@example.com"
						class="h-10 min-w-0 flex-1 rounded-full border border-lk-black-200 bg-lk-white px-3.5 text-sm text-lk-black-900 focus:border-lk-black-500 focus:ring-lk-black-500"
					/>
					<Button variant="secondary" loading={looking} disabled={saving} onclick={addEmail}
						>Add</Button
					>
				</div>
				{#if note}
					<p id="{emailInputId}-note" role="status" class="text-xs text-lk-red-600">{note}</p>
				{/if}
			</div>
			{#if selectedEmails.length}
				<ul class="space-y-1">
					{#each selectedEmails as guest (guest.id)}
						<li class="flex items-center justify-between gap-2 text-sm">
							<span class="min-w-0 truncate">{guest.email}</span>
							<button
								type="button"
								disabled={saving}
								onclick={() => (selected = selected.filter((value) => value !== guest.id))}
								aria-label="Remove {guest.email}"
								class="min-h-10 cursor-pointer px-2 text-lk-black-500 hover:text-lk-black-900"
								>Remove</button
							>
						</li>
					{/each}
				</ul>
			{/if}
			<UserPicker
				bind:selected
				exclude={[hostId]}
				locked={currentGuestIds}
				lockedEmails={invitedEmails}
			/>
		</div>
	{/if}

	{#snippet footer()}
		<Button variant="secondary" onclick={onclose}>Cancel</Button>
		<Button
			variant="primary"
			loading={saving}
			disabled={looking || newGuestIds.length === 0}
			onclick={save}
		>
			{newGuestIds.length > 0 ? `Invite ${newGuestIds.length}` : 'Invite'}
		</Button>
	{/snippet}
</Modal>
