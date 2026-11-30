import type { AcceptGuestEventInput } from '$houdini/graphql/inputs';

export type GuestInvitationLink =
	| { kind: 'account' }
	| { kind: 'invalid'; message: string }
	| { kind: 'guest'; input: AcceptGuestEventInput };

export function isGuestInvitationLink(url: {
	pathname: string;
	searchParams: { has: (name: string) => boolean };
}): boolean {
	return /^\/events\/[^/]+\/accept\/?$/.test(url.pathname) && url.searchParams.has('token');
}

export function readGuestInvitation(eventId: string, query: URLSearchParams): GuestInvitationLink {
	if (!query.has('token')) return { kind: 'account' };
	const tokens = query.getAll('token');
	if (
		!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId) ||
		tokens.length !== 1 ||
		!tokens[0].trim()
	) {
		return {
			kind: 'invalid',
			message: 'This invitation link is incomplete or invalid. Ask the host for a new link.'
		};
	}
	// URLSearchParams already decoded the query. Keep the token opaque and unchanged.
	return { kind: 'guest', input: { eventId, token: tokens[0] } };
}

export interface GuestAcceptanceOutcome {
	ok: boolean;
	message: string;
	calendarUrl: string | null;
}

export function guestAcceptanceOutcome(
	payload: { success: boolean; message: string | null } | null | undefined,
	hasErrors = false
): GuestAcceptanceOutcome {
	if (hasErrors || !payload?.success) {
		// Do not expose token-decryption errors or raw URLs in messages or logs.
		return {
			ok: false,
			message:
				"We couldn't accept this invitation. It may have expired or been cancelled. Try again, or ask the host for a new link.",
			calendarUrl: null
		};
	}
	let calendarUrl: string | null = null;
	try {
		// The current CallResult puts the calendar link in message, not result.
		const url = new URL(payload.message ?? '');
		if (
			url.origin === 'https://calendar.google.com' &&
			url.pathname.startsWith('/calendar/') &&
			!url.username &&
			!url.password
		)
			calendarUrl = url.href;
	} catch {
		// Acceptance can still succeed without a calendar link.
	}
	return {
		ok: true,
		message: "You're on the guest list. Your attendance is confirmed.",
		calendarUrl
	};
}
