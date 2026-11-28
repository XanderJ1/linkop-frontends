type DateInput = Date | string | number;

function format(date: DateInput, options: Intl.DateTimeFormatOptions, compactAmPm = false): string {
	const d = new Date(date);
	if (isNaN(d.getTime())) throw new Error('Invalid date');

	const result = new Intl.DateTimeFormat('en-US', options).format(d);
	return compactAmPm ? result.replace(' AM', 'am').replace(' PM', 'pm') : result;
}

/** Thu, July 6, 2024, 3:00pm */
export function formatDateTime(date: DateInput): string {
	return format(
		date,
		{
			weekday: 'short',
			month: 'long',
			day: 'numeric',
			year: 'numeric',
			hour: 'numeric',
			minute: '2-digit',
			hour12: true
		},
		true
	);
}

/** Thu, July 6, 2024 */
export function formatDate(date: DateInput): string {
	return format(date, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
}

/** 3:00pm */
export function formatTime(date: DateInput): string {
	return format(date, { hour: 'numeric', minute: '2-digit', hour12: true }, true);
}

/** The `YYYY-MM-DDTHH:mm` value `<input type="datetime-local">` expects. */
export function toDatetimeLocalValue(date: DateInput | null | undefined): string {
	if (!date) return '';
	const d = new Date(date);
	if (isNaN(d.getTime())) return '';

	const pad = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
