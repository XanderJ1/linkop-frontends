<script lang="ts">
	import type { Snippet } from 'svelte';
	import ThemeScene from './ThemeScene.svelte';
	import { resolveCover } from '../services/covers';

	interface Props {
		pictureUrl: string | null | undefined;
		/** Used to pick a stable fallback cover */
		seed?: string;
		/** Plays the theme's motion; covers in lists stay still */
		animated?: boolean;
		class?: string;
		children?: Snippet;
	}

	let { pictureUrl, seed = '', animated = false, class: extra = '', children }: Props = $props();

	let imageFailed = $state(false);

	const cover = $derived(resolveCover(pictureUrl, seed));
	const showImage = $derived(!!cover.imageUrl && !imageFailed);

	$effect(() => {
		void pictureUrl;
		imageFailed = false;
	});
</script>

<div class="relative isolate overflow-hidden {extra}">
	{#if showImage}
		<img
			src={cover.imageUrl}
			alt=""
			class="absolute inset-0 h-full w-full object-cover"
			onerror={() => (imageFailed = true)}
		/>
	{:else if cover.preset}
		<ThemeScene preset={cover.preset} {animated} class="absolute inset-0" />
	{/if}

	{#if children}
		<div class="relative z-10 h-full">
			{@render children()}
		</div>
	{/if}
</div>
