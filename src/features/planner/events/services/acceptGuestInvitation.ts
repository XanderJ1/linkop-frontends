import { AcceptGuestEventStore } from '$houdini';
import type { AcceptGuestEventInput } from '$houdini/graphql/inputs';
import { guestAcceptanceOutcome, type GuestAcceptanceOutcome } from './guestInvitation';

export async function acceptGuestInvitation(
	input: AcceptGuestEventInput
): Promise<GuestAcceptanceOutcome> {
	try {
		const store = new AcceptGuestEventStore();
		const response = await store.mutate({ input }, { metadata: { public: true } });
		return guestAcceptanceOutcome(response.data?.acceptGuestEvent, !!response.errors?.length);
	} catch {
		return {
			ok: false,
			message: "We couldn't reach LinkOp. Check your connection and try again.",
			calendarUrl: null
		};
	}
}
