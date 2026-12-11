import type { CreateEventInput, InviteGuestInput, UpdateEventInput } from '$houdini/graphql/inputs';
import type { EventFormValues, EventSummary, GuestContact } from './types.ts';
import { toDatetimeLocalValue } from '../../../../lib/helpers/datetime.ts';

export function normalizeGuestEmail(value: string): string | null {
	const email = value.trim().toLowerCase();
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** Keep the country code and digits for SMS; never infer a country from the browser. */
export function normalizeGuestPhone(value: string): string | null {
	const phone = value.trim();
	if (!phone) return null;
	const normalized = phone.replace(/[\s().-]/g, '');
	if (!/^\+[1-9]\d{6,14}$/.test(normalized))
		throw new Error('Include the country code, like +233 20 123 4567.');
	return normalized;
}

/** Keep system IDs and external contacts together without creating duplicate invitations. */
export function invitees(selections: readonly string[], contacts: readonly GuestContact[] = []) {
	const guestIds = new Set<string>();
	const guestsData = new Map<string, GuestContact>();
	for (const selection of selections) {
		const value = selection.trim();
		if (!value) continue;
		if (value.startsWith('email:')) {
			const email = normalizeGuestEmail(value.slice(6));
			if (!email) throw new Error('Enter a valid email address for each guest.');
			const contact = contacts.find((guest) => normalizeGuestEmail(guest.email) === email);
			guestsData.set(email, {
				email,
				phoneNumber: normalizeGuestPhone(contact?.phoneNumber ?? '')
			});
		} else {
			guestIds.add(value);
		}
	}
	return {
		guestIds: [...guestIds],
		guestsData: [...guestsData.values()]
	};
}

export function inviteGuestInput(
	eventId: string,
	selections: readonly string[],
	contacts: readonly GuestContact[] = []
): InviteGuestInput {
	const guests = invitees(selections, contacts);
	return { eventId, guestListIds: guests.guestIds, guestsData: guests.guestsData };
}

export function createEventInput(values: EventFormValues): CreateEventInput {
	const guests = invitees(values.guestIds, values.guestContacts);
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
		guestsData: guests.guestsData,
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
