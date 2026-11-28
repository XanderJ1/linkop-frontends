<script lang="ts">
	import { untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Globe02Icon,
		ImageUpload01Icon,
		Link01Icon,
		ShuffleIcon,
		TextAlignLeftIcon,
		UnfoldMoreIcon
	} from '@hugeicons/core-free-icons';
	import { toast } from 'svelte-sonner';
	import ThemePanel from './ThemePanel.svelte';
	import ThemeScene from '../ThemeScene.svelte';
	import { pageTone } from '#stores/pageTone.store.svelte.js';
	import EventCover from '../EventCover.svelte';
	import InviteGuests from './InviteGuests.svelte';
	import LocationPicker from './LocationPicker.svelte';
	import PrivacyPicker from './PrivacyPicker.svelte';
	import { EVENT_TEMPLATES } from './templates';
	import { validateEvent, type EventFormErrors } from '../../services/eventSchema';
	import {
		COVER_PREFIX,
		COVER_PRESETS,
		parseCustom,
		presetUrl,
		resolveCover
	} from '../../services/covers';
	import type { EventFormValues } from '../../services/types';
	import { loadEventDraft, saveEventDraft } from '../../services/eventDraft';
	import {
		Button,
		DateTimePicker,
		toDatetimeLocalValue,
		UploadError,
		uploadImage,
		uploadsEnabled
	} from '#lib';

	interface Props {
		initial?: Partial<EventFormValues>;
		submitLabel: string;
		/** Edit mode hides templates and allows past dates on existing events */
		mode?: 'create' | 'edit';
		/** Inside a side panel: one column on a plain backdrop; the theme shows on the cover only */
		inPanel?: boolean;
		/** Template id to pre-apply, e.g. from `?template=party` */
		templateId?: string | null;
		/** Locks the map pin (the backend can't add one to an event saved without it) */
		pinLocked?: boolean;
		/** Keeps what's typed in this browser so a reload doesn't lose it */
		keepDraft?: boolean;
		onsubmit: (values: EventFormValues) => Promise<void>;
		oncancel?: () => void;
	}

	let {
		initial = {},
		submitLabel,
		mode = 'create',
		inPanel = false,
		templateId = null,
		pinLocked = false,
		keepDraft = false,
		onsubmit,
		oncancel
	}: Props = $props();

	const draft = untrack(() => (keepDraft ? loadEventDraft() : null));

	// The form owns its values after mount — `initial` (or a saved draft) only seeds them
	let values = $state<EventFormValues>(
		untrack(() => ({
			name: initial.name ?? '',
			description: initial.description ?? '',
			date: initial.date ?? '',
			endDate: initial.endDate ?? '',
			location: initial.location ?? '',
			imageUrl: initial.imageUrl ?? presetUrl('minimal'),
			privacy: initial.privacy ?? 'PUBLIC',
			latitude: initial.latitude ?? null,
			longitude: initial.longitude ?? null,
			guestIds: initial.guestIds ?? [],
			...draft?.values,
			category:
				draft?.values.category ??
				initial.category ??
				EVENT_TEMPLATES.find((template) => template.id === draft?.template)?.category ??
				'OTHER'
		}))
	);

	let errors = $state<EventFormErrors>({});
	let submitting = $state(false);
	let activeTemplate = $state<string | null>(draft?.template ?? null);

	$effect(() => {
		if (!keepDraft) return;
		saveEventDraft({ values: $state.snapshot(values), template: activeTemplate });
	});
	let themeOpen = $state(false);

	const theme = $derived(resolveCover(values.imageUrl, values.name));
	// Dark themes flip the text that sits straight on the page (and the navbar) to white
	const dark = $derived(!inPanel && !theme.imageUrl && theme.preset?.ink === 'light');
	// Themes keep their real colors in dark mode, so the form over them does too; Minimal follows the app
	const fixed = $derived(!inPanel && !theme.imageUrl && theme.preset?.id !== 'minimal');

	$effect(() => {
		if (inPanel) return;
		pageTone.dark = dark;
		pageTone.fixed = fixed;
		return () => {
			pageTone.dark = false;
			pageTone.fixed = false;
		};
	});
	const themeName = $derived(
		parseCustom(values.imageUrl)
			? parseCustom(values.imageUrl)?.name || 'Custom theme'
			: (COVER_PRESETS.find((p) => presetUrl(p.id) === values.imageUrl)?.name ?? 'Your image')
	);

	let customUrl = $state(
		untrack(() => (values.imageUrl.startsWith(COVER_PREFIX) ? '' : values.imageUrl))
	);
	let uploading = $state(false);

	function applyCustomUrl() {
		const url = customUrl.trim();
		if (!/^https?:\/\/.+/.test(url)) {
			toast.error('Paste a full image link starting with http(s)://');
			return;
		}
		values.imageUrl = url;
	}

	async function handleUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		uploading = true;
		try {
			values.imageUrl = await uploadImage(file);
			toast.success('Image uploaded');
		} catch (err) {
			toast.error(
				err instanceof UploadError
					? err.message
					: 'Upload failed. Try another image or paste a link instead.'
			);
		} finally {
			uploading = false;
			input.value = '';
		}
	}

	function shuffleTheme() {
		const others = COVER_PRESETS.filter((p) => presetUrl(p.id) !== values.imageUrl);
		values.imageUrl = presetUrl(others[Math.floor(Math.random() * others.length)].id);
	}

	function applyTemplate(id: string) {
		const t = EVENT_TEMPLATES.find((t) => t.id === id);
		if (!t) return;
		activeTemplate = id;
		values.imageUrl = t.cover;
		values.name = t.name;
		values.description = t.description;
		values.category = t.category;
	}

	// A reload keeps the draft; picking a different template starts over from it
	untrack(() => templateId && templateId !== draft?.template && applyTemplate(templateId));

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		errors = validateEvent(values, {
			requireFuture: mode === 'create',
			// A pin is optional: online events and names like "Jamie's house" can go without one
			requirePin: false,
			validateEnd: mode === 'create'
		});
		if (Object.keys(errors).length) return;
		submitting = true;
		try {
			await onsubmit($state.snapshot(values));
		} finally {
			submitting = false;
		}
	}

	const minDate = toDatetimeLocalValue(Date.now());

	// A new start pushes the end to an hour later when the end is empty or would come first
	function keepEndAfterStart(start: string) {
		if (mode !== 'create') return;
		const startTime = new Date(start).getTime();
		if (!values.endDate || new Date(values.endDate).getTime() <= startTime) {
			values.endDate = toDatetimeLocalValue(startTime + 60 * 60 * 1000);
		}
	}

	// Glass rows: light glass on light themes, smoky glass with light text on dark or colorful ones
	const ui = $derived(
		dark
			? {
					field: 'rounded-2xl border border-lk-white/10 bg-lk-black-900/45 backdrop-blur-md',
					fieldHover: 'hover:bg-lk-black-900/30',
					text: 'text-lk-white',
					muted: 'text-lk-white/75',
					rowInput:
						'w-full border-0 bg-transparent p-0 text-sm font-medium text-lk-white placeholder:font-normal placeholder:text-lk-white/70 focus:ring-0 focus:outline-none',
					divide: 'divide-lk-white/10',
					glass: 'border-lk-white/10 bg-lk-black-900/45 hover:bg-lk-black-900/60',
					chip: 'bg-lk-white/15 text-lk-white/95 hover:bg-lk-white/25 hover:text-lk-white',
					dot: 'bg-lk-white/85',
					hollowDot: 'border-lk-white/70 bg-transparent',
					line: 'border-lk-white/30',
					linkInput:
						'border-lk-white/10 bg-lk-black-900/45 text-lk-white placeholder:text-lk-white/65 focus:border-lk-white/40',
					soft: 'bg-lk-white/10 text-lk-white/95 hover:bg-lk-white/20 hover:text-lk-white'
				}
			: {
					field:
						'rounded-2xl border border-lk-white/60 bg-lk-white/65 backdrop-blur-md dark:border-lk-black-300/60 dark:bg-lk-black-200/55',
					fieldHover: 'hover:bg-lk-white/25 dark:hover:bg-lk-black-300/50',
					text: 'text-lk-black-900',
					muted: 'text-lk-black-400 dark:text-lk-black-600',
					rowInput:
						'w-full border-0 bg-transparent p-0 text-sm font-medium text-lk-black-900 placeholder:font-normal placeholder:text-lk-black-500 dark:placeholder:text-lk-black-600 focus:ring-0 focus:outline-none',
					divide: 'divide-lk-black-900/6 dark:divide-lk-black-900/12',
					glass:
						'border-lk-white/70 bg-lk-white/50 hover:bg-lk-white/75 dark:border-lk-black-300/60 dark:bg-lk-black-200/55 dark:hover:bg-lk-black-200/80',
					chip: 'bg-lk-white/55 text-lk-black-500 hover:bg-lk-white/80 hover:text-lk-black-900 dark:text-lk-black-700 dark:bg-lk-black-200/55 dark:hover:bg-lk-black-200/80',
					dot: 'bg-lk-black-400 dark:bg-lk-black-600',
					hollowDot: 'border-lk-black-400 bg-lk-white',
					line: 'border-lk-black-300',
					linkInput: 'bg-lk-white/70 dark:border-lk-black-300/60 dark:bg-lk-black-200/55',
					soft: 'bg-lk-black-900/6 text-lk-black-700 hover:bg-lk-black-900/10 hover:text-lk-black-900'
				}
	);

	// e.g. GMT+01:00 · Africa/Lagos
	const timeZone = (() => {
		const name = Intl.DateTimeFormat().resolvedOptions().timeZone;
		const minutes = -new Date().getTimezoneOffset();
		const pad = (n: number) => String(Math.floor(Math.abs(n))).padStart(2, '0');
		return {
			name,
			city: name.split('/').pop()?.replace(/_/g, ' ') ?? name,
			offset: `GMT${minutes >= 0 ? '+' : '-'}${pad(minutes / 60)}:${pad(minutes % 60)}`
		};
	})();
</script>

<div class="contents" class:lk-fixed-palette={fixed}>
	<!-- The theme's moving scene fills the page at full strength; it crossfades when the theme changes -->
	{#if !inPanel}
		{#key values.imageUrl}
			<div
				class="pointer-events-none fixed inset-0 -z-10"
				transition:fade={{ duration: 600 }}
				aria-hidden="true"
			>
				{#if theme.imageUrl}
					<img
						src={theme.imageUrl}
						alt=""
						referrerpolicy="no-referrer"
						class="h-full w-full scale-110 object-cover opacity-40 blur-3xl"
					/>
				{:else if theme.preset}
					<ThemeScene preset={theme.preset} animated class="h-full w-full" />
				{/if}
			</div>
		{/key}
	{/if}

	<!-- Rises in on load; slides left while the theme panel is open so the form stays in view -->
	<form
		class="grid animate-rise gap-x-8 gap-y-6 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none {inPanel
			? ''
			: 'md:grid-cols-[300px_minmax(0,1fr)]'} {themeOpen && !inPanel ? 'lg:-translate-x-42' : ''}"
		onsubmit={handleSubmit}
		novalidate
	>
		<div class="space-y-4">
			<div class="relative">
				<EventCover
					pictureUrl={values.imageUrl}
					seed={values.name}
					class="{inPanel ? 'aspect-[5/2]' : 'aspect-square'} w-full rounded-2xl {theme.preset
						?.id === 'minimal' && !theme.imageUrl
						? 'ring-1 ring-lk-black-900/6 after:pointer-events-none after:absolute after:inset-0 after:bg-lk-black-900/6'
						: ''}"
				/>
				{#if uploadsEnabled}
					<label
						title="Upload an image"
						class="absolute top-3 left-3 grid size-9 cursor-pointer place-items-center rounded-full bg-lk-white/85 text-lk-black-900 shadow-card backdrop-blur transition-[scale,background-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 hover:bg-lk-white hover:text-lk-red-600 hover:shadow-card-hover active:scale-95"
					>
						<HugeiconsIcon
							icon={ImageUpload01Icon}
							size={17}
							color="currentColor"
							strokeWidth={1.8}
						/>
						<span class="sr-only">{uploading ? 'Uploading image' : 'Upload an image'}</span>
						<input
							type="file"
							accept="image/*"
							class="sr-only"
							onchange={handleUpload}
							disabled={uploading}
						/>
					</label>
				{:else}
					<!-- Cloudinary isn't configured yet, so point people to the link field -->
					<button
						type="button"
						title="Upload an image"
						aria-label="Upload an image"
						onclick={() =>
							toast.info("Image uploads aren't set up yet. Paste an image link under the theme.")}
						class="absolute top-3 left-3 grid size-9 cursor-pointer place-items-center rounded-full bg-lk-white/85 text-lk-black-900 shadow-card backdrop-blur transition-[scale,background-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-110 hover:bg-lk-white hover:text-lk-red-600 hover:shadow-card-hover active:scale-95"
					>
						<HugeiconsIcon
							icon={ImageUpload01Icon}
							size={17}
							color="currentColor"
							strokeWidth={1.8}
						/>
					</button>
				{/if}
				{#if uploading}
					<span
						class="absolute inset-0 grid place-items-center rounded-2xl bg-lk-black-900/30 text-sm font-medium text-lk-white"
					>
						Uploading…
					</span>
				{/if}
			</div>
			<!-- Theme, upload or a link set the cover -->
			<div class="flex gap-2">
				<button
					type="button"
					onclick={() => (themeOpen = !themeOpen)}
					aria-expanded={themeOpen}
					data-theme-trigger
					class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl border p-2 pr-3 text-left backdrop-blur-xl transition-colors {ui.glass}"
				>
					<EventCover pictureUrl={values.imageUrl} class="size-10 shrink-0 rounded-xl" />
					<span class="min-w-0 flex-1">
						<span class="block text-[11px] {ui.muted}">Select theme</span>
						<span class="block truncate text-sm font-medium {ui.text}">{themeName}</span>
					</span>
					<span class="shrink-0 {ui.muted}">
						<HugeiconsIcon icon={UnfoldMoreIcon} size={16} color="currentColor" strokeWidth={2} />
					</span>
				</button>
				<button
					type="button"
					onclick={shuffleTheme}
					data-theme-trigger
					aria-label="Random theme"
					title="Random theme"
					class="grid w-14 shrink-0 cursor-pointer place-items-center rounded-2xl border backdrop-blur-xl transition-colors {ui.glass} {ui.muted}"
				>
					<HugeiconsIcon icon={ShuffleIcon} size={17} color="currentColor" strokeWidth={2} />
				</button>
			</div>
			<div>
				<p
					class="mb-2 text-[13px] font-medium {dark
						? 'text-lk-white/85'
						: 'text-lk-black-500 dark:text-lk-black-700'}"
				>
					Use a link
				</p>
				<div class="flex gap-2">
					<div class="relative min-w-0 flex-1">
						<span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 {ui.muted}">
							<HugeiconsIcon icon={Link01Icon} size={15} color="currentColor" strokeWidth={2} />
						</span>
						<input
							type="url"
							bind:value={customUrl}
							placeholder="Paste an image link"
							aria-label="Image link"
							class="lk-input pl-10 {ui.linkInput} {theme.imageUrl &&
							values.imageUrl === customUrl.trim()
								? 'border-lk-black-900'
								: ''}"
							onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), applyCustomUrl())}
						/>
					</div>
					<button
						type="button"
						onclick={applyCustomUrl}
						class="h-9.5 shrink-0 cursor-pointer rounded-full px-4 text-sm font-medium transition-colors {ui.soft}"
					>
						Use link
					</button>
				</div>
			</div>
			{#if errors.imageUrl}
				<p class="text-xs font-medium text-lk-red-600">{errors.imageUrl}</p>
			{/if}
		</div>

		<div class="min-w-0 space-y-3">
			{#if mode === 'create'}
				<div>
					<p
						class="mb-2 px-1 text-[13px] {dark
							? 'text-lk-white/90'
							: 'text-lk-black-500 dark:text-lk-black-700'}"
					>
						Start from a template, or fill it in yourself
					</p>
					<div class="flex flex-wrap gap-1.5">
						{#each EVENT_TEMPLATES as t (t.id)}
							<button
								type="button"
								onclick={() => applyTemplate(t.id)}
								aria-pressed={activeTemplate === t.id}
								class="flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium backdrop-blur-md transition-colors duration-150
								{activeTemplate === t.id ? 'bg-lk-black-900 text-lk-white' : ui.chip}"
							>
								<HugeiconsIcon icon={t.icon} size={14} color="currentColor" strokeWidth={1.8} />
								{t.label}
							</button>
						{/each}
					</div>
				</div>
			{/if}

			<div class="pt-1 pb-2">
				<label for="ev-name" class="sr-only">Event name</label>
				<input
					id="ev-name"
					class="w-full border-0 bg-transparent p-0 {inPanel
						? 'text-[1.75rem]'
						: 'text-[2.5rem]'} leading-tight font-semibold tracking-tight
					focus:ring-0 focus:outline-none {dark
						? 'text-lk-white placeholder:text-lk-white/60'
						: 'text-lk-black-900 placeholder:text-lk-black-900/25'}"
					placeholder="Event Name"
					bind:value={values.name}
					aria-invalid={!!errors.name}
				/>
				{#if errors.name}<p class="mt-1 text-xs font-medium text-lk-red-600">{errors.name}</p>{/if}
			</div>

			<!-- When: start and end joined by a small timeline, the time zone beside them.
		     Raised above the rows below so the date pickers can open over them. -->
			<div class="relative z-20 flex gap-2">
				<div class="{ui.field} min-w-0 flex-1 p-2">
					<div class="grid grid-cols-[1rem_auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-2">
						<span class="relative flex h-full flex-col items-center justify-center">
							<span class="size-2 rounded-full {ui.dot}"></span>
						</span>
						<label for="ev-date" class="text-sm {ui.muted}">Start</label>
						<DateTimePicker
							id="ev-date"
							label="Start"
							bind:value={values.date}
							min={mode === 'create' ? minDate : undefined}
							invalid={!!errors.date}
							{dark}
							onchange={keepEndAfterStart}
						/>

						<span class="relative flex h-full flex-col items-center justify-center">
							<span class="absolute -top-4 bottom-1/2 border-l border-dashed {ui.line}"></span>
							<span class="relative size-2 rounded-full border {ui.hollowDot}"></span>
						</span>
						<label for="ev-end-date" class="text-sm {ui.muted}">End</label>
						<DateTimePicker
							id="ev-end-date"
							label="End"
							bind:value={values.endDate}
							min={values.date || (mode === 'create' ? minDate : undefined)}
							readonly={mode === 'edit'}
							invalid={!!errors.endDate}
							{dark}
						/>
					</div>
				</div>
				<div class="{ui.field} hidden w-36 shrink-0 flex-col justify-center gap-1 p-3 sm:flex">
					<span class={ui.muted}>
						<HugeiconsIcon icon={Globe02Icon} size={16} color="currentColor" strokeWidth={1.8} />
					</span>
					<p class="font-mono text-xs {ui.text}">{timeZone.offset}</p>
					<p class="truncate text-xs {ui.muted}" title={timeZone.name}>{timeZone.city}</p>
				</div>
			</div>
			{#if errors.date || errors.endDate}
				<p class="px-1 text-xs font-medium text-lk-red-600">{errors.date ?? errors.endDate}</p>
			{:else if mode === 'edit'}
				<p
					class="px-1 text-xs {dark
						? 'text-lk-white/85'
						: 'text-lk-black-400 dark:text-lk-black-600'}"
				>
					The end time is set when the event is created.
				</p>
			{/if}

			<LocationPicker
				bind:value={values.location}
				bind:latitude={values.latitude}
				bind:longitude={values.longitude}
				{pinLocked}
				{dark}
				error={errors.location ?? errors.latitude ?? errors.longitude}
				fieldClass="{ui.field} {ui.fieldHover}"
				textClass={ui.text}
				mutedClass={ui.muted}
			/>

			<label class="{ui.field} flex cursor-text items-start gap-3 px-4 py-3">
				<span class="mt-0.5 {ui.muted}">
					<HugeiconsIcon
						icon={TextAlignLeftIcon}
						size={18}
						color="currentColor"
						strokeWidth={1.8}
					/>
				</span>
				<span class="min-w-0 flex-1">
					<textarea
						id="ev-desc"
						rows="3"
						class="{ui.rowInput} resize-y"
						placeholder="Add description: dress code, agenda, what to bring…"
						bind:value={values.description}
						aria-invalid={!!errors.description}></textarea>
					{#if errors.description}
						<span class="block text-xs font-medium text-lk-red-600">{errors.description}</span>
					{/if}
				</span>
			</label>

			<p
				class="px-1 pt-3 text-sm font-medium {dark
					? 'text-lk-white/90'
					: 'text-lk-black-500 dark:text-lk-black-700'}"
			>
				Event options
			</p>
			<div class="{ui.field} divide-y px-4 {ui.divide}">
				<div class="py-3">
					<PrivacyPicker bind:value={values.privacy} {dark} />
				</div>
				{#if mode === 'create'}
					<div class="py-3">
						<InviteGuests bind:value={values.guestIds} {dark} />
					</div>
				{/if}
			</div>

			<!-- On dark themes the main button turns white, like Luma -->
			<div
				class="space-y-1 pt-4 {dark
					? '[&_button[type=submit]]:bg-lk-white [&_button[type=submit]]:text-lk-black-900 [&_button[type=submit]:hover]:bg-lk-white/90 [&_button[type=submit]:hover]:text-lk-black-900'
					: ''}"
			>
				<Button size="lg" type="submit" fullWidth loading={submitting}>{submitLabel}</Button>
				{#if oncancel}
					<!-- Text only: it darkens (or brightens on dark themes) on hover, no background -->
					<button
						type="button"
						onclick={oncancel}
						class="h-9.5 w-full cursor-pointer text-sm font-medium transition-colors {dark
							? 'text-lk-white/75 hover:text-lk-white'
							: 'text-lk-black-500 hover:text-lk-black-900 dark:text-lk-black-600 dark:hover:text-lk-black-900'}"
					>
						Cancel
					</button>
				{/if}
			</div>
		</div>
	</form>

	<ThemePanel
		bind:value={values.imageUrl}
		bind:open={themeOpen}
		{dark}
		placement={inPanel ? 'beside-panel' : 'page'}
	/>
</div>
