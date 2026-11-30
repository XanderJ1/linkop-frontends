import type { SendUpdateInput } from '$houdini/graphql/inputs';

export const MAX_UPDATE_LENGTH = 2000;

export function sendUpdateInput(eventId: string, message: string): SendUpdateInput {
	const trimmed = message.trim();
	if (!trimmed) throw new Error('Write an update before sending.');
	if (trimmed.length > MAX_UPDATE_LENGTH)
		throw new Error(`Keep your update to ${MAX_UPDATE_LENGTH} characters or fewer.`);
	return { eventId, templateName: 'sendUpdateTemplate', message: trimmed };
}
