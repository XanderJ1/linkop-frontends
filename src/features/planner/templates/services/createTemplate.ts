import type { AddTemplateInput } from '$houdini/graphql/inputs';
import { addTemplateInput, type TemplateMappings } from './templateRequests.ts';

interface Outcome {
	ok: boolean;
	message: string;
}

export async function createTemplate(
	name: string,
	content: string,
	mappings: TemplateMappings,
	requests: {
		list: () => Promise<readonly { name: string }[]>;
		create: (input: AddTemplateInput) => Promise<Outcome>;
	}
): Promise<Outcome> {
	let input: AddTemplateInput;
	try {
		input = addTemplateInput(name, content, mappings);
	} catch (error) {
		return {
			ok: false,
			message: error instanceof Error ? error.message : 'Check the template fields.'
		};
	}
	let templates: readonly { name: string }[];
	try {
		templates = await requests.list();
	} catch {
		return {
			ok: false,
			message: "Couldn't check existing template names. Your draft is still here; try again."
		};
	}
	if (templates.some((template) => template.name === input.name)) {
		return {
			ok: false,
			message:
				'A template with this name already exists. Choose another name; adding it again will not replace it.'
		};
	}
	return requests.create(input);
}
