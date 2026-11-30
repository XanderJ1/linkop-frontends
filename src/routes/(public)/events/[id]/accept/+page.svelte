<script lang="ts">
	import { GuestInvitation, PublicEvent } from '#features/planner';
	import type { PageProps } from './$types';

	let { params, data }: PageProps = $props();
</script>

<svelte:head>
	<title>Accept invitation · LinkOp</title>
	<meta name="robots" content="noindex,nofollow" />
	<meta name="referrer" content="no-referrer" />
</svelte:head>

{#if data.invitation.kind === 'account'}
	<PublicEvent eventId={params.id} mode="accept" />
{:else}
	{#key data.invitation}
		<GuestInvitation invitation={data.invitation} />
	{/key}
{/if}
