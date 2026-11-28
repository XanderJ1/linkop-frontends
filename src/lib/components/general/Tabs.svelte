<script lang="ts">
	import { tick } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import type { IconSvgElement } from '@hugeicons/svelte';

	interface Tab {
		id: string;
		label: string;
		icon?: IconSvgElement;
	}

	interface Props {
		tabs: Tab[];
		activeTab: string;
		counts?: Record<string, number>;
	}

	let { tabs, activeTab = $bindable(), counts = {} }: Props = $props();

	const buttons: Record<string, HTMLButtonElement> = $state({});
	let pillLeft = $state(0);
	let pillWidth = $state(0);
	// Slides only after its first placement, so it doesn't sweep in on load
	let pillReady = $state(false);

	function placePill() {
		const el = buttons[activeTab];
		if (!el) return;
		pillLeft = el.offsetLeft;
		pillWidth = el.offsetWidth;
	}

	$effect(() => {
		void activeTab;
		void counts;
		void tick().then(placePill);
	});

	// Labels and counts can change width (fonts loading, counts arriving)
	$effect(() => {
		const observer = new ResizeObserver(placePill);
		Object.values(buttons).forEach((el) => el && observer.observe(el));
		requestAnimationFrame(() => (pillReady = true));
		return () => observer.disconnect();
	});
</script>

<!-- Gray track; one white pill slides to the selected tab -->
<div
	class="relative inline-flex items-center gap-0.5 rounded-full bg-lk-black-900/6 p-1"
	role="tablist"
>
	<span
		aria-hidden="true"
		class="absolute inset-y-1 rounded-full bg-lk-white shadow-card dark:bg-lk-black-200
			{pillReady
			? 'transition-[left,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
			: ''}"
		style:left="{pillLeft}px"
		style:width="{pillWidth}px"
	></span>

	{#each tabs as tab (tab.id)}
		{@const active = activeTab === tab.id}
		<button
			bind:this={buttons[tab.id]}
			type="button"
			role="tab"
			aria-selected={active}
			onclick={() => (activeTab = tab.id)}
			class="relative z-10 flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-300
				{active ? 'text-lk-black-900' : 'text-lk-black-400 hover:text-lk-black-900'}"
		>
			{#if tab.icon}
				<HugeiconsIcon icon={tab.icon} size={15} color="currentColor" strokeWidth={2} />
			{/if}
			{tab.label}
			{#if counts[tab.id] !== undefined}
				<span class="font-mono text-xs text-lk-black-300 tabular-nums">{counts[tab.id]}</span>
			{/if}
		</button>
	{/each}
</div>
