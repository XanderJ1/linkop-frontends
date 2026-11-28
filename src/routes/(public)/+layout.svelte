<script lang="ts">
	import { Toaster } from 'svelte-sonner';
	import { page } from '$app/state';
	import { auth, login } from '#stores/auth.store.svelte.js';
	import { syncSession } from '#stores/session.store.svelte.js';
	import { Logo, ThemeToggle } from '#lib';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Signed-in visitors get their profile loaded so the page can greet them and show their RSVP
	$effect(() => {
		if (auth.isAuthenticated && auth.currentUserId) syncSession();
	});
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

<div class="relative isolate min-h-screen">
	<div class="lk-wash"></div>
	<header class="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
		<a href="/" aria-label="LinkOp home"><Logo size={30} /></a>
		{#if auth.isAuthenticated}
			<a
				href="/planner"
				class="text-sm font-medium text-lk-black-500 transition-colors hover:text-lk-black-900"
			>
				Open LinkOp
			</a>
		{:else if auth.authReady}
			<button
				type="button"
				onclick={() => login(page.url.pathname + page.url.search)}
				class="cursor-pointer text-sm font-medium text-lk-black-500 transition-colors hover:text-lk-black-900"
			>
				Sign in
			</button>
		{/if}
	</header>
	<main class="mx-auto w-full max-w-205 px-4 pt-6 pb-16 sm:px-6">
		{@render children()}
	</main>
</div>
