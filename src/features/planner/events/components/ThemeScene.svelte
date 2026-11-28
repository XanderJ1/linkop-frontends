<script lang="ts">
	import type { CoverPreset } from '../services/covers';

	interface Props {
		preset: CoverPreset;
		/** Moving scene (page background, selected tile); covers stay still */
		animated?: boolean;
		class?: string;
	}

	let { preset, animated = false, class: extra = '' }: Props = $props();

	// The same "random" layout on every render, so covers don't reshuffle
	function rand(i: number, salt: number) {
		const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
		return x - Math.floor(x);
	}

	const COUNTS: Partial<Record<CoverPreset['scene'], number>> = {
		confetti: 42,
		bokeh: 10,
		sparkle: 40,
		bubbles: 16,
		embers: 28
	};

	const items = $derived(
		Array.from({ length: COUNTS[preset.scene] ?? 0 }, (_, i) => ({
			x: rand(i, 1) * 100,
			y: rand(i, 2) * 100,
			size: rand(i, 3),
			turn: rand(i, 4) * 360,
			phase: rand(i, 5),
			color: preset.colors[i % 3]
		}))
	);
</script>

<!-- Sizes use container units, so one scene scales from a 40px thumbnail to the full page -->
<div
	class="scene {extra}"
	class:lk-fixed-palette={preset.id !== 'minimal'}
	class:animated
	style:background={preset.base}
	style:--c0={preset.colors[0]}
	style:--c1={preset.colors[1]}
	style:--c2={preset.colors[2]}
	aria-hidden="true"
>
	{#if preset.scene === 'confetti'}
		{#each items as it, i (i)}
			<span
				class="confetti"
				style:left="{it.x}%"
				style:top="{it.y}%"
				style:background={it.color}
				style:--turn="{it.turn}deg"
				style:--w={0.8 + it.size * 1.4}
				style:--dur="{5 + it.size * 6}s"
				style:--delay="-{it.phase * 11}s"
			></span>
		{/each}
	{:else if preset.scene === 'bokeh'}
		{#each items as it, i (i)}
			<span
				class="bokeh"
				style:left="{it.x}%"
				style:top="{it.y}%"
				style:background={it.color}
				style:--w={18 + it.size * 30}
				style:--dur="{8 + it.size * 8}s"
				style:--delay="-{it.phase * 8}s"
			></span>
		{/each}
	{:else if preset.scene === 'beams'}
		<span class="stage-glow"></span>
		{#each [0, 1, 2, 3, 4] as i (i)}
			<span
				class="beam"
				style:left="{10 + i * 20}%"
				style:background="linear-gradient(to bottom, {preset.colors[i % 3]}, transparent 80%)"
				style:--swing={i % 2 ? 1 : -1}
				style:--dur="{4 + i * 0.8}s"
				style:--delay="-{i * 0.7}s"
			></span>
		{/each}
	{:else if preset.scene === 'horizon'}
		<span class="sun"></span>
		<span class="floor"><span class="floor-grid"></span></span>
	{:else if preset.scene === 'sparkle'}
		<span class="sparkle-glow"></span>
		{#each items as it, i (i)}
			<span
				class="spark"
				style:left="{it.x}%"
				style:top="{it.y}%"
				style:background={it.color}
				style:--w={0.3 + it.size * 0.9}
				style:--dur="{1.6 + it.size * 2.4}s"
				style:--delay="-{it.phase * 4}s"
				style:--sway="{4 + it.size * 6}s"
				style:--dx="{(it.phase - 0.5) * 8}cqmin"
			></span>
		{/each}
		{#if animated}
			{#each [0, 1, 2] as i (i)}
				<span
					class="streak"
					style:top="{12 + i * 22}%"
					style:--delay="-{i * 2.3}s"
					style:--dur="{5.5 + i * 1.5}s"
				></span>
			{/each}
		{/if}
	{:else if preset.scene === 'bubbles'}
		{#each items as it, i (i)}
			<span
				class="bubble"
				style:left="{it.x}%"
				style:top="{it.y}%"
				style:background={it.color}
				style:--w={2 + it.size * 7}
				style:--dur="{10 + it.size * 10}s"
				style:--delay="-{it.phase * 20}s"
			></span>
		{/each}
	{:else if preset.scene === 'gingham'}
		<span class="gingham"></span>
	{:else if preset.scene === 'embers'}
		<span class="fire-glow"></span>
		{#each items as it, i (i)}
			<span
				class="ember"
				style:left="{it.x}%"
				style:top="{it.y}%"
				style:background={it.color}
				style:--w={0.35 + it.size * 0.8}
				style:--dur="{6 + it.size * 7}s"
				style:--delay="-{it.phase * 13}s"
				style:--dx="{(it.phase - 0.5) * 14}cqmin"
			></span>
		{/each}
	{:else if preset.scene === 'aurora'}
		{#each [0, 1, 2] as i (i)}
			<span
				class="ribbon"
				style:top="{8 + i * 16}%"
				style:background="linear-gradient(90deg, transparent, {preset.colors[i]}, transparent)"
				style:--tilt="{-12 + i * 9}deg"
				style:--dur="{9 + i * 3}s"
				style:--delay="-{i * 2.5}s"
			></span>
		{/each}
	{:else if preset.scene === 'waves'}
		{#each [0, 1, 2] as i (i)}
			<!-- Two identical humps per half, so sliding by half loops without a seam -->
			<svg
				class="wave"
				style:bottom="{-2 + i * 7}%"
				style:--dur="{14 - i * 3}s"
				style:opacity={0.5 - i * 0.12}
				viewBox="0 0 200 20"
				preserveAspectRatio="none"
			>
				<path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0 Z" fill={preset.colors[i]} />
			</svg>
		{/each}
	{/if}
</div>

<style>
	/* Always fills its parent; the parent decides the size */
	.scene {
		position: absolute;
		inset: 0;
		overflow: hidden;
		container-type: size;
		isolation: isolate;
	}

	.scene > span {
		position: absolute;
		pointer-events: none;
	}

	/* Party: confetti tumbling down */
	.confetti {
		width: calc(var(--w) * 1.6cqmin);
		height: calc(var(--w) * 0.7cqmin);
		border-radius: 0.2cqmin;
		opacity: 0.7;
		transform: rotate(var(--turn));
	}

	.animated .confetti {
		top: -8% !important;
		animation: fall var(--dur) linear var(--delay) infinite;
	}

	@keyframes fall {
		from {
			transform: translateY(0) rotate(var(--turn));
		}
		to {
			transform: translateY(118cqh) rotate(calc(var(--turn) + 720deg));
		}
	}

	/* Night out: big soft lights drifting */
	.bokeh {
		width: calc(var(--w) * 1cqmin);
		aspect-ratio: 1;
		border-radius: 9999px;
		filter: blur(2.5cqmin);
		opacity: 0.45;
		translate: -50% -50%;
	}

	.animated .bokeh {
		animation: drift var(--dur) ease-in-out var(--delay) infinite alternate;
	}

	@keyframes drift {
		from {
			transform: translate(-4cqmin, 3cqmin) scale(0.9);
			opacity: 0.25;
		}
		to {
			transform: translate(4cqmin, -3cqmin) scale(1.1);
			opacity: 0.55;
		}
	}

	/* Rock: stage spotlights swinging over a glowing floor */
	.stage-glow {
		inset: 55% -20% -20% -20%;
		background: radial-gradient(ellipse at 50% 100%, var(--c0), transparent 70%);
		opacity: 0.55;
	}

	.beam {
		top: -10%;
		width: 14cqmin;
		height: 150%;
		margin-left: -7cqmin;
		transform-origin: 50% 0;
		opacity: 0.4;
		filter: blur(1.4cqmin);
		mix-blend-mode: screen;
		transform: rotate(calc(var(--swing) * 14deg));
	}

	.animated .beam {
		animation: swing var(--dur) ease-in-out var(--delay) infinite alternate;
	}

	@keyframes swing {
		from {
			transform: rotate(calc(var(--swing) * -24deg));
		}
		to {
			transform: rotate(calc(var(--swing) * 24deg));
		}
	}

	/* Late night: a striped sun over a grid rolling toward you */
	.sun {
		left: 50%;
		top: 16%;
		width: 40cqmin;
		aspect-ratio: 1;
		border-radius: 9999px;
		translate: -50% 0;
		background: linear-gradient(to bottom, var(--c0), var(--c1));
		mask-image: linear-gradient(
			to bottom,
			#000 0 52%,
			transparent 52% 56%,
			#000 56% 64%,
			transparent 64% 68%,
			#000 68% 75%,
			transparent 75% 80%,
			#000 80% 86%,
			transparent 86%
		);
	}

	.floor {
		inset: 56% -60% -6% -60%;
		perspective: 30cqh;
		overflow: hidden;
	}

	.floor-grid {
		position: absolute;
		inset: 0;
		background-image:
			linear-gradient(var(--c2) 0.25cqmin, transparent 0.25cqmin),
			linear-gradient(90deg, var(--c2) 0.25cqmin, transparent 0.25cqmin);
		background-size: 7cqmin 7cqmin;
		transform: rotateX(62deg);
		transform-origin: 50% 0;
		opacity: 0.7;
	}

	.animated .floor-grid {
		animation: approach 2.4s linear infinite;
	}

	@keyframes approach {
		to {
			background-position: 0 7cqmin;
		}
	}

	/* Celebration: twinkling sparks */
	.sparkle-glow {
		inset: 10%;
		background: radial-gradient(circle, var(--c2), transparent 65%);
		opacity: 0.18;
	}

	.spark {
		width: calc(var(--w) * 1cqmin);
		aspect-ratio: 1;
		border-radius: 9999px;
		box-shadow: 0 0 calc(var(--w) * 1.6cqmin) currentColor;
		color: var(--c0);
		opacity: 0.8;
	}

	/* Twinkle on transform, drift on translate, so the two motions stack */
	.animated .spark {
		animation:
			twinkle var(--dur) ease-in-out var(--delay) infinite,
			float var(--sway) ease-in-out var(--delay) infinite alternate;
	}

	@keyframes float {
		from {
			translate: 0 0;
		}
		to {
			translate: var(--dx) -6cqmin;
		}
	}

	.streak {
		left: 0;
		width: 18cqmin;
		height: 0.3cqmin;
		border-radius: 9999px;
		background: linear-gradient(90deg, transparent, var(--c0));
		box-shadow: 0 0 1.2cqmin var(--c1);
		opacity: 0;
		rotate: 18deg;
		animation: shoot var(--dur) ease-in var(--delay) infinite;
	}

	@keyframes shoot {
		0%,
		78% {
			translate: -30cqw -10cqh;
			opacity: 0;
		}
		82% {
			opacity: 1;
		}
		100% {
			translate: 120cqw 30cqh;
			opacity: 0;
		}
	}

	@keyframes twinkle {
		0%,
		100% {
			opacity: 0.15;
			transform: scale(0.5);
		}
		50% {
			opacity: 1;
			transform: scale(1.2);
		}
	}

	/* Casual: bubbles floating up */
	.bubble {
		width: calc(var(--w) * 1cqmin);
		aspect-ratio: 1;
		border-radius: 9999px;
		opacity: 0.5;
	}

	.animated .bubble {
		top: 104% !important;
		animation: rise var(--dur) ease-in-out var(--delay) infinite;
	}

	@keyframes rise {
		0% {
			transform: translate(0, 0);
			opacity: 0;
		}
		10% {
			opacity: 0.55;
		}
		50% {
			transform: translate(3cqmin, -60cqh);
		}
		100% {
			transform: translate(-2cqmin, -125cqh);
			opacity: 0;
		}
	}

	/* Casual: a gingham picnic blanket */
	.gingham {
		inset: -20%;
		background:
			repeating-linear-gradient(0deg, var(--c0) 0 4cqmin, transparent 4cqmin 8cqmin),
			repeating-linear-gradient(90deg, var(--c0) 0 4cqmin, transparent 4cqmin 8cqmin);
		opacity: 0.45;
		--step: 8cqmin;
	}

	.animated .gingham {
		animation: pan 30s linear infinite;
	}

	/* Cozy: firelight from below with embers drifting up */
	.fire-glow {
		inset: 45% -25% -35% -25%;
		background: radial-gradient(ellipse at 50% 100%, var(--c0), transparent 65%);
		opacity: 0.28;
	}

	.animated .fire-glow {
		animation: flicker 3.2s ease-in-out infinite alternate;
	}

	@keyframes flicker {
		0% {
			opacity: 0.22;
			transform: scaleY(0.96);
		}
		40% {
			opacity: 0.34;
		}
		100% {
			opacity: 0.26;
			transform: scaleY(1.05);
		}
	}

	.ember {
		width: calc(var(--w) * 1cqmin);
		aspect-ratio: 1;
		border-radius: 9999px;
		box-shadow: 0 0 calc(var(--w) * 1.8cqmin) currentColor;
		color: var(--c0);
		opacity: 0.75;
	}

	.animated .ember {
		top: 104% !important;
		animation: ember-rise var(--dur) ease-out var(--delay) infinite;
	}

	@keyframes ember-rise {
		0% {
			translate: 0 0;
			opacity: 0;
		}
		10% {
			opacity: 1;
		}
		50% {
			translate: var(--dx) -55cqh;
			opacity: 0.8;
		}
		100% {
			translate: calc(var(--dx) * -0.6) -110cqh;
			opacity: 0;
		}
	}

	@keyframes pan {
		to {
			transform: translate(var(--step), var(--step));
		}
	}

	/* Northern lights: soft ribbons of color swaying overhead */
	.ribbon {
		left: -25%;
		width: 150%;
		height: 22cqh;
		border-radius: 9999px;
		filter: blur(5cqmin);
		opacity: 0.5;
		mix-blend-mode: screen;
		rotate: var(--tilt);
	}

	.animated .ribbon {
		animation: sway var(--dur) ease-in-out var(--delay) infinite alternate;
	}

	@keyframes sway {
		from {
			transform: translateX(-8cqw) scaleY(0.8);
			opacity: 0.35;
		}
		to {
			transform: translateX(8cqw) scaleY(1.25);
			opacity: 0.6;
		}
	}

	/* Beach: layered waves rolling along the bottom */
	.wave {
		position: absolute;
		left: 0;
		width: 200%;
		height: 22cqh;
		pointer-events: none;
	}

	.animated .wave {
		animation: roll var(--dur) linear infinite;
	}

	@keyframes roll {
		to {
			transform: translateX(-50%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.animated * {
			animation: none !important;
		}
	}
</style>
