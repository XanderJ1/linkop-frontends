<script lang="ts">
	import { page } from '$app/state';
	import { CreateEvent } from '#features/planner';
</script>

<svelte:head><title>New event · LinkOp</title></svelte:head>

<div class="mx-auto max-w-224">
	<CreateEvent templateId={page.url.searchParams.get('template')} />
</div>
