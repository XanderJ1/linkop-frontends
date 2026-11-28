<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { PaintBoardIcon } from '@hugeicons/core-free-icons';
	import ThemeScene from '../ThemeScene.svelte';
	import {
		SCENES,
		THEME_NAME_MAX,
		customPreset,
		customUrl,
		type CustomTheme
	} from '../../services/covers';
	import {
		deleteTheme,
		newThemeId,
		saveTheme,
		type SavedTheme
	} from '../../services/customThemes.svelte';
	import { Button, Modal } from '#lib';

	interface Props {
		open: boolean;
		/** The saved theme to edit; without one the editor starts a new theme */
		editing?: SavedTheme | null;
		/** Starting look for a new theme, e.g. a custom cover that isn't saved yet */
		start?: CustomTheme | null;
		/** Called with the saved theme's cover, so the event switches to it */
		onsave: (url: string) => void;
		ondelete: (theme: SavedTheme) => void;
	}

	let { open = $bindable(), editing = null, start = null, onsave, ondelete }: Props = $props();

	const STARTER: CustomTheme = {
		scene: 'embers',
		from: '#2b1a10',
		to: '#4f2f1c',
		accent: '#f4a261'
	};

	const SWATCHES = [
		'#0f0f0f',
		'#2b1a10',
		'#4f2f1c',
		'#1e3a5f',
		'#1f4d3a',
		'#7f1d1d',
		'#dc2626',
		'#f4a261',
		'#f6c177',
		'#fca5a5',
		'#f5f5f5',
		'#ffffff'
	];

	const COLOR_FIELDS: { key: 'from' | 'to' | 'accent'; label: string }[] = [
		{ key: 'from', label: 'Top' },
		{ key: 'to', label: 'Bottom' },
		{ key: 'accent', label: 'Accent' }
	];

	let draft = $state<CustomTheme>({ ...STARTER });
	let name = $state('');
	let nameError = $state('');
	let confirmingDelete = $state(false);
	const preset = $derived(customPreset(draft));
	const light = $derived(preset.ink === 'light');

	// Fresh draft each time it opens: the theme being edited, a starting look, or the starter
	$effect(() => {
		if (!open) return;
		draft = { ...(editing ?? start ?? STARTER) };
		name = editing?.name ?? start?.name ?? '';
		nameError = '';
		confirmingDelete = false;
	});

	function save() {
		const trimmed = name.trim();
		if (!trimmed) {
			nameError = 'Give your theme a name';
			return;
		}
		const theme: SavedTheme = { ...draft, id: editing?.id ?? newThemeId(), name: trimmed };
		saveTheme(theme);
		onsave(customUrl(theme));
		open = false;
	}

	// First press asks, second press deletes
	function remove() {
		if (!editing) return;
		if (!confirmingDelete) {
			confirmingDelete = true;
			return;
		}
		deleteTheme(editing.id);
		ondelete(editing);
		open = false;
	}
</script>

<Modal
	{open}
	onclose={() => (open = false)}
	size="lg"
	title={editing ? 'Edit your theme' : 'Create your theme'}
	description="Name it, pick a motion and colors. Saved themes show at the top of the panel."
>
	<div class="grid gap-6 sm:grid-cols-2">
		<div>
			<div class="relative aspect-[4/3] overflow-hidden rounded-2xl">
				<ThemeScene {preset} animated />
				<!-- A small page mock-up in the theme's text color -->
				<div class="pointer-events-none absolute inset-0 flex items-center gap-[7%] p-[12%]">
					<span
						class="aspect-square w-[34%] rounded-md shadow-sm {light
							? 'bg-lk-white/90'
							: 'bg-lk-black-900/80'}"
					></span>
					<span class="flex flex-1 flex-col gap-2.5">
						{#each ['w-full h-2.5', 'w-4/5 h-1.5', 'w-3/5 h-1.5', 'w-4/5 h-1.5'] as size, i (i)}
							<span
								class="rounded-full {size} {light
									? i
										? 'bg-lk-white/65'
										: 'bg-lk-white/90'
									: i
										? 'bg-lk-black-900/45'
										: 'bg-lk-black-900/80'}"
							></span>
						{/each}
					</span>
				</div>
			</div>
			<p class="mt-2 text-xs text-lk-black-400">
				Text on the page turns {light ? 'white' : 'dark'} to read on these colors.
			</p>
		</div>

		<div class="space-y-5">
			<div>
				<label for="theme-name" class="lk-label">Name</label>
				<input
					id="theme-name"
					bind:value={name}
					oninput={() => (nameError = '')}
					onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), save())}
					maxlength={THEME_NAME_MAX}
					placeholder="e.g. Golden hour"
					class="lk-input {nameError ? 'border-lk-red-500' : ''}"
					aria-invalid={!!nameError}
				/>
				{#if nameError}
					<p class="mt-1 text-xs font-medium text-lk-red-600">{nameError}</p>
				{/if}
			</div>

			<div>
				<p class="lk-label">Motion</p>
				<div class="flex flex-wrap gap-1.5">
					{#each SCENES as scene (scene.id)}
						<button
							type="button"
							onclick={() => (draft.scene = scene.id)}
							aria-pressed={draft.scene === scene.id}
							class="cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors
								{draft.scene === scene.id
								? 'bg-lk-black-900 text-lk-white'
								: 'bg-lk-black-900/6 text-lk-black-700 hover:bg-lk-black-900/10'}"
						>
							{scene.label}
						</button>
					{/each}
				</div>
			</div>

			{#each COLOR_FIELDS as field (field.key)}
				<div>
					<p class="lk-label">{field.label}</p>
					<div class="flex flex-wrap items-center gap-1.5">
						{#each SWATCHES as color (color)}
							<button
								type="button"
								onclick={() => (draft[field.key] = color)}
								aria-label="{field.label} {color}"
								aria-pressed={draft[field.key] === color}
								class="size-6 cursor-pointer rounded-full border border-lk-black-900/10 transition-transform hover:scale-110
									{draft[field.key] === color ? 'ring-2 ring-lk-black-900 ring-offset-2' : ''}"
								style:background={color}
							></button>
						{/each}
						<!-- Any other color through the system picker -->
						<label
							class="relative grid size-6 cursor-pointer place-items-center rounded-full bg-lk-black-900/6 text-lk-black-700 transition-transform hover:scale-110
								{SWATCHES.includes(draft[field.key]) ? '' : 'ring-2 ring-lk-black-900 ring-offset-2'}"
							title="Any color"
						>
							<HugeiconsIcon icon={PaintBoardIcon} size={13} color="currentColor" strokeWidth={2} />
							<input
								type="color"
								bind:value={draft[field.key]}
								aria-label="{field.label}: any color"
								class="absolute inset-0 cursor-pointer opacity-0"
							/>
						</label>
					</div>
				</div>
			{/each}
		</div>
	</div>

	{#snippet footer()}
		{#if editing}
			<div class="mr-auto">
				<Button variant="softdanger" onclick={remove}>
					{confirmingDelete ? 'Tap again to delete' : 'Delete'}
				</Button>
			</div>
		{/if}
		<Button variant="secondary" onclick={() => (open = false)}>Cancel</Button>
		<Button onclick={save}>{editing ? 'Save changes' : 'Save theme'}</Button>
	{/snippet}
</Modal>
