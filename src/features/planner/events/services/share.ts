import { toast } from 'svelte-sonner';

/** The public page anyone can open to register, no sign-in needed */
export function eventPageUrl(id: string) {
	return `${location.origin}/events/${id}/register`;
}

export async function copyEventLink(id: string) {
	try {
		await navigator.clipboard.writeText(eventPageUrl(id));
		toast.success('Event link copied');
	} catch {
		toast.error("Couldn't copy the link. Copy it from the address bar instead.");
	}
}
