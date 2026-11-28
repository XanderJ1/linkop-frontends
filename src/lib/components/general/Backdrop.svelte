<script lang="ts">
	import { fade } from 'svelte/transition';

	interface Props {
		open: boolean;
		/** Leave out to block the page without closing anything on click */
		onclick?: () => void;
		/** `soft` for small popups, `strong` for panels that take over the page */
		blur?: 'soft' | 'strong';
		/** Stacking, e.g. `z-40`; popups that wrap it can leave it out */
		class?: string;
	}

	let { open, onclick, blur = 'strong', class: extra = '' }: Props = $props();
</script>

<!-- The dimmed, blurred layer behind popups, panels and the open calendar -->
{#if open}
	<div
		transition:fade|global={{ duration: 200 }}
		class="fixed inset-0 bg-lk-black-900/30 dark:bg-lk-page/70 {blur === 'soft'
			? 'backdrop-blur-[2px]'
			: 'backdrop-blur-sm'} {extra}"
		{onclick}
		aria-hidden="true"
	></div>
{/if}
