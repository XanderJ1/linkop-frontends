<script lang="ts">
	import { EventManage } from '#features/planner';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
</script>

<div class="mx-auto max-w-205">
	<EventManage eventId={params.id} />
</div>
