<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { FetchTemplatesStore } from '$houdini';
	import { missingQueryField } from '#lib/helpers/graphql.js';
	import { Button, EmptyState, Modal, PageHeader, SearchInput, Skeleton } from '#lib';
	import { savedTemplateMappings, templatePreviewDocument } from '../services/templateRequests';
	import { session } from '#stores/session.store.svelte.js';
	import { deleteEmailTemplate, loadTemplateCapabilities } from '../services/manageTemplates';
	import type { TemplateCapabilities } from '../services/templateMutationContract';
	import type { SavedEmailTemplate } from '../services/templateManagement';

	const store = new FetchTemplatesStore();
	let loading = $state(true);
	let refreshing = $state(false);
	let error = $state<string | null>(null);
	let search = $state('');
	let selectedId = $state<string | null>(null);
	let capabilities = $state<TemplateCapabilities | null>(null);
	let actionError = $state<string | null>(null);
	let deleteTarget = $state<SavedEmailTemplate | null>(null);
	let deleting = $state(false);
	let deleteError = $state<string | null>(null);
	let active = false;
	const templates = $derived($store.data?.fetchTemplates ?? []);
	const shown = $derived(
		templates.filter((template) =>
			template.name.toLowerCase().includes(search.trim().toLowerCase())
		)
	);
	const selected = $derived(templates.find((template) => template.id === selectedId));
	const preview = $derived(
		selected
			? templatePreviewDocument(
					selected.template,
					savedTemplateMappings(selected.template, selected.contract)
				)
			: ''
	);

	async function refresh() {
		if (!active || refreshing) return;
		refreshing = true;
		capabilities = null;
		try {
			const [result, actions] = await Promise.all([
				store.fetch({ policy: 'NetworkOnly' }),
				loadTemplateCapabilities().catch(() => null)
			]);
			if (result.errors?.length) throw result.errors;
			if (!result.data?.fetchTemplates) throw new Error('Templates were not returned');
			if (active) {
				error = null;
				capabilities = actions;
				actionError = actions
					? null
					: 'Template actions could not be checked. Click Refresh to try again.';
			}
		} catch (cause) {
			if (active)
				error = missingQueryField(cause, 'fetchTemplates')
					? 'Saved templates are not available on this server yet. Ask the administrator to update the API, then click Refresh.'
					: "Couldn't load the saved templates. Try again.";
		} finally {
			if (active) {
				loading = false;
				refreshing = false;
			}
		}
	}

	function closeDelete() {
		if (deleting) return;
		deleteTarget = null;
		deleteError = null;
	}

	async function confirmDelete() {
		if (!deleteTarget || deleting || !capabilities?.delete) return;
		const id = deleteTarget.id;
		deleting = true;
		deleteError = null;
		const outcome = await deleteEmailTemplate(deleteTarget);
		if (!active) return;
		if (!outcome.ok) {
			deleteError = outcome.message;
			deleting = false;
			return;
		}
		if (selectedId === id) selectedId = null;
		deleteTarget = null;
		toast.success(outcome.message);
		await refresh();
		deleting = false;
	}

	onMount(() => {
		active = true;
		void refresh();
		return () => {
			active = false;
		};
	});
</script>

<div class="space-y-6">
	<PageHeader
		title="Email templates"
		description="Browse saved templates and preview the emails they produce."
	>
		{#snippet actions()}
			<Button variant="secondary" disabled={refreshing || deleting} onclick={() => void refresh()}
				>Refresh</Button
			>
			<Button href="/planner/templates/create">Add template</Button>
		{/snippet}
	</PageHeader>
	<SearchInput bind:value={search} placeholder="Search templates" />
	{#if error}<p role="alert" class="text-sm text-lk-red-600">{error}</p>{/if}
	{#if actionError}
		<p role="status" class="text-sm text-lk-black-500">{actionError}</p>
	{:else if capabilities && templates.some((template) => template.creatorId === session.user?.id) && (!capabilities.update || !capabilities.delete)}
		<p role="status" class="text-sm text-lk-black-500">
			Template {capabilities.update
				? 'deletion is'
				: capabilities.delete
					? 'editing is'
					: 'editing and deletion are'} not available on this server yet. Click Refresh after the API
			is updated.
		</p>
	{/if}
	<div aria-busy={loading}>
		{#if loading}
			<div class="space-y-3" role="status" aria-label="Loading templates">
				{#each Array(3) as _, i (i)}<div class="lk-card p-6">
						<Skeleton height="20px" width="45%" />
					</div>{/each}
			</div>
		{:else if !shown.length && !error}
			<EmptyState
				title={search.trim() ? 'No matching templates' : 'No templates yet'}
				description={search.trim()
					? 'Try another template name.'
					: 'Add your first HTML email template to get started.'}
			/>
		{:else}
			<ul class="space-y-3" aria-label="Saved email templates">
				{#each shown as template (template.id)}
					<li
						class="lk-card flex flex-col items-stretch gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="min-w-0 flex-1">
							<h2 class="font-medium break-all text-lk-black-900">{template.name}</h2>
							<p class="mt-1 text-xs text-lk-black-500">
								{template.contract.length} placeholder {template.contract.length === 1
									? 'mapping'
									: 'mappings'}
							</p>
							{#if templates.filter((other) => other.name === template.name).length > 1}
								<p class="mt-1 text-xs text-lk-red-600">
									Multiple templates share this name. The backend chooses the first match.
								</p>
							{/if}
						</div>
						<div class="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
							<Button
								variant="secondary"
								disabled={deleting}
								onclick={() => (selectedId = template.id)}>View template</Button
							>
							{#if template.creatorId === session.user?.id}
								<Button
									variant="secondary"
									href={`/planner/templates/${encodeURIComponent(template.id)}/edit`}
									disabled={deleting || !capabilities?.update}
									title={capabilities?.update
										? 'Edit this template'
										: 'Editing requires an API update or Refresh'}>Edit</Button
								>
								<Button
									variant="softdanger"
									disabled={deleting || !capabilities?.delete}
									title={capabilities?.delete
										? 'Delete this template'
										: 'Deletion requires an API update or Refresh'}
									onclick={() => {
										deleteTarget = template;
										deleteError = null;
									}}>Delete</Button
								>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>

<Modal
	open={!!selected}
	onclose={() => (selectedId = null)}
	title={selected?.name ?? 'Email template'}
	description="Preview with sample event details"
	size="lg"
>
	{#if selected}
		<div class="space-y-5">
			<iframe
				title="Saved email template preview"
				sandbox=""
				referrerpolicy="no-referrer"
				srcdoc={preview}
				class="h-100 w-full rounded-xl border border-lk-black-200 bg-white"
			></iframe>
			<details>
				<summary class="cursor-pointer text-sm font-medium text-lk-black-700">HTML content</summary>
				<pre
					class="mt-3 max-h-64 overflow-auto rounded-xl bg-lk-black-900/5 p-4 text-xs break-all whitespace-pre-wrap text-lk-black-700">{selected.template}</pre>
			</details>
			<div class="space-y-2">
				<h2 class="text-sm font-medium text-lk-black-900">Contract</h2>
				{#each selected.contract as mapping (mapping.key)}
					<p class="font-mono text-xs break-all text-lk-black-600">
						{mapping.key} → {mapping.value}
					</p>
				{:else}<p class="text-sm text-lk-black-500">
						This template has no placeholder mappings.
					</p>{/each}
			</div>
		</div>
	{/if}
</Modal>

<Modal open={!!deleteTarget} onclose={closeDelete} title="Delete email template?" size="sm">
	{#if deleteTarget}
		<div class="space-y-3">
			<p class="text-sm text-lk-black-600">
				Delete <strong class="break-all">{deleteTarget.name}</strong>? This cannot be undone. Future
				emails that use this template may be affected.
			</p>
			{#if deleteError}<p role="alert" class="text-sm text-lk-red-600">{deleteError}</p>{/if}
		</div>
	{/if}
	{#snippet footer()}
		<div class="flex w-full flex-wrap justify-end gap-3">
			<Button variant="secondary" disabled={deleting} onclick={closeDelete}>Keep template</Button>
			<Button variant="danger" loading={deleting} onclick={() => void confirmDelete()}
				>Delete template</Button
			>
		</div>
	{/snippet}
</Modal>
