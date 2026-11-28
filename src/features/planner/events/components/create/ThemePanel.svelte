<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Add01Icon,
		Cancel01Icon,
		PencilEdit02Icon,
		Tick02Icon
	} from '@hugeicons/core-free-icons';
	import EventCover from '../EventCover.svelte';
	import CustomThemeModal from './CustomThemeModal.svelte';
	import {
		COVER_PRESETS,
		customUrl,
		parseCustom,
		presetUrl,
		type CustomTheme
	} from '../../services/covers';
	import { customThemes, type SavedTheme } from '../../services/customThemes.svelte';

	interface Props {
		/** The event cover: a theme (`linkop:cover/<id>`) or an image URL */
		value: string;
		open: boolean;
		/** Smoky glass with light text, matching the form on dark themes */
		dark?: boolean;
		/** `page`: below the navbar at the right edge. `beside-panel`: left of the edit panel */
		placement?: 'page' | 'beside-panel';
	}

	let {
		value = $bindable(),
		open = $bindable(),
		dark = false,
		placement = 'page'
	}: Props = $props();

	// Beside the edit panel on wide screens (its width + gap); over it on smaller ones
	const position = $derived(
		placement === 'page'
			? 'top-20 right-4 bottom-4'
			: 'top-4 right-4 bottom-4 lg:right-[calc(min(34rem,100vw-2rem)+2rem)]'
	);

	const ui = $derived(
		dark
			? {
					shell: 'border-lk-white/10 bg-lk-black-950/35',
					title: 'text-lk-white',
					close: 'bg-lk-white/10 text-lk-white hover:bg-lk-white/20',
					create: 'bg-lk-white text-lk-black-900 hover:bg-lk-white/85',
					createIcon: '',
					ring: 'ring-1 ring-lk-white/60',
					hover: 'group-hover:ring-2 group-hover:ring-lk-white/25',
					name: 'text-lk-white',
					idle: 'text-lk-white/75',
					vibe: 'text-lk-white/50'
				}
			: {
					shell:
						'border-lk-white/40 bg-lk-white/30 dark:border-lk-black-300/60 dark:bg-lk-black-200/55',
					title: 'text-lk-black-900',
					close: 'bg-lk-black-900/6 text-lk-black-900 hover:bg-lk-black-900/10',
					// Was solid black: 'bg-lk-black-900 text-lk-white hover:bg-lk-black-800'
					create: 'bg-lk-white/85 text-lk-black-900 hover:bg-lk-white',
					createIcon: 'text-lk-red-600',
					ring: 'ring-1 ring-lk-black-900/45',
					hover: 'group-hover:ring-2 group-hover:ring-lk-black-900/15',
					name: 'text-lk-black-900',
					idle: 'text-lk-black-600',
					vibe: 'text-lk-black-500'
				}
	);

	let creating = $state(false);
	let editing = $state<SavedTheme | null>(null);
	let start = $state<CustomTheme | null>(null);
	let panel = $state<HTMLElement>();

	// A custom cover that isn't in this browser's saved list (e.g. made elsewhere) can still be saved
	const unsaved = $derived(
		customThemes.list.some((t) => customUrl(t) === value) ? null : parseCustom(value)
	);
	const showSections = $derived(customThemes.list.length > 0 || !!unsaved);

	function openEditor(theme: SavedTheme | null = null, from: CustomTheme | null = null) {
		editing = theme;
		start = from;
		creating = true;
	}

	// Deleting the theme the event is using drops it back to the default
	function handleDelete(theme: SavedTheme) {
		if (value === customUrl(theme)) value = presetUrl('minimal');
	}

	// Any press outside the panel closes it, except on the buttons that open it or while the editor is up
	function closeOnOutside(e: PointerEvent) {
		if (!open || creating) return;
		const target = e.target as Element;
		if (panel?.contains(target) || target.closest('[data-theme-trigger]')) return;
		open = false;
	}
</script>

<svelte:window
	onpointerdown={closeOnOutside}
	onkeydown={(e) => e.key === 'Escape' && open && !creating && (open = false)}
/>

{#snippet mockup()}
	<!-- A tiny page mock-up, so the tile previews the theme behind real content -->
	<span class="pointer-events-none absolute inset-0 flex items-center gap-[7%] p-[12%]">
		<span class="aspect-square w-[34%] rounded-[3px] bg-lk-white/90 shadow-sm"></span>
		<span class="flex flex-1 flex-col gap-[14%]">
			<span class="h-1.5 w-full rounded-full bg-lk-white/85"></span>
			<span class="h-1 w-4/5 rounded-full bg-lk-white/65"></span>
			<span class="h-1 w-3/5 rounded-full bg-lk-white/65"></span>
			<span class="h-1 w-4/5 rounded-full bg-lk-white/65"></span>
		</span>
	</span>
{/snippet}

<!-- Mostly see-through: a hint of white (or smoke on dark themes) and a blur, so the themed page shows behind it -->
<aside
	bind:this={panel}
	class="fixed {position} z-30 flex w-[min(22rem,calc(100%-2rem))] flex-col overflow-hidden rounded-2xl border {ui.shell} backdrop-blur-md transition-[translate,opacity,background-color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none
		{open
		? 'translate-x-0 opacity-100'
		: 'pointer-events-none translate-x-[calc(100%+2rem)] opacity-0'}"
	inert={!open}
	aria-label="Themes"
>
	<div class="flex items-center justify-between px-5 pt-5 pb-3">
		<h2 class="text-base font-semibold {ui.title}">Theme</h2>
		<button
			type="button"
			onclick={() => (open = false)}
			aria-label="Close themes"
			class="grid size-8 cursor-pointer place-items-center rounded-full transition-colors {ui.close}"
		>
			<HugeiconsIcon icon={Cancel01Icon} size={15} color="currentColor" strokeWidth={2} />
		</button>
	</div>

	<div class="px-5 pb-3">
		<button
			type="button"
			onclick={() => openEditor()}
			class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors {ui.create}"
		>
			<span class={ui.createIcon}>
				<HugeiconsIcon icon={Add01Icon} size={16} color="currentColor" strokeWidth={2} />
			</span>
			Create custom theme
		</button>
	</div>

	<div class="flex-1 overflow-y-auto px-5 pt-2 pb-5">
		{#if showSections}
			<p class="mb-2 text-xs font-medium {ui.vibe}">Your themes</p>
			<div class="mb-5 grid grid-cols-2 gap-3">
				{#if unsaved}
					<button
						type="button"
						onclick={() => openEditor(null, unsaved)}
						aria-label="Save this custom theme"
						class="group cursor-pointer text-left"
					>
						<span
							class="relative block overflow-hidden rounded-lg ring-offset-2 ring-offset-transparent {ui.ring}"
						>
							<EventCover
								pictureUrl={value}
								animated
								class="aspect-8/5 w-full transition-transform duration-300 group-hover:scale-[1.04]"
							/>
							{@render mockup()}
						</span>
						<span class="mt-1.5 block truncate text-center text-xs font-medium {ui.name}">
							{unsaved.name || 'Custom theme'}
						</span>
						<span class="block text-center text-[11px] {ui.vibe}">Not saved · tap to save</span>
					</button>
				{/if}
				{#each customThemes.list as theme (theme.id)}
					{@const url = customUrl(theme)}
					{@const selected = value === url}
					<div class="group relative">
						<button
							type="button"
							onclick={() => (value = url)}
							aria-pressed={selected}
							aria-label="{theme.name} theme"
							class="block w-full cursor-pointer text-left"
						>
							<span
								class="relative block overflow-hidden rounded-lg transition-all duration-200
									{selected ? `ring-offset-2 ring-offset-transparent ${ui.ring}` : ui.hover}"
							>
								<EventCover
									pictureUrl={url}
									animated={selected}
									class="aspect-8/5 w-full transition-transform duration-300 group-hover:scale-[1.04]"
								/>
								{@render mockup()}
								{#if selected}
									<span
										class="absolute top-1.5 left-1.5 grid size-5 place-items-center rounded-full bg-lk-white text-lk-black-900"
									>
										<HugeiconsIcon
											icon={Tick02Icon}
											size={12}
											color="currentColor"
											strokeWidth={3}
										/>
									</span>
								{/if}
							</span>
							<span
								class="mt-1.5 block truncate text-center text-xs font-medium
									{selected ? ui.name : ui.idle}"
							>
								{theme.name}
							</span>
							<span class="block text-center text-[11px] {ui.vibe}">Yours</span>
						</button>
						<button
							type="button"
							onclick={() => openEditor(theme)}
							aria-label="Edit {theme.name}"
							title="Edit or delete"
							class="absolute top-1.5 right-1.5 grid size-6 cursor-pointer place-items-center rounded-full bg-lk-white/90 text-lk-black-900 shadow-sm transition-colors hover:bg-lk-white"
						>
							<HugeiconsIcon
								icon={PencilEdit02Icon}
								size={12}
								color="currentColor"
								strokeWidth={2.2}
							/>
						</button>
					</div>
				{/each}
			</div>
			<p class="mb-2 text-xs font-medium {ui.vibe}">Themes</p>
		{/if}
		<div class="grid grid-cols-2 gap-3">
			{#each COVER_PRESETS as preset (preset.id)}
				{@const selected = value === presetUrl(preset.id)}
				<button
					type="button"
					onclick={() => (value = presetUrl(preset.id))}
					aria-pressed={selected}
					aria-label="{preset.name} theme"
					class="group cursor-pointer text-left"
				>
					<span
						class="relative block overflow-hidden rounded-lg transition-all duration-200
							{selected ? `ring-offset-2 ring-offset-transparent ${ui.ring}` : ui.hover}"
					>
						<EventCover
							pictureUrl={presetUrl(preset.id)}
							animated={selected}
							class="aspect-8/5 w-full transition-transform duration-300 group-hover:scale-[1.04]"
						/>
						{@render mockup()}
						{#if selected}
							<span
								class="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-lk-white text-lk-black-900"
							>
								<HugeiconsIcon icon={Tick02Icon} size={12} color="currentColor" strokeWidth={3} />
							</span>
						{/if}
					</span>
					<span
						class="mt-1.5 block text-center text-xs font-medium
							{selected ? ui.name : ui.idle}"
					>
						{preset.name}
					</span>
					<span class="block text-center text-[11px] {ui.vibe}">{preset.vibe}</span>
				</button>
			{/each}
		</div>
	</div>
</aside>

<CustomThemeModal
	bind:open={creating}
	{editing}
	{start}
	onsave={(url) => (value = url)}
	ondelete={handleDelete}
/>
