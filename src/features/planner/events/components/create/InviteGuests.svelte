<script lang="ts">
	import { untrack } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		ArrowRight01Icon,
		Cancel01Icon,
		Mail01Icon,
		UserAdd01Icon
	} from '@hugeicons/core-free-icons';
	import { FetchInvitableUsersStore, FindUserByEmailStore } from '$houdini';
	import UserPicker from '../manage/UserPicker.svelte';
	import { Modal, Button, UserAvatar } from '#lib';
	import { session } from '#stores/session.store.svelte.js';
	import type { GuestContact, PersonSummary } from '../../services/types';
	import { normalizeGuestEmail, normalizeGuestPhone } from '../../services/eventRequests';

	interface Props {
		value: string[];
		contacts?: GuestContact[];
		/** Light text for dark themes */
		dark?: boolean;
	}

	let { value = $bindable(), contacts = $bindable([]), dark = false }: Props = $props();

	let open = $state(false);
	let dialogSession = 0;
	let picked = $state<string[]>([]);
	let pickedContacts = $state<GuestContact[]>([]);

	// Shares the picker's cached list, so the row can show who's been picked
	const usersStore = new FetchInvitableUsersStore();
	// Fetch once: reading the store here would rerun this on every fetch update and loop forever
	let fetched = false;
	$effect(() => {
		if (!value.length || fetched) return;
		fetched = true;
		untrack(() => usersStore.fetch({ policy: 'CacheOrNetwork' }).catch(() => {}));
	});
	const listed = $derived($usersStore.data?.fetchUsers?.nodes ?? []);

	// People found by email who may be missing from the picker's list
	let byEmail = $state<PersonSummary[]>([]);
	function emailPerson(id: string): PersonSummary | undefined {
		return id.startsWith('email:')
			? { id, firstname: id.slice(6), lastname: '', email: id.slice(6) }
			: undefined;
	}
	const find = (id: string) =>
		listed.find((u) => u.id === id) ?? byEmail.find((u) => u.id === id) ?? emailPerson(id);
	const people = $derived(value.map(find).filter((u) => !!u));
	const extraPicks = $derived(
		picked.map(find).filter((u): u is PersonSummary => !!u && !listed.some((l) => l.id === u.id))
	);

	const emailStore = new FindUserByEmailStore();
	const me = $derived(session.user?.id);
	let email = $state('');
	let phoneNumber = $state('');
	let phoneError = $state<string | null>(null);
	let phoneField = $state<HTMLInputElement>();
	const inputId = $props.id();
	let looking = $state(false);
	let note = $state<{ text: string; error: boolean } | null>(null);

	async function addEmail(): Promise<boolean> {
		if (looking) return false;
		const attempt = dialogSession;
		const typed = email.trim();
		const normalized = normalizeGuestEmail(typed);
		if (!normalized) {
			note = { text: 'Enter a full email address, like jamie@example.com', error: true };
			return false;
		}
		let phone: string | null;
		try {
			phone = normalizeGuestPhone(phoneNumber);
		} catch (cause) {
			phoneError = cause instanceof Error ? cause.message : 'Check the phone number.';
			phoneField?.focus();
			return false;
		}
		looking = true;
		note = null;
		phoneError = null;
		try {
			const { data, errors } = await emailStore.fetch({
				variables: { emails: [...new Set([typed, normalized])] },
				policy: 'NetworkOnly'
			});
			if (!open || attempt !== dialogSession) return false;
			if (errors?.length || !data?.fetchUsers) throw new Error('Email lookup failed');
			const user = data?.fetchUsers?.nodes?.[0];
			if (normalized === session.user?.email.toLowerCase() || (user && user.id === me)) {
				note = { text: "That's you, you're already the host", error: true };
				return false;
			} else if (!user) {
				const id = `email:${normalized}`;
				if (!picked.includes(id)) picked = [...picked, id];
				pickedContacts = [
					...pickedContacts.filter((guest) => guest.email !== normalized),
					{ email: normalized, phoneNumber: phone }
				];
				note = { text: `Added ${typed}`, error: false };
				email = '';
				phoneNumber = '';
			} else {
				if (!byEmail.some((u) => u.id === user.id)) byEmail = [...byEmail, user];
				if (!picked.includes(user.id)) picked = [...picked, user.id];
				note = {
					text: `Added ${user.firstname} ${user.lastname}.${phone ? ' LinkOp members use the phone number in their profile.' : ''}`,
					error: false
				};
				email = '';
				phoneNumber = '';
			}
			return true;
		} catch {
			if (open && attempt === dialogSession)
				note = { text: "Couldn't look that email up, try again", error: true };
			return false;
		} finally {
			looking = false;
		}
	}

	const muted = $derived(dark ? 'text-lk-white/75' : 'text-lk-black-400 dark:text-lk-black-600');

	function start() {
		dialogSession++;
		picked = [...value];
		pickedContacts = contacts.map((guest) => ({ ...guest }));
		email = '';
		phoneNumber = '';
		phoneError = null;
		note = null;
		open = true;
	}

	async function done() {
		if (looking) return;
		const attempt = dialogSession;
		if ((email.trim() || phoneNumber.trim()) && !(await addEmail())) return;
		if (!open || attempt !== dialogSession) return;
		value = [...picked];
		contacts = pickedContacts.filter((guest) => picked.includes(`email:${guest.email}`));
		open = false;
	}
</script>

<button
	type="button"
	onclick={start}
	class="group flex w-full cursor-pointer items-center gap-3 text-left"
>
	<span class={muted}>
		<HugeiconsIcon icon={UserAdd01Icon} size={18} color="currentColor" strokeWidth={1.8} />
	</span>
	<span class="min-w-0 flex-1">
		<span class="block text-sm font-medium {dark ? 'text-lk-white' : 'text-lk-black-900'}">
			{value.length
				? `${value.length} ${value.length === 1 ? 'guest' : 'guests'} invited`
				: 'Add invites'}
		</span>
		<span class="block truncate text-xs {muted}">
			{value.length ? 'Invites go out when the event is created' : 'Pick people or add an email'}
		</span>
	</span>
	{#if people.length}
		<span class="flex -space-x-2">
			{#each people.slice(0, 3) as person (person.id)}
				<UserAvatar
					firstName={person.firstname}
					lastName={person.lastname}
					photoUrl={person.profilePictureUrl}
					size="xs"
					tone="grey"
				/>
			{/each}
		</span>
	{/if}
	<span class="{muted} transition-transform duration-200 group-hover:translate-x-0.5">
		<HugeiconsIcon icon={ArrowRight01Icon} size={16} color="currentColor" strokeWidth={2} />
	</span>
</button>

<Modal
	{open}
	onclose={() => (open = false)}
	tone={dark ? 'dark' : 'light'}
	title="Who's coming?"
	description="Pick people or add them by email. They'll get their invite once the event is created."
>
	{#if open}
		<div class="space-y-4">
			<div class="space-y-2">
				<label
					for="{inputId}-email"
					class="block text-sm font-medium {dark ? 'text-lk-white' : 'text-lk-black-900'}"
					>Invite by email</label
				>
				<div class="flex gap-2">
					<div
						class="flex min-w-0 flex-1 items-center gap-2 rounded-full border px-3.5 transition-colors {dark
							? 'border-lk-white/15 bg-lk-white/10 text-lk-white focus-within:border-lk-white/40'
							: 'border-lk-black-200 bg-lk-white text-lk-black-900 focus-within:border-lk-black-400'}"
					>
						<span class={muted}>
							<HugeiconsIcon icon={Mail01Icon} size={16} color="currentColor" strokeWidth={1.8} />
						</span>
						<input
							id="{inputId}-email"
							type="email"
							autocomplete="email"
							disabled={looking}
							bind:value={email}
							oninput={() => (note = null)}
							onkeydown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									addEmail();
								}
							}}
							placeholder="Invite by email"
							aria-invalid={!!note?.error}
							aria-describedby={note ? `${inputId}-note` : undefined}
							class="min-h-11 w-full border-0 bg-transparent p-0 text-base focus:ring-0 focus:outline-none {dark
								? 'placeholder:text-lk-white/60'
								: 'placeholder:text-lk-black-400'}"
						/>
					</div>
				</div>
				<label
					for="{inputId}-phone"
					class="block text-sm font-medium {dark ? 'text-lk-white' : 'text-lk-black-900'}"
					>Phone number <span class="font-normal {muted}">(optional)</span></label
				>
				<p id="{inputId}-phone-help" class="text-xs {muted}">
					For guests without a LinkOp account. Include a country code for SMS, like +233 20 123
					4567.
				</p>
				<input
					id="{inputId}-phone"
					type="tel"
					autocomplete="tel"
					bind:this={phoneField}
					bind:value={phoneNumber}
					disabled={looking}
					aria-invalid={!!phoneError}
					aria-describedby={`${inputId}-phone-help${phoneError ? ` ${inputId}-phone-error` : ''}`}
					oninput={() => (phoneError = null)}
					onkeydown={(e) => {
						if (e.key === 'Enter') {
							e.preventDefault();
							addEmail();
						}
					}}
					class="min-h-11 w-full rounded-full border px-3.5 text-base {dark
						? 'border-lk-white/15 bg-lk-white/10 text-lk-white'
						: 'border-lk-black-200 bg-lk-white text-lk-black-900'}"
				/>
				{#if phoneError}<p
						id="{inputId}-phone-error"
						role="alert"
						class="text-xs {dark ? 'text-lk-white' : 'text-lk-red-600'}"
					>
						{phoneError}
					</p>{/if}
				<Button
					variant="secondary"
					fullWidth
					size="lg"
					loading={looking}
					disabled={!email.trim() && !phoneNumber.trim()}
					onclick={addEmail}>Add guest</Button
				>
				{#if note}
					<p
						id="{inputId}-note"
						class="px-1 text-xs {note.error
							? dark
								? 'text-lk-white/75'
								: 'text-lk-red-600'
							: muted}"
						role="status"
					>
						{note.text}
					</p>
				{/if}
			</div>

			{#if extraPicks.length}
				<ul class="flex flex-wrap gap-1.5">
					{#each extraPicks as person (person.id)}
						<li
							class="flex items-center gap-2 rounded-full py-1 pr-1.5 pl-1 text-xs font-medium {dark
								? 'bg-lk-white/10 text-lk-white'
								: 'bg-lk-black-900/6 text-lk-black-900'}"
						>
							<UserAvatar
								firstName={person.firstname}
								lastName={person.lastname}
								photoUrl={person.profilePictureUrl}
								size="xs"
								tone="grey"
							/>
							<span class="min-w-0 break-all"
								>{person.email ?? `${person.firstname} ${person.lastname}`}
								{#if person.id.startsWith('email:') && pickedContacts.find((guest) => guest.email === person.id.slice(6))?.phoneNumber}
									<span class="block font-normal {muted}"
										>{pickedContacts.find((guest) => guest.email === person.id.slice(6))
											?.phoneNumber}</span
									>
								{/if}
							</span>
							<button
								type="button"
								onclick={() => (picked = picked.filter((id) => id !== person.id))}
								aria-label="Remove {person.firstname}"
								class="cursor-pointer rounded-full p-0.5 transition-opacity hover:opacity-70 {muted}"
							>
								<HugeiconsIcon icon={Cancel01Icon} size={12} color="currentColor" strokeWidth={2} />
							</button>
						</li>
					{/each}
				</ul>
			{/if}

			<UserPicker bind:selected={picked} exclude={me ? [me] : []} />
		</div>
	{/if}

	{#snippet footer()}
		<div class="flex w-full flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
			<Button variant="secondary" size="lg" onclick={() => (open = false)}>Cancel</Button>
			<Button variant="primary" size="lg" loading={looking} onclick={done}>
				{picked.length ? `Add ${picked.length}` : 'Done'}
			</Button>
		</div>
	{/snippet}
</Modal>
