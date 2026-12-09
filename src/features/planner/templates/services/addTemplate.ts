import { AddTemplateStore, FetchTemplatesStore } from '$houdini';
import { runMutation } from '#lib/helpers/mutation.js';
import type { TemplateMappings } from './templateRequests';
import { createTemplate } from './createTemplate';

export async function addTemplate(name: string, content: string, mappings: TemplateMappings) {
	const store = new AddTemplateStore();
	const templates = new FetchTemplatesStore();
	return createTemplate(name, content, mappings, {
		list: async () => {
			const result = await templates.fetch({ policy: 'NetworkOnly' });
			if (result.errors?.length) throw result.errors;
			if (!result.data?.fetchTemplates) throw new Error('Template names could not be checked');
			return result.data.fetchTemplates;
		},
		create: (input) =>
			runMutation(
				() => store.mutate({ input }),
				(data) => data.addTemplate,
				"Couldn't save your template. Your content is still here so you can try again."
			)
	});
}
