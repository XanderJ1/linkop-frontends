<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fly } from 'svelte/transition';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Cancel01Icon } from '@hugeicons/core-free-icons';
	import { portal } from '../../actions/portal';
	import Backdrop from './Backdrop.svelte';

	interface Props {
		open: boolean;
		onclose: () => void;
		title?: string;
		description?: string;
		size?: 'sm' | 'md' | 'lg';
		/** `solid` white card; `light` / `dark` frosted glass over themed pages */
		tone?: 'solid' | 'light' | 'dark';
		children: Snippet;
		footer?: Snippet;
	}

	let {
		open,
		onclose,
		title,
		description,
		size = 'md',
		tone = 'solid',
		children,
		footer
	}: Props = $props();

	const TONES = {
		solid: {
			card: 'border-lk-black-100 bg-lk-white',
			title: 'text-lk-black-900',
			description: 'text-lk-black-400',
			close: 'text-lk-black-300 hover:bg-lk-black-100 hover:text-lk-black-900',
			divider: 'border-lk-black-900/6'
		},
		light: {
			card: 'border-lk-white/80 bg-lk-white/95 backdrop-blur-xl dark:border-lk-black-900/15',
			title: 'text-lk-black-900',
			description: 'text-lk-black-500',
			close: 'text-lk-black-400 hover:bg-lk-black-900/6 hover:text-lk-black-900',
			divider: 'border-transparent'
		},
		dark: {
			card: 'border-lk-white/20 bg-lk-black-950/82 backdrop-blur-2xl',
			title: 'text-lk-white',
			description: 'text-lk-white/75',
			close: 'text-lk-white/75 hover:bg-lk-white/10 hover:text-lk-white',
			divider: 'border-transparent'
		}
	};
	const t = $derived(TONES[tone]);

	const sizeClass = {
		sm: 'max-w-sm',
		md: 'max-w-lg',
		lg: 'max-w-2xl'
	};

	function handleKeydown(e: KeyboardEvent) {
		if (open && e.key === 'Escape') onclose();
	}

	// The page behind stays put while a modal is open; padding fills the gap the scrollbar leaves
	$effect(() => {
		if (!open) return;
		const { body } = document;
		const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
		const scrollbar = innerWidth - document.documentElement.clientWidth;
		body.style.overflow = 'hidden';
		if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
		return () => {
			body.style.overflow = previous.overflow;
			body.style.paddingRight = previous.paddingRight;
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<div use:portal class="fixed inset-0 z-999 flex items-end justify-center p-4 sm:items-center">
		<Backdrop open onclick={onclose} blur="soft" />
		<div
			transition:fly={{ y: 24, duration: 220 }}
			class="relative flex max-h-[90vh] w-full flex-col {sizeClass[
				size
			]} rounded-3xl border {t.card} shadow-card-hover"
			class:lk-fixed-palette={tone === 'dark'}
			role="dialog"
			tabindex="-1"
			aria-modal="true"
			aria-label={title}
		>
			{#if title}
				<div class="flex items-start justify-between gap-4 px-6 pt-6">
					<div>
						<h2 class="text-lg font-semibold {t.title}">{title}</h2>
						{#if description}
							<p class="mt-1 text-sm {t.description}">{description}</p>
						{/if}
					</div>
					<button
						onclick={onclose}
						aria-label="Close"
						class="cursor-pointer rounded-full p-2 transition-colors {t.close}"
					>
						<HugeiconsIcon icon={Cancel01Icon} size={16} color="currentColor" strokeWidth={2} />
					</button>
				</div>
			{/if}

			<div class="overflow-y-auto overscroll-contain px-6 py-5">
				{@render children()}
			</div>

			{#if footer}
				<div class="flex justify-end gap-2.5 border-t {t.divider} px-6 py-4">
					{@render footer()}
				</div>
			{/if}
		</div>
	</div>
{/if}
