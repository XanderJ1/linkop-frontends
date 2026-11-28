import { UpdateProfileStore } from '$houdini';
import { auth } from '#stores/auth.store.svelte.js';
import { resetSession, session, syncSession } from '#stores/session.store.svelte.js';
import { runMutation } from '#lib/helpers/mutation.js';

const updateProfile = new UpdateProfileStore();

/**
 * The signed-in user's photo, in order of preference: one saved on their LinkOp
 * profile (uploads land here), then their sign-in provider's (e.g. Google).
 * `null` lets UserAvatar fall back to colored initials.
 */
export const profile = {
	get photoUrl(): string | null {
		return session.user?.profilePictureUrl || auth.currentUserPicture || null;
	},
	get providerPhotoUrl(): string | null {
		return auth.currentUserPicture;
	}
};

/** Saves a photo URL (e.g. from a Cloudinary upload) to the LinkOp profile. */
export async function savePhoto(url: string) {
	const outcome = await runMutation(
		() => updateProfile.mutate({ input: { profilePictureUrl: url } }),
		(d) => d.updateProfile,
		"Couldn't update your photo"
	);
	if (outcome.ok) {
		resetSession();
		await syncSession();
	}
	return outcome;
}
