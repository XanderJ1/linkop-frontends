// Context keys from LinkOp's EventTemplateVariables and EventContextMapper.
export const TEMPLATE_VARIABLES = [
	{ value: 'Creator.Name', label: 'Host name', placeholder: '{Creator}', sample: 'Alex Morgan' },
	{
		value: 'Creator.ProfileUrl',
		label: 'Host profile image URL',
		placeholder: '{CreatorProfileUrl}',
		sample: 'https://example.com/host.jpg'
	},
	{
		value: 'Event.Name',
		label: 'Event name',
		placeholder: '{EventName}',
		sample: 'Community meetup'
	},
	{
		value: 'Event.ImageUrl',
		label: 'Event image URL',
		placeholder: '{EventImageUrl}',
		sample: 'https://example.com/event.jpg'
	},
	{
		value: 'Event.Location',
		label: 'Event location',
		placeholder: '{EventLocation}',
		sample: 'Riverside Studio'
	},
	{
		value: 'Event.MonthShort',
		label: 'Event month',
		placeholder: '{EventMonthShort}',
		sample: 'Jun'
	},
	{ value: 'Event.Day', label: 'Event day', placeholder: '{EventDay}', sample: '15' },
	{
		value: 'Event.DateLong',
		label: 'Event date',
		placeholder: '{EventDateLong}',
		sample: 'Saturday, 15 June 2030'
	},
	{ value: 'Event.Time', label: 'Start time', placeholder: '{EventTime}', sample: '18:00' },
	{ value: 'Event.EndTime', label: 'End time', placeholder: '{EventEndTime}', sample: '20:00' },
	{
		value: 'Venue.Name',
		label: 'Venue name',
		placeholder: '{VenueName}',
		sample: 'Riverside Studio'
	},
	{
		value: 'Venue.Address',
		label: 'Venue address',
		placeholder: '{VenueAddress}',
		sample: '12 River Street'
	},
	{
		value: 'Venue.MapUrl',
		label: 'Venue map URL',
		placeholder: '{VenueMapUrl}',
		sample: 'https://www.google.com/maps/search/?api=1&query=Riverside%20Studio'
	},
	{
		value: 'Event.AcceptUrl',
		label: 'Accept invitation URL',
		placeholder: '{AcceptUrl}',
		sample: 'https://example.com/events/sample/accept?token=sample'
	},
	{
		value: 'Event.ManageUrl',
		label: 'Manage event URL',
		placeholder: '{ManageEventUrl}',
		sample: 'https://example.com/planner/events/sample/manage'
	},
	{
		value: 'Notification.Title',
		label: 'Notification title',
		placeholder: '{NotificationTitle}',
		sample: 'A quick event update'
	},
	{
		value: 'Notification.Message',
		label: 'Update message',
		placeholder: '{Message}',
		sample: 'We look forward to seeing you. Please arrive ten minutes early.'
	}
] as const;

export const TEMPLATE_NAMES = [
	{ value: 'inviteTemplate', label: 'Guest invitations' },
	{ value: 'sendUpdateTemplate', label: 'Event updates' },
	{ value: 'sendReminderTemplate', label: 'Scheduled event reminders' },
	{ value: 'createEventTemplate', label: 'Event creation confirmation' },
	{ value: 'removeTemplate', label: 'Guest removal' },
	{ value: 'removeGroupTemplate', label: 'Group removal' }
] as const;

export type TemplateMappings = Record<string, string>;

// Match TemplateRenderer's case-sensitive placeholder syntax, including the braces.
const placeholderPattern = /\{[a-zA-Z0-9_.]+\}/g;

export function templatePlaceholders(content: string): string[] {
	return [...new Set(content.match(placeholderPattern) ?? [])];
}

export function defaultTemplateVariable(placeholder: string): string {
	const alias =
		placeholder === '{EventUrl}'
			? 'Event.AcceptUrl'
			: placeholder === '{InviteGuestsUrl}'
				? 'Event.ManageUrl'
				: '';
	return (
		alias ||
		TEMPLATE_VARIABLES.find(
			(variable) => variable.placeholder === placeholder || `{${variable.value}}` === placeholder
		)?.value ||
		''
	);
}

export function templateVariable(placeholder: string, mappings: TemplateMappings): string {
	return mappings[placeholder] ?? defaultTemplateVariable(placeholder);
}

export function savedTemplateMappings(
	content: string,
	contract: readonly { key: string; value: string }[]
): TemplateMappings {
	const saved = new Map(contract.map(({ key, value }) => [key, value]));
	// Saved templates use only their explicit contract, unlike suggestions in the creation form.
	return Object.fromEntries(
		templatePlaceholders(content).map((key) => [key, saved.get(key) ?? ''])
	);
}

export function templateErrors(
	name: string,
	content: string,
	mappings: TemplateMappings,
	savedMappings: TemplateMappings = {}
) {
	return {
		name: name.trim() ? null : 'Enter a template name.',
		content: content.trim() ? null : 'Paste the HTML content for your template.',
		contract: templatePlaceholders(content).some(
			(placeholder) =>
				!TEMPLATE_VARIABLES.some(
					(variable) => variable.value === templateVariable(placeholder, mappings)
				) &&
				!(
					savedMappings[placeholder] &&
					savedMappings[placeholder] === templateVariable(placeholder, mappings)
				)
		)
			? 'Select a value for every placeholder before saving.'
			: null
	};
}

export function addTemplateInput(name: string, content: string, mappings: TemplateMappings) {
	const error = Object.values(templateErrors(name, content, mappings)).find(Boolean);
	if (error) throw new Error(error);
	return {
		name: name.trim(),
		content,
		contract: templatePlaceholders(content).map((key) => ({
			key,
			value: templateVariable(key, mappings)
		}))
	};
}

function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (character) => {
		switch (character) {
			case '&':
				return '&amp;';
			case '<':
				return '&lt;';
			case '>':
				return '&gt;';
			case '"':
				return '&quot;';
			default:
				return '&#39;';
		}
	});
}

export function templatePreviewDocument(content: string, mappings: TemplateMappings): string {
	const rendered = content.replace(placeholderPattern, (placeholder) => {
		const variable = TEMPLATE_VARIABLES.find(
			(entry) => entry.value === templateVariable(placeholder, mappings)
		);
		return escapeHtml(variable?.sample ?? '');
	});
	// This policy is parsed before pasted HTML. The view also uses an empty iframe sandbox.
	return `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data: https: http:; base-uri 'none'; form-action 'none'"><meta name="referrer" content="no-referrer">${rendered}`;
}
