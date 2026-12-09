import {
	CreateReminderStore,
	FetchEventRemindersStore,
	UpdateReminderStore,
	DeleteReminderStore
} from '$houdini';
import { runMutation } from '#lib/helpers/mutation.js';
import {
	saveReminderSchedule,
	cancelReminderSchedule,
	type ReminderInput
} from './reminderRequests';

async function load(eventId: string, userId: string) {
	const store = new FetchEventRemindersStore();
	const result = await store.fetch({ variables: { eventId, userId }, policy: 'NetworkOnly' });
	if (result.errors?.length || !result.data?.reminders?.nodes)
		throw new Error("Couldn't load the reminder schedule. Try again.");
	return result.data.reminders.nodes;
}

export async function scheduleReminder(
	input: ReminderInput,
	eventStartDate: string,
	userId: string,
	reminderId?: string
) {
	const create = new CreateReminderStore();
	const update = new UpdateReminderStore();
	return saveReminderSchedule(input, eventStartDate, reminderId, {
		load: () => load(input.eventId, userId),
		create: (input) =>
			runMutation(
				() => create.mutate({ input }),
				(data) => data.createReminder,
				"Couldn't schedule the reminder"
			),
		update: (input) =>
			runMutation(
				() => update.mutate({ input }),
				(data) => data.updateReminder,
				"Couldn't update the reminder"
			)
	});
}

export async function cancelReminder(eventId: string, userId: string, reminderId: string) {
	const remove = new DeleteReminderStore();
	return cancelReminderSchedule(reminderId, {
		remove: (input) =>
			runMutation(
				() => remove.mutate({ input }),
				(data) => data.deleteReminder,
				"Couldn't cancel this reminder"
			),
		load: () => load(eventId, userId)
	});
}
