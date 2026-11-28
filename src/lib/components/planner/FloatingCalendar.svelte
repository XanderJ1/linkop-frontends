<script lang="ts">
	import { scale } from 'svelte/transition';
	import { backOut, cubicIn } from 'svelte/easing';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowUp01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
	import Backdrop from '../general/Backdrop.svelte';
	import EventCalendar, { type CalendarEvent } from './EventCalendar.svelte';

	interface Props {
		events: CalendarEvent[];
		/** The calendar stays hidden until this is true, e.g. once the page's data has loaded */
		ready?: boolean;
	}

	let { events, ready = true }: Props = $props();

	// hidden: below the screen · peek: top third showing, floating · open: centered over a blurred page
	let stage = $state<'hidden' | 'peek' | 'open'>('hidden');
	const open = $derived(stage === 'open');

	// Distances (px) a drag must travel before it opens or closes the calendar
	const OPEN_DISTANCE = 60;
	const CLOSE_DISTANCE = 100;
	// Accumulated wheel delta that counts as a deliberate scroll, not trackpad noise
	const WHEEL_THRESHOLD = 40;

	let dockEl = $state<HTMLDivElement>();
	let drag = $state(0);
	let dragging = $state(false);
	let startY = 0;
	let moved = false;

	// Once ready, let the page's content rise in first, then bring the calendar up
	$effect(() => {
		if (!ready || stage !== 'hidden') return;
		const timer = setTimeout(() => (stage = 'peek'), 450);
		return () => clearTimeout(timer);
	});

	// Keep the page from scrolling behind the open calendar
	$effect(() => {
		if (!open) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = previous;
		};
	});

	// The card follows the finger: up while peeking, down while open
	function startDrag(e: PointerEvent) {
		startY = e.clientY;
		moved = false;
		dragging = true;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function moveDrag(e: PointerEvent) {
		if (!dragging) return;
		const dy = e.clientY - startY;
		if (Math.abs(dy) > 4) moved = true;
		drag = open ? Math.max(0, dy) : Math.min(0, dy);
	}

	function endDrag() {
		if (!dragging) return;
		dragging = false;
		if (!open && drag < -OPEN_DISTANCE) stage = 'open';
		else if (open && drag > CLOSE_DISTANCE) stage = 'peek';
		drag = 0;
	}

	// A tap on the peeking card opens it; a drag that didn't go far enough shouldn't
	function tapPeek() {
		if (!moved) stage = 'open';
		moved = false;
	}

	// Wheel/trackpad: scrolling down over the peeking card opens it, scrolling up while open closes it.
	// Registered by hand because preventDefault needs a non-passive listener.
	$effect(() => {
		if (!dockEl) return;
		let total = 0;
		let resetTimer: ReturnType<typeof setTimeout>;
		let lockedUntil = 0;

		function onWheel(e: WheelEvent) {
			if (stage === 'hidden' || Date.now() < lockedUntil) return;
			if (!open) {
				if (e.deltaY <= 0) return;
			} else {
				if (e.deltaY >= 0) return;
				// Lists that can still scroll up get the wheel first
				const scroller = (e.target as Element).closest('[data-scroll]');
				if (scroller && scroller.scrollTop > 0) return;
			}
			e.preventDefault();

			total += e.deltaY;
			clearTimeout(resetTimer);
			resetTimer = setTimeout(() => (total = 0), 200);
			if (Math.abs(total) > WHEEL_THRESHOLD) {
				stage = open ? 'peek' : 'open';
				total = 0;
				// Ignore the rest of this scroll while the card moves
				lockedUntil = Date.now() + 900;
			}
		}

		dockEl.addEventListener('wheel', onWheel, { passive: false });
		return () => {
			dockEl?.removeEventListener('wheel', onWheel);
			clearTimeout(resetTimer);
		};
	});
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && open && (stage = 'peek')} />

<Backdrop {open} onclick={() => (stage = 'peek')} class="z-40" />

<div
	bind:this={dockEl}
	class="dock fixed bottom-0 left-1/2 z-50 h-[min(84vh,780px)] w-[min(1040px,calc(100%-24px))]"
	data-stage={stage}
	data-dragging={dragging || undefined}
	style:--drag="{drag}px"
	role={open ? 'dialog' : undefined}
	aria-modal={open ? 'true' : undefined}
	aria-label="Calendar"
>
	<div class="relative h-full {stage === 'peek' && !dragging ? 'floating' : ''}">
		{#if !open}
			<!-- Styled as a text link; it's a button because it opens the calendar rather than navigating -->
			<button
				type="button"
				onclick={() => (stage = 'open')}
				class="group absolute -top-8 left-1/2 z-20 flex -translate-x-1/2 cursor-pointer items-center gap-1.5 text-sm font-medium text-lk-black-900 underline-offset-4 hover:underline"
			>
				View calendar
				<span class="nudge text-lk-black-400 transition-colors group-hover:text-lk-black-900">
					<HugeiconsIcon icon={ArrowUp01Icon} size={15} color="currentColor" strokeWidth={2.2} />
				</span>
			</button>
		{/if}

		<div
			class="relative h-full overflow-hidden rounded-[28px] bg-lk-white p-5 shadow-[0_30px_80px_-20px_rgba(15,15,15,0.35)] transition-[filter] duration-500 sm:p-6 dark:ring-1 dark:ring-lk-black-900/15 {open
				? ''
				: 'dark:brightness-[0.8]'}"
		>
			<!-- Grab handle: drag it down to close the open calendar -->
			<div
				class="absolute top-0 left-1/2 z-20 flex h-6 w-28 -translate-x-1/2 touch-none items-center justify-center
					{open ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}"
				onpointerdown={startDrag}
				onpointermove={moveDrag}
				onpointerup={endDrag}
				onpointercancel={endDrag}
				aria-hidden="true"
			>
				<span class="h-1.5 w-10 rounded-full bg-lk-black-200"></span>
			</div>

			<!-- While peeking, the whole card opens the calendar (tap or swipe up) and its contents stay inert -->
			{#if !open}
				<button
					type="button"
					class="absolute inset-0 z-10 cursor-pointer touch-none"
					aria-label="View calendar"
					onclick={tapPeek}
					onpointerdown={startDrag}
					onpointermove={moveDrag}
					onpointerup={endDrag}
					onpointercancel={endDrag}
				></button>
			{/if}
			<div class="h-full" inert={!open}>
				<EventCalendar {events}>
					{#snippet actions()}
						{#if open}
							<button
								type="button"
								onclick={() => (stage = 'peek')}
								aria-label="Close calendar"
								in:scale={{ start: 0.6, duration: 420, delay: 280, easing: backOut }}
								out:scale={{ start: 0.8, duration: 160, easing: cubicIn }}
								class="grid size-9 cursor-pointer place-items-center rounded-full bg-lk-black-900/6 text-lk-black-500 transition-colors hover:bg-lk-black-900/10 hover:text-lk-black-900"
							>
								<HugeiconsIcon icon={Cancel01Icon} size={16} color="currentColor" strokeWidth={2} />
							</button>
						{/if}
					{/snippet}
				</EventCalendar>
			</div>
		</div>
	</div>
</div>

<style>
	/* Transform-only motion keeps every stage change smooth; --drag adds the live finger offset */
	.dock {
		transform: translate(-50%, 105%) scale(0.92);
		transform-origin: 50% 100%;
		transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1);
		will-change: transform;
	}

	.dock[data-stage='peek'] {
		transform: translate(-50%, calc(67% + var(--drag, 0px))) scale(0.92);
	}

	/* Centered vertically: move up by half the space left above the card */
	.dock[data-stage='open'] {
		transform: translate(-50%, calc((100% - 100vh) / 2 + var(--drag, 0px))) scale(1);
	}

	/* Follow the finger exactly while dragging; ease again on release */
	.dock[data-dragging] {
		transition: none;
	}

	.floating {
		animation: float 4.5s ease-in-out infinite;
	}

	/* The arrow hints that the card can be pulled up */
	.nudge {
		display: grid;
		animation: nudge 1.8s ease-in-out infinite;
	}

	@keyframes nudge {
		0%,
		100% {
			transform: translateY(1px);
		}
		50% {
			transform: translateY(-2px);
		}
	}

	@keyframes float {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-8px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dock {
			transition-duration: 0.01ms;
		}

		.floating,
		.nudge {
			animation: none;
		}
	}
</style>
