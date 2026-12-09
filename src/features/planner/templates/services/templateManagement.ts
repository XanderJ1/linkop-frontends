import {
	templateErrors,
	templatePlaceholders,
	templateVariable,
	type TemplateMappings
} from './templateRequests.ts';

export interface SavedEmailTemplate {
	id: string;
	name: string;
	template: string;
	creatorId: string;
	contract: readonly { key: string; value: string }[];
}

interface Outcome {
	ok: boolean;
	message: string;
}

export function templateUpdateInput(
	template: SavedEmailTemplate,
	name: string,
	content: string,
	mappings: TemplateMappings
) {
	const saved = Object.fromEntries(template.contract.map(({ key, value }) => [key, value]));
	const error = Object.values(templateErrors(name, content, mappings, saved)).find(Boolean);
	if (error) throw new Error(error);
	const placeholders = templatePlaceholders(content);
	return {
		templateId: template.id,
		name: name.trim(),
		content,
		contract: [
			...template.contract.filter(({ key }) => !placeholders.includes(key)),
			...placeholders.map((key) => ({ key, value: templateVariable(key, mappings) }))
		]
	};
}

function contractKey(contract: SavedEmailTemplate['contract']) {
	return JSON.stringify([...contract].map(({ key, value }) => [key, value]).sort());
}

function unchanged(a: SavedEmailTemplate, b: SavedEmailTemplate) {
	return (
		a.name === b.name &&
		a.template === b.template &&
		contractKey(a.contract) === contractKey(b.contract)
	);
}

export async function saveTemplateChanges(
	template: SavedEmailTemplate,
	name: string,
	content: string,
	mappings: TemplateMappings,
	userId: string,
	requests: {
		list: () => Promise<readonly SavedEmailTemplate[]>;
		update: (input: ReturnType<typeof templateUpdateInput>) => Promise<Outcome>;
	}
): Promise<Outcome & { template?: SavedEmailTemplate }> {
	try {
		if (!userId || template.creatorId !== userId)
			return { ok: false, message: 'Only the creator can edit this template.' };
		const input = templateUpdateInput(template, name, content, mappings);
		const templates = await requests.list();
		const current = templates.find((item) => item.id === template.id);
		if (!current || current.creatorId !== userId || !unchanged(current, template))
			return {
				ok: false,
				message: 'This template changed or was deleted. Reload it before saving.'
			};
		if (templates.some((item) => item.id !== template.id && item.name === input.name))
			return {
				ok: false,
				message: 'Another template already uses this name. Choose a different name.'
			};
		const result = await requests.update(input);
		if (!result.ok) return result;
		const saved = (await requests.list()).find((item) => item.id === template.id);
		if (
			!saved ||
			saved.creatorId !== userId ||
			saved.name !== input.name ||
			saved.template !== input.content ||
			contractKey(saved.contract) !== contractKey(input.contract)
		)
			return {
				ok: false,
				message:
					"Couldn't verify the saved template. Your changes are still here; reload before retrying."
			};
		return { ok: true, message: 'Template updated', template: saved };
	} catch {
		return {
			ok: false,
			message:
				"Couldn't save and verify the template. Your changes are still here; reload before retrying."
		};
	}
}

export async function removeTemplate(
	template: SavedEmailTemplate,
	userId: string,
	requests: {
		list: () => Promise<readonly SavedEmailTemplate[]>;
		remove: (input: { templateId: string }) => Promise<Outcome>;
	}
): Promise<Outcome> {
	try {
		if (!userId || template.creatorId !== userId)
			return { ok: false, message: 'Only the creator can delete this template.' };
		const current = (await requests.list()).find((item) => item.id === template.id);
		if (!current) return { ok: true, message: 'Template already deleted' };
		if (current.creatorId !== userId || !unchanged(current, template))
			return { ok: false, message: 'This template changed. Refresh the list before deleting it.' };
		const result = await requests.remove({ templateId: template.id });
		if (!result.ok) return result;
		if ((await requests.list()).some((item) => item.id === template.id))
			return { ok: false, message: 'The template is still saved. Refresh before trying again.' };
		return { ok: true, message: 'Template deleted' };
	} catch {
		return {
			ok: false,
			message: "Couldn't verify deletion. Refresh the list before trying again."
		};
	}
}
