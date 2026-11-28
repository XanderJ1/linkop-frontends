<script lang="ts">
	interface Props {
		variant?: 'line' | 'block' | 'circle';
		/** `shimmer` sweeps light across; `pulse` gently fades, for a calmer look */
		animation?: 'shimmer' | 'pulse';
		/** Staggers pulses so neighbouring placeholders don't fade in lockstep (ms) */
		delay?: number;
		width?: string;
		height?: string;
		rounded?: string;
		class?: string;
	}

	let {
		variant = 'line',
		animation = 'shimmer',
		delay = 0,
		width,
		height,
		rounded,
		class: extraClass = ''
	}: Props = $props();

	const variantDefaults = {
		line: 'h-4 rounded-lg',
		block: 'h-10 rounded-lg',
		circle: 'rounded-full'
	};
</script>

<div
	class="{animation} {variantDefaults[variant]} {extraClass}"
	style:width
	style:height
	style:border-radius={rounded}
	style:animation-delay={delay ? `${delay}ms` : undefined}
	aria-hidden="true"
></div>

<style>
	@keyframes shimmer {
		0% {
			background-position: -600px 0;
		}
		100% {
			background-position: 600px 0;
		}
	}

	@keyframes pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.45;
		}
	}

	.shimmer {
		background: linear-gradient(
			90deg,
			var(--color-lk-black-100) 25%,
			var(--color-lk-black-50) 50%,
			var(--color-lk-black-100) 75%
		);
		background-size: 600px 100%;
		animation: shimmer 1.6s ease-in-out infinite;
	}

	.pulse {
		background: var(--color-lk-black-100);
		animation: pulse 1.6s ease-in-out infinite both;
	}
</style>
