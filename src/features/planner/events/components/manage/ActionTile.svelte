<script lang="ts">
	import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/svelte';

	interface Props {
		icon: IconSvgElement;
		label: string;
		hint?: string;
		onclick: () => void;
		/** Greyed out with a "Soon" tag, for features waiting on the backend */
		soon?: boolean;
	}

	let { icon, label, hint, onclick, soon = false }: Props = $props();
</script>

<button
	type="button"
	{onclick}
	disabled={soon}
	class="group lk-card flex min-w-0 items-center gap-3 p-3 text-left transition-[translate,box-shadow,border-color] duration-200 enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:border-lk-black-200 enabled:hover:shadow-card disabled:opacity-60 dark:enabled:hover:border-lk-black-900/30"
>
	<span
		class="grid size-10 shrink-0 place-items-center rounded-xl bg-lk-red-600/10 text-lk-red-600 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-enabled:group-hover:scale-110"
	>
		<HugeiconsIcon {icon} size={19} color="currentColor" strokeWidth={1.8} />
	</span>
	<span class="min-w-0 flex-1">
		<span class="flex items-center gap-2 text-sm font-medium text-lk-black-900">
			{label}
			{#if soon}
				<span
					class="rounded-full bg-lk-black-900/6 px-1.5 py-px text-[10px] font-medium text-lk-black-500"
					>Soon</span
				>
			{/if}
		</span>
		{#if hint}
			<span class="block truncate text-xs text-lk-black-400">{hint}</span>
		{/if}
	</span>
</button>
