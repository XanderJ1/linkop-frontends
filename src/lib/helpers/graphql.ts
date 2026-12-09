/** Handles both returned GraphQL errors and Houdini's thrown error arrays. */
export function missingQueryField(error: unknown, field: string): boolean {
	if (Array.isArray(error)) return error.some((item) => missingQueryField(item, field));
	if (typeof error === 'string')
		return error.includes(`The field \`${field}\` does not exist on the type \`Query\``);
	if (!error || typeof error !== 'object') return false;
	const value = error as {
		message?: unknown;
		extensions?: { type?: string; field?: string };
		errors?: unknown;
	};
	return (
		(value.extensions?.type === 'Query' && value.extensions.field === field) ||
		missingQueryField(value.message, field) ||
		(Array.isArray(value.errors) && missingQueryField(value.errors, field))
	);
}
