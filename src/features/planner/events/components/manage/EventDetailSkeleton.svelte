<script lang="ts">
	import { Skeleton } from '#lib';
</script>

<div class="grid gap-8 md:grid-cols-[300px_minmax(0,1fr)]">
	<Skeleton animation="pulse" variant="block" height="300px" rounded="var(--radius-2xl)" />
	<div class="space-y-4">
		<Skeleton animation="pulse" delay={80} width="20%" height="14px" rounded="999px" />
		<Skeleton animation="pulse" delay={140} width="80%" height="36px" rounded="999px" />
		<Skeleton animation="pulse" delay={200} width="50%" height="16px" rounded="999px" />
		<Skeleton animation="pulse" delay={260} width="40%" height="16px" rounded="999px" />
		<Skeleton
			animation="pulse"
			delay={320}
			variant="block"
			height="120px"
			rounded="var(--radius-2xl)"
		/>
	</div>
</div>
