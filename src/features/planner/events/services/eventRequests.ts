import type { CreateEventInput, InviteGuestInput, UpdateEventInput } from '$houdini/graphql/inputs';
import type { EventFormValues, EventSummary } from './types.ts';
import { toDatetimeLocalValue } from '../../../../lib/helpers/datetime.ts';

export function normalizeGuestEmail(value: string): string | null {
	const email = value.trim().toLowerCase();
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** Keep system IDs and external emails together without creating duplicate invitations. */
export function invitees(selections: readonly string[]) {
	const guestIds = new Set<string>();
	const guestListEmail = new Set<string>();
	for (const selection of selections) {
		const value = selection.trim();
		if (!value) continue;
		if (value.startsWith('email:')) {
			const email = normalizeGuestEmail(value.slice(6));
			if (!email) throw new Error('Enter a valid email address for each guest.');
			guestListEmail.add(email);
		} else {
			guestIds.add(value);
		}
	}
	return {
		guestIds: [...guestIds],
		guestListEmail: [...guestListEmail]
	};
}

export function inviteGuestInput(eventId: string, selections: readonly string[]): InviteGuestInput {
	const guests = invitees(selections);
	return { eventId, guestListIds: guests.guestIds, guestListEmail: guests.guestListEmail };
}

export function createEventInput(values: EventFormValues): CreateEventInput {
	const guests = invitees(values.guestIds);
	return {
		name: values.name.trim(),
		description: values.description.trim(),
		startDate: new Date(values.date).toISOString(),
		endDate: new Date(values.endDate).toISOString(),
		location: values.location.trim(),
		imageUrl: values.imageUrl,
		privacy: values.privacy,
		category: values.category,
		guestIds: guests.guestIds,
		guestListEmail: guests.guestListEmail,
		eventLocation:
			values.latitude !== null && values.longitude !== null
				? { latitude: values.latitude, longitude: values.longitude }
				: undefined
	};
}

export function updateEventInput(event: EventSummary, values: EventFormValues): UpdateEventInput {
	const pin = event.eventLocation;
	const pinMoved =
		pin &&
		values.latitude !== null &&
		values.longitude !== null &&
		(values.latitude !== pin.latitude || values.longitude !== pin.longitude);
	return {
		eventId: event.id,
		name: values.name.trim(),
		description: values.description.trim(),
		// The picker displays minutes; preserve saved seconds, microseconds and DST offset
		// when the displayed value hasn't changed, so saving doesn't notify guests needlessly.
		startDate:
			values.date === toDatetimeLocalValue(event.eventStartDate)
				? event.eventStartDate
				: new Date(values.date).toISOString(),
		endDate:
			values.endDate === toDatetimeLocalValue(event.eventEndDate)
				? event.eventEndDate
				: new Date(values.endDate).toISOString(),
		locationName: values.location.trim(),
		imageUrl: values.imageUrl,
		privacy: values.privacy,
		category: values.category,
		eventLocation: pinMoved
			? { id: pin.id, latitude: values.latitude!, longitude: values.longitude! }
			: undefined
	};
}
