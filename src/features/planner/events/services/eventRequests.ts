import type { CreateEventInput, UpdateEventInput } from '$houdini/graphql/inputs';
import type { EventFormValues, EventSummary } from './types.ts';

/** The email field shares the existing guest selection UI with registered users. */
export function invitees(selections: string[]) {
	return {
		guestIds: [...new Set(selections.filter((id) => !id.startsWith('email:')))],
		guestListEmail: [
			...new Set(
				selections
					.filter((id) => id.startsWith('email:'))
					.map((id) => id.slice(6).trim().toLowerCase())
			)
		]
	};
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
		date: new Date(values.date).toISOString(),
		locationName: values.location.trim(),
		imageUrl: values.imageUrl,
		privacy: values.privacy,
		category: values.category,
		eventLocation: pinMoved
			? { id: pin.id, latitude: values.latitude!, longitude: values.longitude! }
			: undefined
	};
}
