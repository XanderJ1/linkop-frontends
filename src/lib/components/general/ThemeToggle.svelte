<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Moon02Icon, Sun01Icon } from '@hugeicons/core-free-icons';
	import { appTheme, setTheme } from '#stores/theme.store.svelte.js';

	const OPTIONS = [
		{ id: 'light', icon: Sun01Icon, label: 'Light mode' },
		{ id: 'dark', icon: Moon02Icon, label: 'Dark mode' }
	] as const;

	// Until someone picks, this shows whichever mode the device is using
	const current = $derived(appTheme.dark ? 'dark' : 'light');
</script>

<div
	role="radiogroup"
	aria-label="Appearance"
	class="fixed bottom-4 left-4 z-40 flex gap-0.5 rounded-full border border-lk-black-900/8 bg-lk-white/80 p-1 shadow-card backdrop-blur-md"
>
	<!-- Buttons are 32px with a 2px gap, so the knob moves 34px -->
	<span
		class="pointer-events-none absolute top-1 left-1 size-8 rounded-full bg-lk-black-900/8 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none"
		style:transform="translateX({current === 'dark' ? 34 : 0}px)"
		aria-hidden="true"
	></span>
	{#each OPTIONS as option (option.id)}
		{@const active = current === option.id}
		<button
			type="button"
			role="radio"
			aria-checked={active}
			aria-label={option.label}
			title={option.label}
			onclick={() => setTheme(option.id)}
			class="relative grid size-8 cursor-pointer place-items-center rounded-full transition-colors
				{active ? 'text-lk-black-900' : 'text-lk-black-400 hover:text-lk-black-900'}"
		>
			<HugeiconsIcon icon={option.icon} size={16} color="currentColor" strokeWidth={2} />
		</button>
	{/each}
</div>
