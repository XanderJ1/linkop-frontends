<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'soft' | 'danger' | 'softdanger';
		size?: 'sm' | 'md' | 'lg';
		disabled?: boolean;
		loading?: boolean;
		type?: 'button' | 'submit' | 'reset';
		fullWidth?: boolean;
		title?: string;
		/** Renders a link instead of a button */
		href?: string;
		onclick?: (e: MouseEvent) => void;
		children?: Snippet;
	}

	let {
		variant = 'primary',
		size = 'md',
		disabled = false,
		loading = false,
		type = 'button',
		fullWidth = false,
		title = '',
		href,
		onclick,
		children
	}: Props = $props();

	const sizeClasses = {
		sm: 'h-8 px-3 text-[13px] gap-1.5',
		md: 'h-9.5 px-4 text-sm gap-2',
		lg: 'h-11 px-5 text-base gap-2'
	};

	const variantClasses = {
		primary: 'bg-lk-black-900 text-lk-white hover:bg-lk-black-700',
		accent: 'bg-lk-red-600 text-lk-white hover:bg-lk-red-700 dark:text-lk-black-900',
		secondary:
			'bg-lk-black-900/6 text-lk-black-700 hover:bg-lk-black-900/10 hover:text-lk-black-900',
		ghost: 'bg-transparent text-lk-black-500 hover:bg-lk-black-900/6 hover:text-lk-black-900',
		soft: 'bg-lk-black-900/6 text-lk-black-700 hover:bg-lk-black-900/10 hover:text-lk-black-900',
		danger: 'bg-lk-red-600 text-lk-white hover:bg-lk-red-700 dark:text-lk-black-900',
		softdanger: 'bg-lk-red-600/10 text-lk-red-600 hover:bg-lk-red-600/15'
	};

	const isDisabled = $derived(disabled || loading);
	const classes = $derived(
		`relative inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap
		transition-colors duration-150 active:scale-[0.98]
		${variantClasses[variant]} ${sizeClasses[size]}
		${fullWidth ? 'w-full' : ''}
		${loading ? 'pointer-events-none' : disabled ? 'pointer-events-none opacity-50' : 'cursor-pointer'}`
	);
</script>

{#if href && !isDisabled}
	<a {href} {title} class={classes}>
		{@render children?.()}
	</a>
{:else}
	<button {type} {title} disabled={isDisabled} {onclick} class={classes}>
		{#if loading}
			<!-- The app loader in miniature; the label stays in place (hidden) so the width holds -->
			<span class="absolute inset-0 grid place-items-center" role="status" aria-label="Loading">
				<span class="loader" aria-hidden="true">
					<span class="dot dot-a"></span>
					<span class="dot dot-b"></span>
				</span>
			</span>
		{/if}
		<span class="contents" class:invisible={loading}>{@render children?.()}</span>
	</button>
{/if}

<style>
	.loader {
		position: relative;
		display: block;
		width: 26px;
		height: 14px;
	}

	/* Two soft circles in the button's text color, sliding together and apart */
	.dot {
		position: absolute;
		top: 1px;
		width: 12px;
		height: 12px;
		border-radius: 9999px;
		background: currentColor;
	}

	.dot-a {
		left: 2px;
		opacity: 0.55;
		animation: link-a 1.6s cubic-bezier(0.6, 0, 0.4, 1) infinite;
	}

	.dot-b {
		right: 2px;
		opacity: 0.85;
		animation: link-b 1.6s cubic-bezier(0.6, 0, 0.4, 1) infinite;
	}

	@keyframes link-a {
		0%,
		100% {
			transform: translateX(-3px);
		}
		50% {
			transform: translateX(2px);
		}
	}

	@keyframes link-b {
		0%,
		100% {
			transform: translateX(3px);
		}
		50% {
			transform: translateX(-2px);
		}
	}
</style>
