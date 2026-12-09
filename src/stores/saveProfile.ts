import { FetchMeStore, UpdateProfileStore } from '$houdini';
import type { UpdateProfileInput } from '$houdini/graphql/inputs';
import type { BackendUser } from './session.store.svelte.js';
import { runMutation } from '#lib/helpers/mutation.js';
import { saveVerifiedProfile } from './profileRequests';

export async function saveProfileChanges(subject: string, input: UpdateProfileInput) {
	const update = new UpdateProfileStore();
	const lookup = new FetchMeStore();
	return saveVerifiedProfile<BackendUser>(subject, input, {
		update: () =>
			runMutation(
				() => update.mutate({ input }),
				(data) => data.updateProfile,
				"Couldn't update your profile"
			),
		read: async () => {
			const result = await lookup.fetch({ variables: { sub: subject }, policy: 'NetworkOnly' });
			if (result.errors?.length || !result.data?.fetchUsers)
				throw new Error('Profile could not be verified');
			return result.data.fetchUsers.nodes?.[0] ?? null;
		}
	});
}
