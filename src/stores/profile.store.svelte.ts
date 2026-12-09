import { auth } from '#stores/auth.store.svelte.js';
import { session } from '#stores/session.store.svelte.js';
import { saveProfileChanges } from './saveProfile';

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
	const subject = session.user?.keycloakSub;
	if (!subject) return { ok: false, message: 'Sign in before updating your photo.' };
	const outcome = await saveProfileChanges(subject, { profilePictureUrl: url });
	if (outcome.ok && outcome.profile && session.user?.keycloakSub === subject)
		session.user = outcome.profile;
	return outcome;
}
