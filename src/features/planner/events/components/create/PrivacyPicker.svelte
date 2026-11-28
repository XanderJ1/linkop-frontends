<script lang="ts">
	import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/svelte';
	import { Globe02Icon, SquareLock02Icon } from '@hugeicons/core-free-icons';
	import type { EventPrivacy } from '../../services/types';

	interface Props {
		value: EventPrivacy;
		/** Light text for dark themes */
		dark?: boolean;
	}

	let { value = $bindable(), dark = false }: Props = $props();

	const OPTIONS: { id: EventPrivacy; label: string; hint: string; icon: IconSvgElement }[] = [
		{ id: 'PUBLIC', label: 'Public', hint: 'People nearby can discover it', icon: Globe02Icon },
		{
			id: 'PRIVATE',
			label: 'Private',
			hint: 'Only your guest list sees it',
			icon: SquareLock02Icon
		}
	];

	const current = $derived(OPTIONS.find((o) => o.id === value) ?? OPTIONS[0]);
	const muted = $derived(dark ? 'text-lk-white/75' : 'text-lk-black-400 dark:text-lk-black-600');
</script>

<div class="flex flex-wrap items-center justify-between gap-3">
	<div class="flex min-w-0 items-center gap-3">
		<span class={muted}>
			<HugeiconsIcon icon={current.icon} size={18} color="currentColor" strokeWidth={1.8} />
		</span>
		<div class="min-w-0">
			<p class="text-sm font-medium {dark ? 'text-lk-white' : 'text-lk-black-900'}">Visibility</p>
			<p class="truncate text-xs {muted}">{current.hint}</p>
		</div>
	</div>

	<div
		role="radiogroup"
		aria-label="Who can see this event"
		class="flex rounded-full p-1 {dark ? 'bg-lk-white/10' : 'bg-lk-black-900/6'}"
	>
		{#each OPTIONS as option (option.id)}
			{@const active = value === option.id}
			<button
				type="button"
				role="radio"
				aria-checked={active}
				onclick={() => (value = option.id)}
				class="cursor-pointer rounded-full px-3.5 py-1 text-[13px] font-medium transition-all duration-200
					{active
					? 'bg-lk-white text-lk-black-900 shadow-card'
					: dark
						? 'text-lk-white/75 hover:text-lk-white'
						: 'text-lk-black-400 hover:text-lk-black-900'}"
			>
				{option.label}
			</button>
		{/each}
	</div>
</div>
