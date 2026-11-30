import type { EventSummary } from './types';

// Used when an older event has no valid end time
const DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000;

export function googleCalendarUrl(
	event: Pick<
		EventSummary,
		'eventName' | 'eventDescription' | 'locationName' | 'eventStartDate' | 'eventEndDate'
	> &
		Partial<Pick<EventSummary, 'calendarUrl'>>
): string | null {
	const start = new Date(event.eventStartDate);
	if (!Number.isFinite(start.getTime())) return null;
	const savedEnd = new Date(event.eventEndDate);
	const end =
		Number.isFinite(savedEnd.getTime()) && savedEnd > start
			? savedEnd
			: new Date(start.getTime() + DEFAULT_DURATION_MS);

	const format = (date: Date) =>
		date
			.toISOString()
			.replace(/[-:]/g, '')
			.replace(/\.\d{3}Z$/, 'Z');
	const url = new URL('https://calendar.google.com/calendar/r/eventedit');
	url.search = new URLSearchParams({
		action: 'TEMPLATE',
		text: event.eventName,
		details: event.eventDescription,
		location: event.locationName,
		dates: `${format(start)}/${format(end)}`
	}).toString();
	// The backend currently leaves calendarUrl unchanged after edits. Reuse it only
	// when it still describes the event's current dates and details.
	try {
		const saved = new URL(event.calendarUrl ?? '');
		if (
			saved.origin === url.origin &&
			saved.pathname === url.pathname &&
			[...url.searchParams].every(([key, value]) => saved.searchParams.get(key) === value)
		)
			return saved.href;
	} catch {
		// Older events may have an empty or invalid saved calendar link.
	}
	return url.href;
}
