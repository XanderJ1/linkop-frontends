<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowUpRight01Icon, Logout01Icon } from '@hugeicons/core-free-icons';
	import ProfileCard from './ProfileCard.svelte';
	import { logout, openAccountConsole } from '#stores/auth.store.svelte.js';
	import { resetSession } from '#stores/session.store.svelte.js';
	import { Button, PageHeader } from '#lib';
</script>

<div class="space-y-6">
	<PageHeader title="Settings" description="How you show up on LinkOp." />

	<ProfileCard />

	<section class="lk-card flex flex-wrap items-center justify-between gap-4 p-6">
		<div>
			<h2 class="text-lg font-bold">Email templates</h2>
			<p class="mt-0.5 text-sm text-lk-black-400">
				Add HTML templates for invitations and event updates, with a preview and placeholder
				mappings.
			</p>
		</div>
		<Button variant="secondary" href="/planner/templates">View templates</Button>
	</section>

	<section class="lk-card flex flex-wrap items-center justify-between gap-4 p-6">
		<div>
			<h2 class="text-lg font-bold">Password & security</h2>
			<p class="mt-0.5 text-sm text-lk-black-400">
				Your sign-in is managed by your LinkOp account. Change your password or phone number there.
			</p>
		</div>
		<Button variant="secondary" onclick={() => openAccountConsole()}>
			Manage account
			<HugeiconsIcon icon={ArrowUpRight01Icon} size={15} color="currentColor" strokeWidth={2} />
		</Button>
	</section>

	<section class="lk-card flex flex-wrap items-center justify-between gap-4 p-6">
		<div>
			<h2 class="text-lg font-bold">Sign out</h2>
			<p class="mt-0.5 text-sm text-lk-black-400">See you at the next one.</p>
		</div>
		<Button
			variant="softdanger"
			onclick={() => {
				resetSession();
				logout();
			}}
		>
			<HugeiconsIcon icon={Logout01Icon} size={15} color="currentColor" strokeWidth={2} />
			Log out
		</Button>
	</section>
</div>
