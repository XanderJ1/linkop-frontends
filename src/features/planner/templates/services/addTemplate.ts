import { AddTemplateStore } from '$houdini';
import { runMutation } from '#lib/helpers/mutation.js';
import { addTemplateInput, type TemplateMappings } from './templateRequests';

export async function addTemplate(name: string, content: string, mappings: TemplateMappings) {
	const store = new AddTemplateStore();
	return runMutation(
		() => store.mutate({ input: addTemplateInput(name, content, mappings) }),
		(data) => data.addTemplate,
		"Couldn't save your template. Your content is still here so you can try again."
	);
}
