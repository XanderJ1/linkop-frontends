// Inline input objects keep these operations compatible with both updateTemplateInput
// and UpdateTemplateInput while the separately maintained backend is being deployed.
export const TEMPLATE_CAPABILITIES = `query TemplateMutationCapabilities {
	__schema { mutationType { fields { name } } }
}`;

export const UPDATE_TEMPLATE = `mutation UpdateTemplate(
	$templateId: UUID!, $name: String!, $content: String!,
	$contract: [KeyValuePairOfStringAndStringInput!]!
) {
	updateTemplate(input: {templateId: $templateId, name: $name, content: $content, contract: $contract}) {
		success message code
	}
}`;

// This mutation is intentionally runtime-gated: it is not in the deployed schema yet.
export const DELETE_TEMPLATE = `mutation DeleteTemplate($templateId: UUID!) {
	deleteTemplate(input: {templateId: $templateId}) { success message code }
}`;

export interface TemplateCapabilities {
	update: boolean;
	delete: boolean;
}

export function templateCapabilities(names: readonly string[]): TemplateCapabilities {
	return { update: names.includes('updateTemplate'), delete: names.includes('deleteTemplate') };
}
