import { SendUpdateStore } from '$houdini';
import { runMutation } from '#lib/helpers/mutation.js';
import { sendUpdateInput } from './updateRequests';

export async function sendEventUpdate(eventId: string, message: string) {
	const store = new SendUpdateStore();
	return runMutation(
		() => store.mutate({ input: sendUpdateInput(eventId, message) }),
		(data) => data.sendUpdate,
		"Couldn't send your update. Your message is still here so you can try again."
	);
}
