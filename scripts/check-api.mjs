import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildSchema, findBreakingChanges, parse, validate, validateSchema } from 'graphql';
import { backendSchema } from './backend-schema.mjs';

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
if (errors.length) {
	console.error(errors.join('\n'));
	process.exitCode = 1;
} else {
	console.log(`Validated ${count} GraphQL operations against the saved schema and ${url}.`);
}
