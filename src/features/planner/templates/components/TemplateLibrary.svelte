<script lang="ts">
	import { onMount } from 'svelte';
	import { FetchTemplatesStore } from '$houdini';
	import { missingQueryField } from '#lib/helpers/graphql.js';
	import { Button, EmptyState, Modal, PageHeader, SearchInput, Skeleton } from '#lib';
	import { savedTemplateMappings, templatePreviewDocument } from '../services/templateRequests';

	const store = new FetchTemplatesStore();
	let loading = $state(true);
	let refreshing = $state(false);
	let error = $state<string | null>(null);
	let search = $state('');
	let selectedId = $state<string | null>(null);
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
		try {
			const result = await store.fetch({ policy: 'NetworkOnly' });
			if (result.errors?.length) throw result.errors;
			if (!result.data?.fetchTemplates) throw new Error('Templates were not returned');
			if (active) error = null;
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
			<Button variant="secondary" disabled={refreshing} onclick={() => void refresh()}
				>Refresh</Button
			>
			<Button href="/planner/templates/create">Add template</Button>
		{/snippet}
	</PageHeader>
	<SearchInput bind:value={search} placeholder="Search templates" />
	{#if error}<p role="alert" class="text-sm text-lk-red-600">{error}</p>{/if}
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
					<li class="lk-card flex flex-wrap items-center justify-between gap-3 p-5">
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
						<Button variant="secondary" onclick={() => (selectedId = template.id)}
							>View template</Button
						>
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
