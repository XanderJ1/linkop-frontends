<script lang="ts">
	import { Skeleton } from '#lib';

	interface Props {
		count?: number;
	}

	let { count = 3 }: Props = $props();
</script>

<!-- Matches the list view: text on the left, cover on the right, no card frame -->
<div class="space-y-6 sm:pl-37">
	{#each Array(count) as _, i (i)}
		{@const delay = i * 120}
		<div class="flex items-center gap-4">
			<div class="flex-1 space-y-2.5">
				<Skeleton animation="pulse" {delay} width="25%" height="12px" rounded="999px" />
				<Skeleton animation="pulse" {delay} width="65%" height="18px" rounded="999px" />
				<Skeleton animation="pulse" {delay} width="45%" height="12px" rounded="999px" />
			</div>
			<Skeleton
				animation="pulse"
				{delay}
				variant="block"
				width="112px"
				height="112px"
				rounded="var(--radius-2xl)"
			/>
		</div>
	{/each}
</div>
