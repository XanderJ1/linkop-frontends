import { toDatetimeLocalValue } from '../../../../lib/helpers/datetime.ts';

export interface ReminderSchedule {
	id: string;
	eventContextId: string;
	title: string;
	description: string;
	alertTime: readonly string[];
	isCompleted: boolean;
}

export interface ReminderInput {
	eventId: string;
	title: string;
	description: string;
	alertTimes: string[];
}

interface Outcome {
	ok: boolean;
	message: string;
}

export interface ReminderOutcome extends Outcome {
	/** Verified configuration, also returned if saving succeeded but enqueueing failed. */
	reminder?: ReminderSchedule;
}

/** Preserve PostgreSQL microseconds when editing; Date alone loses this precision. */
export function reminderTime(value: string): string {
	if (!/(?:Z|[+-]\d{2}:\d{2})$/i.test(value))
		throw new Error('Reminder times must include a time zone.');
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) throw new Error('Choose a valid reminder time.');
	const fraction = value.match(/\.(\d+)(?:Z|[+-]\d{2}:\d{2})$/i)?.[1] ?? '';
	return `${date.toISOString().slice(0, 19)}.${fraction.padEnd(6, '0').slice(0, 6)}Z`;
}

/** Interpret the separate date and time fields in the browser's local time zone. */
export function customReminderTime(
	date: string,
	time: string,
	eventStartDate: string,
	now = Date.now()
): string {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Choose a reminder date.');
	if (!/^\d{2}:\d{2}$/.test(time)) throw new Error('Choose a reminder time.');
	const local = `${date}T${time}`;
	const at = new Date(local);
	// Reject invalid dates and times skipped when the local clock moves forward.
	if (!Number.isFinite(at.getTime()) || toDatetimeLocalValue(at) !== local)
		throw new Error('Choose a valid date and time in your local time zone.');
	if (at.getTime() <= now) throw new Error('Choose a future reminder time.');
	const iso = reminderTime(at.toISOString());
	if (iso >= reminderTime(eventStartDate))
		throw new Error('Choose a reminder time before the event starts.');
	return iso;
}

export function reminderInput(
	values: ReminderInput,
	eventStartDate: string,
	existing: readonly string[] = [],
	now = Date.now()
): ReminderInput {
	const eventStart = reminderTime(eventStartDate);
	const currentTime = reminderTime(new Date(now).toISOString());
	const previous = new Set(existing.map(reminderTime));
	const alertTimes = [...new Set(values.alertTimes.map(reminderTime))].sort();
	if (!alertTimes.length)
		throw new Error('Add at least one send time. Use Cancel reminder to remove the schedule.');
	if (alertTimes.some((time) => time >= eventStart))
		throw new Error('Send times must be before the event starts.');
	if (alertTimes.some((time) => time <= currentTime && !previous.has(time)))
		throw new Error('New send times must be in the future.');
	return {
		...values,
		title: values.title.trim(),
		description: values.description.trim(),
		alertTimes
	};
}

function matches(reminder: ReminderSchedule, input: ReminderInput): boolean {
	return (
		reminder.eventContextId === input.eventId &&
		reminder.title === input.title &&
		reminder.description === input.description &&
		[...new Set(reminder.alertTime.map(reminderTime))].sort().join(',') ===
			input.alertTimes.join(',')
	);
}

export async function saveReminderSchedule(
	values: ReminderInput,
	eventStartDate: string,
	reminderId: string | undefined,
	requests: {
		load: () => Promise<readonly ReminderSchedule[]>;
		create: (input: ReminderInput) => Promise<Outcome>;
		update: (input: ReminderInput) => Promise<Outcome>;
	},
	now = Date.now()
): Promise<ReminderOutcome> {
	let input: ReminderInput;
	try {
		const current = (await requests.load()).filter(
			(item) => item.eventContextId === values.eventId
		);
		if (current.length > 1)
			return {
				ok: false,
				message: 'This event has multiple old reminders. Cancel the extra reminders before editing.'
			};
		if (reminderId && current[0]?.id !== reminderId)
			return {
				ok: false,
				message: 'The reminder changed. Close this form and refresh before editing.'
			};
		if (!reminderId && current.length)
			return {
				ok: false,
				message: 'A reminder already exists for this event. Close this form and edit that schedule.'
			};
		input = reminderInput(values, eventStartDate, current[0]?.alertTime, now);
	} catch (error) {
		return {
			ok: false,
			message:
				error instanceof Error ? error.message : "Couldn't check the current schedule. Try again."
		};
	}
	let outcome: Outcome;
	try {
		// Both mutations use the EVENT id. Creation already saves and queues the requested times.
		outcome = await (reminderId ? requests.update(input) : requests.create(input));
	} catch {
		outcome = { ok: false, message: "Couldn't confirm that the reminder was scheduled." };
	}
	try {
		const current = (await requests.load()).filter(
			(item) => item.eventContextId === values.eventId
		);
		const saved = current.length === 1 ? current[0] : undefined;
		if (saved && (!reminderId || saved.id === reminderId) && matches(saved, input)) {
			return outcome.ok
				? {
						ok: true,
						message: reminderId ? 'Reminder updated' : 'Reminder scheduled',
						reminder: saved
					}
				: {
						ok: false,
						message:
							'The schedule was saved, but sending was not confirmed. Save again to retry scheduling its pending alerts.',
						reminder: saved
					};
		}
		return outcome.ok
			? {
					ok: false,
					message: "The saved schedule doesn't match your changes. Refresh before trying again."
				}
			: outcome;
	} catch {
		return {
			ok: false,
			message:
				"Couldn't verify the saved schedule. Close this form and refresh before trying again."
		};
	}
}

export async function cancelReminderSchedule(
	reminderId: string,
	requests: {
		remove: (input: { reminderId: string }) => Promise<Outcome>;
		load: () => Promise<readonly ReminderSchedule[]>;
	}
): Promise<Outcome> {
	try {
		const result = await requests.remove({ reminderId });
		if (!result.ok) return result;
		return (await requests.load()).some((item) => item.id === reminderId)
			? { ok: false, message: 'The reminder is still saved. Refresh before trying again.' }
			: { ok: true, message: 'Reminder cancelled' };
	} catch {
		return { ok: false, message: "Couldn't verify cancellation. Refresh before trying again." };
	}
}
