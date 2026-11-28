import {
	CreateReminderStore,
	FetchEventRemindersStore,
	UpdateReminderStore,
	CancelReminderStore
} from '$houdini';
import type { createReminderInput } from '$houdini/graphql/inputs';
import { runMutation } from '#lib/helpers/mutation.js';

/** CreateReminder currently saves default times; UpdateReminder persists the requested times. */
export async function scheduleReminder(input: createReminderInput, userId: string) {
	const store = new FetchEventRemindersStore();
	const create = new CreateReminderStore();
	const update = new UpdateReminderStore();
	const remove = new CancelReminderStore();
	let createdId: string | null = null;
	async function load() {
		const result = await store.fetch({
			variables: { eventId: input.eventId, userId },
			policy: 'NetworkOnly'
		});
		if (!result.data?.reminders) throw new Error("Couldn't verify the reminder schedule.");
		return result.data.reminders.nodes ?? [];
	}
	try {
		const previousIds = new Set((await load()).map((reminder) => reminder.id));
		const created = await runMutation(
			() => create.mutate({ input }),
			(data) => data.createReminder,
			"Couldn't schedule the reminder"
		);
		if (!created.ok) return created;
		const added = (await load()).filter((reminder) => !previousIds.has(reminder.id));
		if (added.length !== 1)
			throw new Error("Couldn't identify the new reminder. Refresh before trying again.");
		createdId = added[0].id;
		// Despite its name, updateReminder.eventId identifies the reminder row, not the event.
		const updated = await runMutation(
			() => update.mutate({ input: { ...input, eventId: createdId! } }),
			(data) => data.updateReminder,
			"Couldn't save the reminder times"
		);
		if (!updated.ok) throw new Error(updated.message);
		const saved = (await load()).find((reminder) => reminder.id === createdId);
		const times = (values: readonly string[]) =>
			[...new Set(values.map((value) => new Date(value).getTime()))].sort().join(',');
		if (!saved || times(saved.alertTime) !== times(input.alertTimes))
			throw new Error("The server didn't save the reminder times.");
		return { ok: true, message: 'Reminder scheduled' };
	} catch (error) {
		// Only roll back the row created by this action, never an existing reminder.
		if (createdId) {
			await runMutation(
				() => remove.mutate({ reminderId: createdId! }),
				(data) => data.cancelReminder,
				"Couldn't cancel the incomplete reminder"
			);
		}
		return {
			ok: false,
			message: error instanceof Error ? error.message : "Couldn't schedule the reminder"
		};
	}
}
