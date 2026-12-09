<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { session } from '#stores/session.store.svelte.js';
	import { saveProfileChanges } from '#stores/saveProfile.js';
	import { profile } from '#stores/profile.store.svelte.js';
	import { Button, UserAvatar } from '#lib';

	let firstName = $state(session.user?.firstname ?? '');
	let lastName = $state(session.user?.lastname ?? '');
	let phoneNumber = $state(session.user?.phoneNumber ?? '');
	let saving = $state(false);

	const dirty = $derived(
		firstName !== session.user?.firstname ||
			lastName !== session.user?.lastname ||
			phoneNumber !== (session.user?.phoneNumber ?? '')
	);

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (saving || !session.user) return;
		if (!firstName.trim() || !lastName.trim()) {
			toast.error('Fill in your first and last name');
			return;
		}
		saving = true;
		const subject = session.user.keycloakSub;
		const outcome = await saveProfileChanges(subject, {
			firstName: firstName.trim(),
			lastName: lastName.trim(),
			phoneNumber: phoneNumber.trim()
		});
		saving = false;
		if (session.user?.keycloakSub !== subject) return;
		if (!outcome.ok) {
			toast.error(outcome.message);
			return;
		}
		if (outcome.profile) {
			session.user = outcome.profile;
			firstName = outcome.profile.firstname;
			lastName = outcome.profile.lastname;
			phoneNumber = outcome.profile.phoneNumber ?? '';
		}
		toast.success('Profile updated');
	}
</script>

<section class="lk-card">
	<div class="p-6">
		<div class="flex items-center gap-4">
			<UserAvatar
				firstName={session.user?.firstname}
				lastName={session.user?.lastname}
				photoUrl={profile.photoUrl}
				size="lg"
			/>
			<div>
				<p class="font-display text-xl font-bold">
					{session.user?.firstname}
					{session.user?.lastname}
				</p>
				<p class="text-sm text-lk-black-400">{session.user?.email}</p>
			</div>
		</div>

		<form class="mt-6 grid gap-4 sm:grid-cols-2" onsubmit={save}>
			<div>
				<label for="pf-first" class="lk-label">First name</label>
				<input id="pf-first" class="lk-input" bind:value={firstName} disabled={saving} />
			</div>
			<div>
				<label for="pf-last" class="lk-label">Last name</label>
				<input id="pf-last" class="lk-input" bind:value={lastName} disabled={saving} />
			</div>
			<div class="sm:col-span-2">
				<label for="pf-phone" class="lk-label">Phone number</label>
				<input
					id="pf-phone"
					type="tel"
					autocomplete="tel"
					class="lk-input"
					placeholder="+1 555 010 2030"
					bind:value={phoneNumber}
					disabled={saving}
				/>
				<p class="mt-1 text-xs text-lk-black-400">
					Your email comes from your login and is changed in your account settings.
				</p>
			</div>
			<div class="flex justify-end sm:col-span-2">
				<Button type="submit" variant="primary" disabled={!dirty} loading={saving}
					>Save profile</Button
				>
			</div>
		</form>
	</div>
</section>
