<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Search01Icon } from '@hugeicons/core-free-icons';

	interface Props {
		value: string;
		placeholder?: string;
	}

	let { value = $bindable(), placeholder = 'Search' }: Props = $props();
</script>

<label class="relative block w-full max-w-xs">
	<span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-lk-black-400">
		<HugeiconsIcon icon={Search01Icon} size={16} color="currentColor" strokeWidth={2} />
	</span>
	<!-- Same fill as the secondary button -->
	<input
		type="search"
		bind:value
		{placeholder}
		class="h-9.5 w-full rounded-full border-0 bg-lk-black-900/6 pr-4 pl-10 text-sm text-lk-black-900 transition-colors placeholder:text-lk-black-400 hover:bg-lk-black-900/10 focus:bg-lk-black-900/10 focus:ring-0 focus:outline-none"
		aria-label={placeholder}
	/>
</label>
