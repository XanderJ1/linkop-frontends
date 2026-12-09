import { FetchTemplatesStore } from '$houdini';
import client from '../../../../client';
import { auth } from '#stores/auth.store.svelte.js';
import { session } from '#stores/session.store.svelte.js';
import { runMutation } from '#lib/helpers/mutation.js';
import {
	saveTemplateChanges,
	removeTemplate,
	type SavedEmailTemplate,
	type templateUpdateInput
} from './templateManagement';
import {
	TEMPLATE_CAPABILITIES,
	UPDATE_TEMPLATE,
	DELETE_TEMPLATE,
	templateCapabilities
} from './templateMutationContract';
import type { TemplateMappings } from './templateRequests';

interface GraphQLResult<T> {
	data: T | null;
	errors?: { message: string }[];
}
interface CallResult {
	success: boolean;
	message: string | null;
	code: number;
}

// These two mutations need a feature-local transport until both are published in
// the schema. Reuse the configured Houdini URL and the same current bearer token.
async function request<T>(query: string, variables: object = {}): Promise<GraphQLResult<T>> {
	const response = await fetch(client.url, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			...(auth.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : {})
		},
		body: JSON.stringify({ query, variables }),
		signal: AbortSignal.timeout(20_000)
	});
	if (!response.ok) throw new Error(`Template request failed (HTTP ${response.status}).`);
	return response.json();
}

export async function loadTemplateCapabilities() {
	const result = await request<{
		__schema: { mutationType: { fields: { name: string }[] } | null };
	}>(TEMPLATE_CAPABILITIES);
	if (result.errors?.length || !result.data?.__schema)
		throw new Error('Template actions could not be checked.');
	return templateCapabilities(
		result.data.__schema.mutationType?.fields.map(({ name }) => name) ?? []
	);
}

export async function loadSavedTemplates(): Promise<readonly SavedEmailTemplate[]> {
	const result = await new FetchTemplatesStore().fetch({ policy: 'NetworkOnly' });
	if (result.errors?.length) throw result.errors;
	if (!result.data?.fetchTemplates) throw new Error('Templates were not returned.');
	return result.data.fetchTemplates;
}

async function mutate(
	kind: 'update' | 'delete',
	input: ReturnType<typeof templateUpdateInput> | { templateId: string }
) {
	const capabilities = await loadTemplateCapabilities();
	if (!capabilities[kind])
		return {
			ok: false,
			message: `Template ${kind === 'update' ? 'editing' : 'deletion'} is not available on this server yet. Your administrator needs to update the API.`
		};
	const field = kind === 'update' ? 'updateTemplate' : 'deleteTemplate';
	return runMutation(
		() =>
			request<Record<string, CallResult>>(
				kind === 'update' ? UPDATE_TEMPLATE : DELETE_TEMPLATE,
				input
			),
		(data) => data[field],
		kind === 'update'
			? "Couldn't update the template. Your changes are still here."
			: "Couldn't delete the template. Refresh before retrying."
	);
}

export function updateEmailTemplate(
	template: SavedEmailTemplate,
	name: string,
	content: string,
	mappings: TemplateMappings
) {
	return saveTemplateChanges(template, name, content, mappings, session.user?.id ?? '', {
		list: loadSavedTemplates,
		update: (input) => mutate('update', input)
	});
}

export function deleteEmailTemplate(template: SavedEmailTemplate) {
	return removeTemplate(template, session.user?.id ?? '', {
		list: loadSavedTemplates,
		remove: (input) => mutate('delete', input)
	});
}
