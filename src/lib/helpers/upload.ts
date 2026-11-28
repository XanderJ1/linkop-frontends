const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

export const uploadsEnabled = Boolean(cloudName && uploadPreset);

/** Cloudinary's free plan caps images at 10 MB */
export const MAX_UPLOAD_MB = 10;

/** A failed upload with a message that can be shown to the user as-is */
export class UploadError extends Error {}

// Cloudinary's wording for a preset that isn't set up for browser uploads
const PRESET_PROBLEM =
	/unknown api key|whitelisted for unsigned|upload preset not found|must be unsigned/i;

/** Uploads an image to Cloudinary with an unsigned preset and returns its URL. */
export async function uploadImage(file: File): Promise<string> {
	if (!cloudName || !uploadPreset) throw new UploadError("Image uploads aren't set up yet.");
	if (!file.type.startsWith('image/')) throw new UploadError('That file isn’t an image.');
	if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
		throw new UploadError(`Images can be up to ${MAX_UPLOAD_MB} MB.`);
	}

	const body = new FormData();
	body.append('file', file);
	body.append('upload_preset', uploadPreset);

	let res: Response;
	try {
		res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
			method: 'POST',
			body,
			signal: AbortSignal.timeout(60_000)
		});
	} catch (err) {
		throw new UploadError(
			err instanceof DOMException && err.name === 'TimeoutError'
				? 'The upload took too long. Try a smaller image.'
				: 'Couldn’t reach the image service. Check your connection.'
		);
	}

	const json: { secure_url?: string; error?: { message?: string } } = await res
		.json()
		.catch(() => ({}));

	if (!res.ok || !json.secure_url) {
		const reason = json.error?.message ?? `status ${res.status}`;
		// Logged for whoever sets up Cloudinary; the toast stays friendly
		console.error('[upload] Cloudinary rejected the upload:', reason);
		throw new UploadError(
			PRESET_PROBLEM.test(reason)
				? 'Uploads are misconfigured: the Cloudinary upload preset must be Unsigned.'
				: 'Upload failed. Try another image or paste a link instead.'
		);
	}
	return json.secure_url;
}
