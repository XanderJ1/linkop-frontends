import { writeFile } from 'node:fs/promises';
import { printSchema } from 'graphql';
import { backendSchema } from './backend-schema.mjs';

const { schema, url } = await backendSchema();
await writeFile('schema.graphql', printSchema(schema) + '\n');
console.log(`Updated schema.graphql from ${url}. Run npm run generate next.`);
