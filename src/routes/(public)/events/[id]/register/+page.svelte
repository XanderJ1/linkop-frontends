<script lang="ts">
	import { PublicEvent } from '#features/planner';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
</script>

<PublicEvent eventId={params.id} mode="register" />
