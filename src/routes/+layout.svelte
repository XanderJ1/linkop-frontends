<script lang="ts">
	// import '@fontsource-variable/geist';
	import '@fontsource/poppins/400.css';
	import '@fontsource/poppins/500.css';
	import '@fontsource/poppins/600.css';
	import '@fontsource-variable/geist-mono';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { page } from '$app/state';
	import { initAuth } from '#stores/auth.store.svelte.js';
	import { isGuestInvitationLink } from '../features/planner/events/services/guestInvitation';

	let { children }: LayoutProps = $props();

	// Email invitations need no Keycloak. Initialize it when the visitor later
	// navigates into the app, where the usual authentication guards still apply.
	$effect(() => {
		if (!isGuestInvitationLink(page.url)) void initAuth();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
