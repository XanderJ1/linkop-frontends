// Codes the backend's GraphQLErrorFilter attaches to messages that are safe to show.
const SEMANTIC_CODES = new Set([
	'CONFLICT',
	'NOT_FOUND',
	'FORBIDDEN',
	'UNAUTHORIZED',
	'VALIDATION_ERROR'
]);

// Signs of a raw SQL, .NET or stack-trace message that shouldn't reach users.
const TECHNICAL_PATTERNS = [
	/constraint/i,
	/foreign key/i,
	/violates/i,
	/\bFK_/,
	/relation\s+"/i,
	/\bcolumn\b/i,
	/null value/i,
	/duplicate key/i,
	/syntax error/i,
	/^\d{4,5}\s*:/,
	/detail:/i,
	/stack trace/i,
	/at\s+\w+\.\w+\s*\(/,
	/Exception/,
	/\.cs:\d+/,
	/Npgsql/i,
	/SqlException/i
];

const MAX_FRIENDLY_LENGTH = 160;

interface GraphQLError {
	message?: string;
	extensions?: { code?: string; status?: number };
}

function isUserFriendlyMessage(message: string | null | undefined): boolean {
	if (!message || message.length > MAX_FRIENDLY_LENGTH) return false;
	return !TECHNICAL_PATTERNS.some((pattern) => pattern.test(message));
}

/** Picks a message that's safe to show, falling back to `fallback`. The raw error is always logged. */
export function resolveErrorMessage(
	error: GraphQLError | string | null | undefined,
	fallback: string
): string {
	const rawMessage = typeof error === 'string' ? error : error?.message;
	const code = typeof error === 'object' && error !== null ? error.extensions?.code : undefined;

	if (rawMessage) console.error('[GraphQL error]', { code, message: rawMessage });

	if (code && SEMANTIC_CODES.has(code)) return rawMessage ?? fallback;
	if (isUserFriendlyMessage(rawMessage)) return rawMessage as string;
	return fallback;
}
