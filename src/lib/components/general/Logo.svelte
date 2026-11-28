<script lang="ts">
	interface Props {
		/** Show the "LinkOp" wordmark next to the mark */
		wordmark?: boolean;
		size?: number;
		/** `light` for use on dark surfaces */
		tone?: 'light' | 'dark';
	}

	let { wordmark = true, size = 34, tone = 'dark' }: Props = $props();

	const link = $derived(tone === 'light' ? 'var(--color-lk-white)' : 'var(--color-lk-black-900)');
</script>

<span class="inline-flex items-center gap-2">
	<svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
		<circle cx="15" cy="20" r="10" stroke="var(--color-lk-red-600)" stroke-width="2.5" />
		<circle cx="25" cy="20" r="10" stroke={link} stroke-width="2.5" />
		<!-- Redraws the right half of the red ring on top so the two rings interlock -->
		<path d="M15 10a10 10 0 0 1 0 20" stroke="var(--color-lk-red-600)" stroke-width="2.5" />
		<circle cx="34" cy="8" r="2.5" fill="var(--lk-red-300)" />
	</svg>
	{#if wordmark}
		<span
			class="text-lg leading-none font-semibold tracking-tight
				{tone === 'light' ? 'text-lk-white' : 'text-lk-black-900'}"
		>
			LinkOp
		</span>
	{/if}
</span>
