import type { SendUpdateInput } from '$houdini/graphql/inputs';
import type { GuestSummary } from './types.ts';

export const MAX_UPDATE_LENGTH = 2000;

/** Match the backend's SendUpdate audience for both members and email-only guests. */
export function updateRecipientCount(guests: readonly Pick<GuestSummary, 'status'>[]): number {
	return guests.filter((guest) => guest.status === 'PENDING' || guest.status === 'ACCEPTED').length;
}

export function sendUpdateInput(eventId: string, message: string): SendUpdateInput {
	const trimmed = message.trim();
	if (!trimmed) throw new Error('Write an update before sending.');
	if (trimmed.length > MAX_UPDATE_LENGTH)
		throw new Error(`Keep your update to ${MAX_UPDATE_LENGTH} characters or fewer.`);
	return { eventId, templateName: 'eventNoticeTemplate', message: trimmed };
}
