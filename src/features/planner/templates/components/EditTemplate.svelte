<script lang="ts">
	import { untrack } from 'svelte';
	import { Button, Skeleton } from '#lib';
	import { session } from '#stores/session.store.svelte.js';
	import { loadSavedTemplates, loadTemplateCapabilities } from '../services/manageTemplates';
	import type { SavedEmailTemplate } from '../services/templateManagement';
	import TemplateEditor from './TemplateEditor.svelte';

	let { templateId }: { templateId: string } = $props();
	let template = $state<SavedEmailTemplate | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let canUpdate = $state(false);
	let version = 0;

	async function load(id = templateId, userId = session.user?.id) {
		const request = ++version;
		loading = true;
		error = null;
		template = null;
		try {
			const [templates, capabilities] = await Promise.all([
				loadSavedTemplates(),
				loadTemplateCapabilities()
			]);
			if (request !== version) return;
			const found = templates.find((item) => item.id === id);
			if (!found) throw new Error('This template was deleted or is no longer available.');
			if (!userId || found.creatorId !== userId)
				throw new Error('Only the creator can edit this template.');
			canUpdate = capabilities.update;
			template = found;
		} catch (cause) {
			if (request === version)
				error = cause instanceof Error ? cause.message : "Couldn't load the template. Try again.";
		} finally {
			if (request === version) loading = false;
		}
	}

	$effect(() => {
		const id = templateId;
		const userId = session.user?.id;
		untrack(() => void load(id, userId));
		return () => {
			version++;
		};
	});
</script>

{#if loading}
	<div class="space-y-5" role="status" aria-label="Loading email template">
		<Skeleton height="40px" width="60%" /><Skeleton variant="block" height="320px" />
	</div>
{:else if error}
	<div class="lk-card space-y-4 p-6">
		<p role="alert" class="text-sm text-lk-red-600">{error}</p>
		<div class="flex flex-wrap gap-3">
			<Button variant="secondary" onclick={() => void load()}>Try again</Button><Button
				href="/planner/templates"
				variant="ghost">Back to templates</Button
			>
		</div>
	</div>
{:else if template}
	{#key template.id}<TemplateEditor {template} {canUpdate} />{/key}
{/if}
