import { DeleteTemplateStore, FetchTemplatesStore, UpdateTemplateStore } from '$houdini';
import { session } from '#stores/session.store.svelte.js';
import { runMutation } from '#lib/helpers/mutation.js';
import { saveTemplateChanges, removeTemplate, type SavedEmailTemplate } from './templateManagement';
import type { TemplateMappings } from './templateRequests';

export async function loadSavedTemplates(): Promise<readonly SavedEmailTemplate[]> {
	const result = await new FetchTemplatesStore().fetch({ policy: 'NetworkOnly' });
	if (result.errors?.length) throw result.errors;
	if (!result.data?.fetchTemplates) throw new Error('Templates were not returned.');
	return result.data.fetchTemplates;
}

export function updateEmailTemplate(
	template: SavedEmailTemplate,
	name: string,
	content: string,
	mappings: TemplateMappings
) {
	const store = new UpdateTemplateStore();
	return saveTemplateChanges(template, name, content, mappings, session.user?.id ?? '', {
		list: loadSavedTemplates,
		update: (input) =>
			runMutation(
				() => store.mutate(input),
				(data) => data.updateTemplate,
				"Couldn't update the template. Your changes are still here."
			)
	});
}

export function deleteEmailTemplate(template: SavedEmailTemplate) {
	const store = new DeleteTemplateStore();
	return removeTemplate(template, session.user?.id ?? '', {
		list: loadSavedTemplates,
		remove: (input) =>
			runMutation(
				() => store.mutate(input),
				(data) => data.deleteTemplate,
				"Couldn't delete the template. Refresh before retrying."
			)
	});
}
