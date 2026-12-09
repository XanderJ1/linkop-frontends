import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildSchema, findBreakingChanges, parse, validate, validateSchema } from 'graphql';
import { backendSchema } from './backend-schema.mjs';
import {
	TEMPLATE_CAPABILITIES,
	UPDATE_TEMPLATE,
	DELETE_TEMPLATE
} from '../src/features/planner/templates/services/templateMutationContract.ts';

const { schema, url } = await backendSchema();
const saved = buildSchema(await readFile('schema.graphql', 'utf8'));
let count = 0;
const errors = validateSchema(schema).map((error) => error.message);
// A variable-based mutation can validate even when its input fields have changed.
// Compare the saved contract too, so newly required backend fields cannot go unnoticed.
errors.push(
	...findBreakingChanges(saved, schema)
		.filter((change) => !change.type.includes('DIRECTIVE'))
		.map((change) => `Schema drift: ${change.description}`)
);
for (const file of await readdir('src', { recursive: true })) {
	if (!file.endsWith('.gql')) continue;
	const path = join('src', file);
	const document = parse(await readFile(path, 'utf8'));
	for (const [label, target] of [
		['live', schema],
		['saved', saved]
	]) {
		for (const error of validate(target, document))
			errors.push(`${path} (${label}): ${error.message}`);
	}
	count++;
}
for (const [name, source, optionalField] of [
	['TemplateMutationCapabilities', TEMPLATE_CAPABILITIES, null],
	['UpdateTemplate', UPDATE_TEMPLATE, null],
	['DeleteTemplate', DELETE_TEMPLATE, 'deleteTemplate']
]) {
	for (const [label, target] of [
		['live', schema],
		['saved', saved]
	]) {
		if (optionalField && !target.getMutationType()?.getFields()[optionalField]) continue;
		for (const error of validate(target, parse(source)))
			errors.push(`${name} (${label}): ${error.message}`);
	}
	if (!optionalField || schema.getMutationType()?.getFields()[optionalField]) count++;
}
if (!schema.getMutationType()?.getFields().deleteTemplate)
	console.log(
		'Template deletion is not published by the live API; the frontend keeps it disabled until available.'
	);
if (errors.length) {
	console.error(errors.join('\n'));
	process.exitCode = 1;
} else {
	console.log(`Validated ${count} GraphQL operations against the saved schema and ${url}.`);
}
