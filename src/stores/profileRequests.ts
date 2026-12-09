import type { UpdateProfileInput } from '$houdini/graphql/inputs';

interface SavedProfile {
	keycloakSub: string;
	firstname: string;
	lastname: string;
	phoneNumber: string | null;
	profilePictureUrl: string | null;
}

interface Outcome {
	ok: boolean;
	message: string;
}

/** Read the profile back because a successful mutation does not prove persistence. */
export async function saveVerifiedProfile<T extends SavedProfile>(
	subject: string,
	input: UpdateProfileInput,
	requests: {
		update: () => Promise<Outcome>;
		read: () => Promise<T | null>;
	}
): Promise<Outcome & { profile?: T }> {
	try {
		const result = await requests.update();
		if (!result.ok) return result;
		const profile = await requests.read();
		if (!profile || profile.keycloakSub !== subject)
			return {
				ok: false,
				message: "Couldn't verify your saved profile. Your changes are still here."
			};
		const fields = [
			[input.firstName, profile.firstname],
			[input.lastName, profile.lastname],
			[input.phoneNumber, profile.phoneNumber ?? ''],
			[input.profilePictureUrl, profile.profilePictureUrl ?? '']
		];
		if (fields.some(([requested, saved]) => requested != null && requested !== saved))
			return {
				ok: false,
				message:
					'The server did not save your profile changes. Your changes are still here; please contact the administrator if this continues.'
			};
		return { ok: true, message: 'Profile updated', profile };
	} catch {
		return {
			ok: false,
			message: "Couldn't verify your saved profile. Refresh before trying again."
		};
	}
}
