import type { RemoveGuestsInput, UnInviteGuestsInput } from '$houdini/graphql/inputs';
import type { GuestSummary } from './types.ts';

export function uninviteGuestInput(
	eventId: string,
	guest: GuestSummary
): UnInviteGuestsInput | null {
	// The API expects user IDs, not GuestContext row IDs. Email guests must be
	// identified by their saved email, preserving its spelling for exact matches.
	if (guest.userid) return { eventId, guestListIds: [guest.userid], guestsData: [] };
	const email = guest.guestDetails?.email;
	if (email?.trim())
		return {
			eventId,
			guestListIds: [],
			guestsData: [{ email, phoneNumber: guest.guestDetails?.phoneNumber ?? null }]
		};
	return null;
}

interface Outcome {
	ok: boolean;
	message: string;
	removedGuestIds?: string[];
}

export function removeGuestInput(eventId: string, guest: GuestSummary): RemoveGuestsInput | null {
	return eventId && guest.id ? { eventId, guestId: guest.id } : null;
}

export function uninviteGuestsInput(
	eventId: string,
	guests: readonly GuestSummary[]
): UnInviteGuestsInput | null {
	if (!guests.length) return null;
	const inputs = guests.map((guest) => uninviteGuestInput(eventId, guest));
	if (inputs.some((input) => !input)) return null;
	return {
		eventId,
		guestListIds: [...new Set(inputs.flatMap((input) => input?.guestListIds ?? []))],
		guestsData: [
			...new Map(
				inputs.flatMap((input) => input?.guestsData ?? []).map((guest) => [guest.email, guest])
			).values()
		]
	};
}

export async function removeGuestsFromEvent(
	eventId: string,
	guests: readonly GuestSummary[],
	requests: {
		remove: (input: UnInviteGuestsInput) => Promise<Outcome>;
		removeOne?: (input: RemoveGuestsInput) => Promise<Outcome>;
		remainingGuestIds: () => Promise<readonly string[]>;
	}
): Promise<Outcome> {
	const targets = [...new Map(guests.map((guest) => [guest.id, guest])).values()];
	const single =
		targets.length === 1 && requests.removeOne ? removeGuestInput(eventId, targets[0]) : null;
	const input = uninviteGuestsInput(eventId, targets);
	if (!single && !input)
		return { ok: false, message: 'Select guests with available invitation details.' };
	try {
		const outcome =
			single && requests.removeOne
				? await requests.removeOne(single)
				: await requests.remove(input!);
		if (!outcome.ok) return outcome;
		const remainingIds = new Set(await requests.remainingGuestIds());
		const removedGuestIds = targets
			.filter((guest) => !remainingIds.has(guest.id))
			.map((guest) => guest.id);
		if (removedGuestIds.length !== targets.length) {
			return {
				ok: false,
				message: removedGuestIds.length
					? `Removed ${removedGuestIds.length} of ${targets.length} guests. Some guests are still on the list.`
					: "The server didn't remove the selected guests. Refresh and try again.",
				removedGuestIds
			};
		}
		return {
			ok: true,
			message: targets.length === 1 ? 'Guest removed' : `${targets.length} guests removed`,
			removedGuestIds
		};
	} catch {
		return { ok: false, message: "Couldn't verify the guest list. Refresh before trying again." };
	}
}
