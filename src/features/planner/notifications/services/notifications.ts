export interface UserNotification {
	id: string;
	recipientId: string;
	notificationId: string;
	createdAt: string;
	updatedAt: string;
	notification: {
		id: string;
		title: string;
		message: string;
		creatorId: string;
		creator?: {
			id: string;
			firstname: string;
			lastname: string;
			profilePictureUrl?: string | null;
		} | null;
	};
}

export function notificationSender(item: UserNotification): string {
	const creator = item.notification.creator;
	return [creator?.firstname, creator?.lastname].filter(Boolean).join(' ').trim() || 'Event host';
}

export function notificationItems(
	rows: readonly UserNotification[],
	recipientId: string | undefined,
	search = ''
): UserNotification[] {
	if (!recipientId) return [];
	const query = search.trim().toLocaleLowerCase();
	return rows
		.filter((row) => row.recipientId === recipientId)
		.filter(
			(row) =>
				!query ||
				`${row.notification.title} ${row.notification.message} ${notificationSender(row)}`
					.toLocaleLowerCase()
					.includes(query)
		)
		.sort((a, b) => {
			const date = (value: string) => Date.parse(value) || 0;
			return date(b.createdAt) - date(a.createdAt) || b.id.localeCompare(a.id);
		});
}

export function notificationDate(value: string): string | null {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return null;
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: 'medium',
		timeStyle: 'short'
	}).format(date);
}
