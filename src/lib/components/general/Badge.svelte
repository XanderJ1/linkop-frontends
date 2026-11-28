<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		variant?: 'default' | 'success' | 'danger' | 'warning' | 'info' | 'accent' | 'strong';
		size?: 'xs' | 'sm';
		/** Replaces the variant colors, e.g. for category pills */
		class?: string;
		icon?: Snippet;
		children: Snippet;
	}

	let { variant = 'default', size = 'sm', class: custom = '', icon, children }: Props = $props();

	const variantClasses = {
		default: 'bg-lk-black-900/6 text-lk-black-500 border-transparent',
		success: 'bg-lk-black-900 text-lk-white border-transparent',
		danger: 'bg-lk-red-600/10 text-lk-red-600 border-transparent',
		warning: 'bg-lk-red-100 text-lk-red-800 border-transparent',
		info: 'bg-lk-black-100 text-lk-black-700 border-transparent',
		accent: 'bg-lk-red-50 text-lk-red-700 border-transparent',
		strong: 'bg-lk-black-900 text-lk-white border-lk-black-900'
	};

	const sizeClasses = {
		xs: 'gap-1 px-2 py-0.5 text-[11px]',
		sm: 'gap-1.5 px-2.5 py-1 text-xs'
	};
</script>

<span
	class="inline-flex items-center rounded border font-medium whitespace-nowrap
		{custom || variantClasses[variant]} {sizeClasses[size]}"
>
	{#if icon}
		<span class="flex shrink-0 items-center">{@render icon()}</span>
	{/if}
	{@render children()}
</span>
