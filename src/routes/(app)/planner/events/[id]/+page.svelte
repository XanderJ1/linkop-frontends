<script lang="ts">
	import { EventDetail } from '#features/planner';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
</script>

<div class="mx-auto max-w-205">
	<EventDetail eventId={params.id} />
</div>
