<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { Button, PageHeader } from '#lib';
	import { addTemplate } from '../services/addTemplate';
	import {
		TEMPLATE_NAMES,
		TEMPLATE_VARIABLES,
		templateErrors,
		templatePlaceholders,
		templatePreviewDocument,
		templateVariable,
		type TemplateMappings
	} from '../services/templateRequests';

	let name = $state('');
	let content = $state('');
	let mappings = $state<TemplateMappings>({});
	let saving = $state(false);
	let submitted = $state(false);
	let error = $state<string | null>(null);
	let savedName = $state<string | null>(null);
	const formId = $props.id();
	const placeholders = $derived(templatePlaceholders(content));
	const errors = $derived(templateErrors(name, content, mappings));
	const preview = $derived(templatePreviewDocument(content, mappings));

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		submitted = true;
		error = null;
		savedName = null;
		if (errors.name || errors.content || errors.contract) {
			const unmappedIndex = placeholders.findIndex(
				(placeholder) => !templateVariable(placeholder, mappings)
			);
			const invalidField = errors.name
				? 'name'
				: errors.content
					? 'content'
					: `mapping-${unmappedIndex}`;
			document.getElementById(`${formId}-${invalidField}`)?.focus();
			return;
		}
		saving = true;
		const outcome = await addTemplate(name, content, mappings);
		saving = false;
		if (!outcome.ok) {
			error = outcome.message;
			return;
		}
		savedName = name.trim();
		name = '';
		content = '';
		mappings = {};
		submitted = false;
		toast.success('Template added');
	}
</script>

<div class="space-y-6">
	<div class="space-y-4">
		<a href="/planner/templates" class="text-sm text-lk-black-500 hover:text-lk-black-900">
			&larr; Email templates
		</a>
		<PageHeader
			title="Add an email template"
			description="Paste your HTML, map its placeholders, and preview the result."
		/>
	</div>

	{#if savedName}
		<p role="status" class="lk-card px-5 py-4 text-sm text-lk-black-700">
			Template <strong class="break-all">{savedName}</strong> was added. You can add another below.
		</p>
	{/if}

	<form onsubmit={save} novalidate aria-busy={saving} class="space-y-6">
		<fieldset disabled={saving} class="min-w-0 space-y-6">
			<div class="space-y-2">
				<label for="{formId}-name" class="block text-sm font-medium text-lk-black-900"
					>Template name</label
				>
				<p id="{formId}-name-help" class="text-sm text-lk-black-500">
					Choose a known name or enter your own. Invitations use <code>inviteTemplate</code>; event
					updates use <code>sendUpdateTemplate</code>.
				</p>
				<input
					id="{formId}-name"
					bind:value={name}
					list="{formId}-names"
					autocomplete="off"
					required
					aria-invalid={submitted && !!errors.name}
					aria-describedby="{formId}-name-help {submitted && errors.name
						? `${formId}-name-error`
						: ''}"
					class="w-full rounded-xl border border-lk-black-200 bg-lk-white px-3.5 py-3 text-sm text-lk-black-900 focus:border-lk-black-500 focus:ring-lk-black-500"
				/>
				<datalist id="{formId}-names">
					{#each TEMPLATE_NAMES as template (template.value)}
						<option value={template.value}>{template.label}</option>
					{/each}
				</datalist>
				{#if submitted && errors.name}
					<p id="{formId}-name-error" class="text-sm text-lk-red-600" role="alert">{errors.name}</p>
				{/if}
			</div>

			<div class="space-y-2">
				<label for="{formId}-content" class="block text-sm font-medium text-lk-black-900"
					>HTML content</label
				>
				<p id="{formId}-content-help" class="text-sm text-lk-black-500">
					Paste a complete email or an HTML fragment. Use placeholders such as <code
						>{'{EventName}'}</code
					>
					and <code>{'{Message}'}</code> for event details.
				</p>
				<textarea
					id="{formId}-content"
					bind:value={content}
					rows="12"
					required
					spellcheck="false"
					autocapitalize="off"
					aria-invalid={submitted && !!errors.content}
					aria-describedby="{formId}-content-help {submitted && errors.content
						? `${formId}-content-error`
						: ''}"
					placeholder={'<h1>{EventName}</h1>\n<p>{Message}</p>'}
					class="w-full resize-y rounded-xl border border-lk-black-200 bg-lk-white px-3.5 py-3 font-mono text-sm text-lk-black-900 focus:border-lk-black-500 focus:ring-lk-black-500"
				></textarea>
				{#if submitted && errors.content}
					<p id="{formId}-content-error" class="text-sm text-lk-red-600" role="alert">
						{errors.content}
					</p>
				{/if}
			</div>

			<section aria-labelledby="{formId}-contract-title" class="lk-card space-y-4 p-5 sm:p-6">
				<div class="space-y-1">
					<h2 id="{formId}-contract-title" class="text-lg font-medium text-lk-black-900">
						Contract
					</h2>
					<p class="text-sm text-lk-black-500">
						Select the event value for each placeholder found in your HTML. Notification values are
						available in event updates.
					</p>
				</div>
				{#if placeholders.length}
					<div class="space-y-4">
						{#each placeholders as placeholder, index (placeholder)}
							<div class="space-y-1.5">
								<label
									for="{formId}-mapping-{index}"
									class="block font-mono text-sm break-all text-lk-black-700">{placeholder}</label
								>
								<select
									id="{formId}-mapping-{index}"
									value={templateVariable(placeholder, mappings)}
									onchange={(event) => (mappings[placeholder] = event.currentTarget.value)}
									required
									aria-invalid={submitted && !templateVariable(placeholder, mappings)}
									aria-describedby={submitted && errors.contract
										? `${formId}-contract-error`
										: undefined}
									class="w-full rounded-xl border border-lk-black-200 bg-lk-white px-3.5 py-3 text-sm text-lk-black-900 focus:border-lk-black-500 focus:ring-lk-black-500"
								>
									<option value="">Select a value</option>
									{#each TEMPLATE_VARIABLES as variable (variable.value)}
										<option value={variable.value}>{variable.label} ({variable.value})</option>
									{/each}
								</select>
							</div>
						{/each}
					</div>
				{:else}
					<p class="text-sm text-lk-black-500">
						No placeholders yet. Static HTML can be saved without any mappings.
					</p>
				{/if}
				{#if submitted && errors.contract}
					<p id="{formId}-contract-error" class="text-sm text-lk-red-600" role="alert">
						{errors.contract}
					</p>
				{/if}
			</section>
		</fieldset>

		<section aria-labelledby="{formId}-preview-title" class="space-y-3">
			<div class="space-y-1">
				<h2 id="{formId}-preview-title" class="text-lg font-medium text-lk-black-900">Preview</h2>
				<p class="text-sm text-lk-black-500">
					Sample values replace mapped placeholders. Email clients may display your HTML
					differently.
				</p>
			</div>
			{#if content.trim()}
				<iframe
					title="Email template preview with sample event details"
					sandbox=""
					referrerpolicy="no-referrer"
					srcdoc={preview}
					class="h-120 w-full rounded-xl border border-lk-black-200 bg-white"
				></iframe>
			{:else}
				<div class="lk-card px-5 py-12 text-center text-sm text-lk-black-500">
					Your email preview will appear here when you paste HTML.
				</div>
			{/if}
		</section>

		{#if error}
			<p role="alert" class="text-sm text-lk-red-600">{error}</p>
		{/if}
		<div class="flex justify-end">
			<Button type="submit" loading={saving} size="lg"
				>{saving ? 'Saving template…' : 'Add template'}</Button
			>
		</div>
	</form>
</div>
