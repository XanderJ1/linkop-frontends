<script lang="ts">
	import { Toaster } from 'svelte-sonner';
	import { page } from '$app/state';
	import { auth, login, logout } from '#stores/auth.store.svelte.js';
	import { session, syncSession, resetSession } from '#stores/session.store.svelte.js';
	import { AppLoader, Button, ThemeToggle, TopNav } from '#lib';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Send signed-out users to Keycloak, keeping the URL so they land back here
	$effect(() => {
		if (auth.authReady && !auth.isAuthenticated) {
			login(page.url.pathname + page.url.search);
		}
	});

	// Make sure a LinkOp profile exists for this Keycloak account
	$effect(() => {
		if (auth.isAuthenticated && auth.currentUserId) syncSession();
	});

	function retry() {
		resetSession();
		syncSession();
	}
</script>

<Toaster
	position="bottom-right"
	closeButton
	toastOptions={{
		duration: 5000,
		style:
			'background: var(--color-lk-white); color: var(--color-lk-black-900); border: 1px solid color-mix(in srgb, var(--color-lk-black-900) 6%, transparent); box-shadow: var(--shadow-card-hover); border-radius: 12px; font-family: inherit;'
	}}
/>

<ThemeToggle />

{#if !auth.authReady || !auth.isAuthenticated || !session.ready}
	<div class="flex min-h-screen items-center justify-center">
		<AppLoader />
	</div>
{:else if !session.user}
	<div class="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
		<h1 class="text-2xl font-bold">We couldn't get you in.</h1>
		<p class="max-w-sm text-sm text-lk-black-400">
			{session.error ?? 'Something went wrong while loading your profile.'} Make sure the LinkOp API is
			running, then try again.
		</p>
		<div class="flex flex-wrap items-center justify-center gap-2.5">
			<Button variant="primary" onclick={retry}>Try again</Button>
			<Button variant="secondary" onclick={() => logout()}>Log out</Button>
		</div>
	</div>
{:else}
	<div class="relative isolate min-h-screen">
		<div class="lk-wash"></div>
		<TopNav />
		<main class="mx-auto w-full max-w-6xl px-4 pt-12 pb-16 sm:px-6">
			{@render children()}
		</main>
	</div>
{/if}
