<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		value: number | string;
		/** Text color class for the icon */
		accent?: string;
		icon?: Snippet;
	}

	let { label, value, accent = 'text-lk-black-900', icon }: Props = $props();
</script>

<div
	class="flex items-start justify-between gap-3 rounded-2xl bg-lk-white p-4 dark:ring-1 dark:ring-lk-black-900/15"
>
	<div class="min-w-0">
		<p class="text-base leading-tight font-medium text-lk-black-900 tabular-nums">
			{typeof value === 'number' ? value.toLocaleString() : value}
		</p>
		<p class="mt-0.5 truncate text-[13px] text-lk-black-400">{label}</p>
	</div>
	{#if icon}
		<div class="shrink-0 {accent}">
			{@render icon()}
		</div>
	{/if}
</div>
