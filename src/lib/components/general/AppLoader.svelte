<div class="flex min-h-75 flex-1 items-center justify-center" role="status" aria-label="Loading">
	<div class="relative h-12 w-18" aria-hidden="true">
		<span class="dot dot-a"></span>
		<span class="dot dot-b"></span>
	</div>
</div>

<style>
	/* Two solid gray circles, no outlines; they darken a little where they overlap */
	.dot {
		position: absolute;
		top: 50%;
		width: 36px;
		height: 36px;
		margin-top: -18px;
		border-radius: 9999px;
		mix-blend-mode: multiply;
	}

	.dot-a {
		left: 8px;
		background: var(--color-lk-black-100);
		animation: link-a 1.6s cubic-bezier(0.6, 0, 0.4, 1) infinite;
	}

	.dot-b {
		right: 8px;
		background: var(--color-lk-black-200);
		animation: link-b 1.6s cubic-bezier(0.6, 0, 0.4, 1) infinite;
	}

	/* Dark mode: lighter grays that brighten where they overlap (multiply would turn them black) */
	:global(.dark) .dot {
		mix-blend-mode: screen;
	}

	:global(.dark) .dot-a {
		background: var(--color-lk-black-200);
	}

	:global(.dark) .dot-b {
		background: var(--color-lk-black-300);
	}

	@keyframes link-a {
		0%,
		100% {
			transform: translateX(-8px);
		}
		50% {
			transform: translateX(3px);
		}
	}

	@keyframes link-b {
		0%,
		100% {
			transform: translateX(8px);
		}
		50% {
			transform: translateX(-3px);
		}
	}
</style>
