<script lang="ts">
	import { page } from '$app/state';
	import { EditEmailTemplate } from '#features/planner';
</script>

<svelte:head><title>Edit email template · LinkOp</title></svelte:head>

<div class="mx-auto max-w-205">
	<EditEmailTemplate templateId={page.params.templateId ?? ''} />
</div>
