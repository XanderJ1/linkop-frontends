import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { buildSchema, coerceInputValue, isInputType, parse, validate, visit } from 'graphql';
import {
	createEventInput,
	inviteGuestInput,
	invitees,
	normalizeGuestEmail,
	normalizeGuestPhone,
	updateEventInput
} from '../src/features/planner/events/services/eventRequests.ts';
import { runMutation } from '../src/lib/helpers/mutation.ts';
import { toDatetimeLocalValue } from '../src/lib/helpers/datetime.ts';
import { missingQueryField } from '../src/lib/helpers/graphql.ts';
import {
	reminderInput,
	reminderTime,
	customReminderTime,
	saveReminderSchedule,
	cancelReminderSchedule,
	type ReminderSchedule
} from '../src/features/planner/reminders/services/reminderRequests.ts';
import { createTemplate } from '../src/features/planner/templates/services/createTemplate.ts';
import {
	saveTemplateChanges,
	removeTemplate,
	templateUpdateInput,
	type SavedEmailTemplate
} from '../src/features/planner/templates/services/templateManagement.ts';
import { saveVerifiedProfile } from '../src/stores/profileRequests.ts';
import {
	addTemplateInput,
	defaultTemplateVariable,
	TEMPLATE_NAMES,
	savedTemplateMappings,
	templatePlaceholders,
	templatePreviewDocument,
	type TemplateMappings
} from '../src/features/planner/templates/services/templateRequests.ts';
import type {
	EventFormValues,
	EventSummary
} from '../src/features/planner/events/services/types.ts';
import { validateEvent } from '../src/features/planner/events/services/eventSchema.ts';
import { googleCalendarUrl } from '../src/features/planner/events/services/calendar.ts';
import {
	MAX_UPDATE_LENGTH,
	sendUpdateInput,
	updateRecipientCount
} from '../src/features/planner/events/services/updateRequests.ts';
import {
	guestAcceptanceOutcome,
	guestAcceptanceInput,
	MAX_GUEST_NAME_LENGTH,
	isGuestInvitationLink,
	readGuestInvitation
} from '../src/features/planner/events/services/guestInvitation.ts';
import {
	removeGuestInput,
	removeGuestsFromEvent,
	uninviteGuestInput,
	uninviteGuestsInput
} from '../src/features/planner/events/services/guestRequests.ts';
import {
	guestEmail,
	guestPhone,
	guestName,
	guestPeople,
	goingCount
} from '../src/features/planner/events/services/types.ts';
import {
	notificationDate,
	notificationItems,
	notificationSender,
	type UserNotification
} from '../src/features/planner/notifications/services/notifications.ts';

const reminderNow = Date.parse('2030-01-10T10:00:00Z');
const reminderStart = '2030-01-10T14:00:00Z';
const reminderValues = {
	eventId: 'event-id',
	title: ' Meet soon ',
	description: ' Bring water ',
	alertTimes: ['2030-01-10T12:00:00Z', '2030-01-10T13:00:00+01:00']
};
const savedReminder: ReminderSchedule = {
	id: 'reminder-id',
	eventContextId: 'event-id',
	title: 'Meet soon',
	description: 'Bring water',
	alertTime: ['2030-01-10T12:00:00.000000Z'],
	isCompleted: false
};

test('reminder inputs use UTC, remove duplicate instants, and preserve backend microseconds', () => {
	assert.equal(reminderTime('2030-01-10T13:00:00.1234567+01:00'), '2030-01-10T12:00:00.123456Z');
	assert.deepEqual(reminderInput(reminderValues, reminderStart, [], reminderNow), {
		eventId: 'event-id',
		title: 'Meet soon',
		description: 'Bring water',
		alertTimes: ['2030-01-10T12:00:00.000000Z']
	});
	assert.throws(() => reminderTime('2030-01-10T12:00:00'), /time zone/);
	assert.throws(() => reminderTime('not-a-dateZ'), /valid/);
	for (const alertTimes of [
		[],
		[reminderStart],
		['2030-01-10T15:00:00Z'],
		['2030-01-10T09:00:00Z']
	])
		assert.throws(() =>
			reminderInput({ ...reminderValues, alertTimes }, reminderStart, [], reminderNow)
		);
	const existing = ['2030-01-10T09:00:00.123456Z'];
	assert.deepEqual(
		reminderInput({ ...reminderValues, alertTimes: existing }, reminderStart, existing, reminderNow)
			.alertTimes,
		existing
	);
	assert.throws(
		() =>
			reminderInput(
				{ ...reminderValues, alertTimes: ['2030-01-10T09:00:00.123457Z'] },
				reminderStart,
				existing,
				reminderNow
			),
		/future/
	);
});

test('exact reminder times require complete, valid, future local dates before the event', () => {
	const eventStart = new Date('2030-01-10T14:00');
	const now = new Date('2030-01-10T10:00').getTime();
	const start = eventStart.toISOString();
	assert.equal(
		customReminderTime('2030-01-10', '12:37', start, now),
		reminderTime(new Date('2030-01-10T12:37').toISOString())
	);
	for (const [date, time, message] of [
		['', '12:37', /date/],
		['2030-01-10', '', /time/],
		['2030-02-30', '12:37', /valid/],
		['2030-01-10', '25:00', /valid/],
		['2030-01-10', '10:00', /future/],
		['2030-01-10', '09:59', /future/],
		['2030-01-10', '14:00', /before/],
		['2030-01-11', '12:37', /before/]
	] as const)
		assert.throws(() => customReminderTime(date, time, start, now), message);
});

test('exact reminder minutes convert from the local zone to UTC and reject skipped DST times', () => {
	for (const [zone, expected] of [
		['UTC', '2030-01-10T12:37:00.000000Z'],
		['Asia/Kolkata', '2030-01-10T07:07:00.000000Z'],
		['America/New_York', '2030-01-10T17:37:00.000000Z']
	]) {
		const output = execFileSync(
			process.execPath,
			[
				'--input-type=module',
				'-e',
				`import assert from 'node:assert/strict';
				import { customReminderTime } from './src/features/planner/reminders/services/reminderRequests.ts';
				console.log(customReminderTime('2030-01-10', '12:37', '2030-01-11T00:00:00Z', Date.parse('2030-01-10T00:00:00Z')));
				if (process.env.TZ === 'America/New_York') {
					assert.throws(() => customReminderTime('2030-03-10', '02:30', '2030-03-11T00:00:00Z', Date.parse('2030-03-09T00:00:00Z')), /valid/);
				}`
			],
			{ env: { ...process.env, TZ: zone }, encoding: 'utf8' }
		);
		assert.equal(output.trim(), expected, zone);
	}
});

test('reminder create, update, and delete inputs match the current saved schema', () => {
	const schema = buildSchema(readFileSync('schema.graphql', 'utf8'));
	const input = reminderInput(reminderValues, reminderStart, [], reminderNow);
	for (const [typeName, value] of [
		['createReminderInput', input],
		['updateReminderInput', input],
		['deleteReminderInput', { reminderId: savedReminder.id }]
	] as const) {
		const type = schema.getType(typeName);
		assert.ok(isInputType(type));
		assert.deepEqual(coerceInputValue(value, type), value);
	}
});

test('reminder creation calls create once and verifies the schedule without a follow-up update', async () => {
	let reads = 0;
	let creates = 0;
	const result = await saveReminderSchedule(
		reminderValues,
		reminderStart,
		undefined,
		{
			load: async () => (++reads === 1 ? [] : [savedReminder]),
			create: async (input) => {
				creates++;
				assert.equal(input.eventId, 'event-id');
				assert.deepEqual(input.alertTimes, savedReminder.alertTime);
				return { ok: true, message: 'Created' };
			},
			update: async () => {
				assert.fail('Creation already persists the selected times');
			}
		},
		reminderNow
	);
	assert.equal(result.ok, true);
	assert.equal(creates, 1);
	assert.equal(result.reminder?.id, 'reminder-id');
});

test('reminder editing sends the event ID and refuses duplicate or stale configurations', async () => {
	const result = await saveReminderSchedule(
		reminderValues,
		reminderStart,
		savedReminder.id,
		{
			load: async () => [savedReminder],
			create: async () => {
				assert.fail('Editing must not create another schedule');
			},
			update: async (input) => {
				assert.equal(input.eventId, 'event-id');
				assert.notEqual(input.eventId, savedReminder.id);
				return { ok: true, message: 'Updated' };
			}
		},
		reminderNow
	);
	assert.equal(result.ok, true);
	for (const [rows, id] of [
		[[savedReminder], undefined],
		[[savedReminder], 'stale-id'],
		[[savedReminder, { ...savedReminder, id: 'second-reminder' }], savedReminder.id],
		[[], savedReminder.id]
	] as const) {
		const rejected = await saveReminderSchedule(
			reminderValues,
			reminderStart,
			id,
			{
				load: async () => rows,
				create: async () => {
					assert.fail('Do not create for a changed or duplicate schedule');
				},
				update: async () => {
					assert.fail('Do not overwrite a changed or duplicate schedule');
				}
			},
			reminderNow
		);
		assert.equal(rejected.ok, false);
	}
});

test('partially saved reminder failures return the saved row for an update retry', async () => {
	let reads = 0;
	const partial = await saveReminderSchedule(
		reminderValues,
		reminderStart,
		undefined,
		{
			load: async () => (++reads === 1 ? [] : [savedReminder]),
			create: async () => ({ ok: false, message: 'Queue unavailable' }),
			update: async () => {
				assert.fail('Do not automatically requeue after a failed creation');
			}
		},
		reminderNow
	);
	assert.equal(partial.ok, false);
	assert.equal(partial.reminder?.id, savedReminder.id);
	assert.match(partial.message, /Save again/);
	const retry = await saveReminderSchedule(
		reminderValues,
		reminderStart,
		partial.reminder!.id,
		{
			load: async () => [savedReminder],
			create: async () => {
				assert.fail('Retry the saved configuration rather than creating a duplicate');
			},
			update: async () => ({ ok: true, message: 'Requeued' })
		},
		reminderNow
	);
	assert.equal(retry.ok, true);
});

test('unverified reminder saves and unavailable reads never report success', async () => {
	for (const saved of [
		null,
		{ ...savedReminder, title: 'Different title' },
		{ ...savedReminder, alertTime: ['2030-01-10T13:00:00Z'] }
	]) {
		let reads = 0;
		const result = await saveReminderSchedule(
			reminderValues,
			reminderStart,
			undefined,
			{
				load: async () => (++reads === 1 ? [] : saved ? [saved] : []),
				create: async () => ({ ok: true, message: 'Saved' }),
				update: async () => {
					assert.fail('Do not repair an unverified save automatically');
				}
			},
			reminderNow
		);
		assert.equal(result.ok, false);
	}
	let reads = 0;
	const unavailable = await saveReminderSchedule(
		reminderValues,
		reminderStart,
		undefined,
		{
			load: async () => {
				if (++reads === 1) return [];
				throw new Error('Offline');
			},
			create: async () => ({ ok: true, message: 'Saved' }),
			update: async () => {
				assert.fail('Do not overwrite on a read failure');
			}
		},
		reminderNow
	);
	assert.equal(unavailable.ok, false);
	assert.match(unavailable.message, /verify/);
});

test('reminder cancellation deletes by reminder ID and verifies that the row is gone', async () => {
	const result = await cancelReminderSchedule(savedReminder.id, {
		remove: async (input) => {
			assert.deepEqual(input, { reminderId: 'reminder-id' });
			return { ok: true, message: 'Deleted' };
		},
		load: async () => []
	});
	assert.equal(result.ok, true);
	const remains = await cancelReminderSchedule(savedReminder.id, {
		remove: async () => ({ ok: true, message: 'Deleted' }),
		load: async () => [savedReminder]
	});
	assert.equal(remains.ok, false);
	const denied = await cancelReminderSchedule(savedReminder.id, {
		remove: async () => ({ ok: false, message: 'Not permitted' }),
		load: async () => {
			assert.fail('Do not verify a rejected deletion');
		}
	});
	assert.equal(denied.ok, false);
});

test('missing query detection recognizes deployed-schema errors without confusing network failures', async () => {
	const errors = [
		{
			message: 'The field `fetchUserNotifications` does not exist on the type `Query`.',
			extensions: { type: 'Query', field: 'fetchUserNotifications' }
		}
	];
	assert.equal(missingQueryField(errors, 'fetchUserNotifications'), true);
	assert.equal(missingQueryField({ errors }, 'fetchUserNotifications'), true);
	assert.equal(missingQueryField(new Error(errors[0].message), 'fetchUserNotifications'), true);
	assert.equal(missingQueryField(errors, 'fetchTemplates'), false);
	assert.equal(missingQueryField(new Error('Network error'), 'fetchUserNotifications'), false);
	const result = await createTemplate(
		'newTemplate',
		'<p>Hello</p>',
		{},
		{
			list: async () => {
				throw [{ message: 'The field `fetchTemplates` does not exist on the type `Query`.' }];
			},
			create: async () => {
				assert.fail('Do not skip duplicate checks when the API lacks the list query');
			}
		}
	);
	assert.equal(result.ok, false);
	assert.match(result.message, /API update/);
});

test('template creation rejects exact duplicate names and never writes after a failed name check', async () => {
	const create = async () => {
		assert.fail('Do not create a duplicate or unchecked template');
	};
	const duplicate = await createTemplate(
		' sendUpdateTemplate ',
		'<p>Hi</p>',
		{},
		{
			list: async () => [{ name: 'sendUpdateTemplate' }],
			create
		}
	);
	assert.equal(duplicate.ok, false);
	assert.match(duplicate.message, /already exists/);
	const offline = await createTemplate(
		'newTemplate',
		'<p>Hi</p>',
		{},
		{
			list: async () => {
				throw new Error('Offline');
			},
			create
		}
	);
	assert.equal(offline.ok, false);
	assert.match(offline.message, /check existing template names/);
	const invalid = await createTemplate(
		' ',
		'<p>Hi</p>',
		{},
		{
			list: async () => {
				assert.fail('Validate before querying');
			},
			create
		}
	);
	assert.equal(invalid.ok, false);
});

test('template name checks follow backend casing and pass the original HTML to creation', async () => {
	const content = ' <p>Hello</p>\n';
	const outcome = await createTemplate(
		' CustomTemplate ',
		content,
		{},
		{
			list: async () => [{ name: 'customTemplate' }],
			create: async (input) => {
				assert.deepEqual(input, { name: 'CustomTemplate', content, contract: [] });
				return { ok: false, message: 'Not authorized' };
			}
		}
	);
	assert.deepEqual(outcome, { ok: false, message: 'Not authorized' });
});

test('profile updates require a fresh read that matches the requested fields and account', async () => {
	const profile = {
		keycloakSub: 'my-account',
		firstname: 'Alex',
		lastname: 'Morgan',
		phoneNumber: '123',
		profilePictureUrl: null
	};
	const success = async () => ({ ok: true, message: 'Updated successfully' });
	const notSaved = await saveVerifiedProfile(
		'my-account',
		{ firstName: 'Sam' },
		{
			update: success,
			read: async () => profile
		}
	);
	assert.equal(notSaved.ok, false);
	assert.match(notSaved.message, /server did not save/);
	const wrongAccount = await saveVerifiedProfile(
		'someone-else',
		{ firstName: 'Alex' },
		{
			update: success,
			read: async () => profile
		}
	);
	assert.equal(wrongAccount.ok, false);
	const cleared = await saveVerifiedProfile(
		'my-account',
		{ phoneNumber: '' },
		{
			update: success,
			read: async () => ({ ...profile, phoneNumber: null })
		}
	);
	assert.equal(cleared.ok, true);
	assert.equal(cleared.profile?.phoneNumber, null);
	const saved = await saveVerifiedProfile(
		'my-account',
		{ firstName: 'Sam', phoneNumber: '' },
		{
			update: success,
			read: async () => ({ ...profile, firstname: 'Sam', phoneNumber: '' })
		}
	);
	assert.equal(saved.ok, true);
	assert.equal(saved.profile?.firstname, 'Sam');
	const unchangedPhoto = await saveVerifiedProfile(
		'my-account',
		{ profilePictureUrl: 'https://example.com/new.jpg' },
		{
			update: success,
			read: async () => profile
		}
	);
	assert.equal(unchangedPhoto.ok, false);
});

test('profile update failures stop verification and unavailable readback never reports success', async () => {
	const rejected = await saveVerifiedProfile(
		'me',
		{ firstName: 'Sam' },
		{
			update: async () => ({ ok: false, message: 'Not permitted' }),
			read: async () => {
				assert.fail('Do not verify a rejected update');
			}
		}
	);
	assert.deepEqual(rejected, { ok: false, message: 'Not permitted' });
	for (const read of [
		async () => null,
		async () => {
			throw new Error('Offline');
		}
	]) {
		const result = await saveVerifiedProfile(
			'me',
			{ firstName: 'Sam' },
			{
				update: async () => ({ ok: true, message: 'Saved' }),
				read
			}
		);
		assert.equal(result.ok, false);
	}
});

test('the notification inbox scopes cached rows to the signed-in recipient and sorts newest first', () => {
	const row = (id: string, recipientId: string, createdAt: string): UserNotification => ({
		id,
		recipientId,
		notificationId: `notification-${id}`,
		createdAt,
		updatedAt: createdAt,
		notification: {
			id: `notification-${id}`,
			title: 'Meetup',
			message: 'Bring water.\nSee you soon!',
			creatorId: 'host',
			creator: { id: 'host', firstname: 'Alex', lastname: 'Morgan' }
		}
	});
	const rows = [
		row('older', 'me', '2030-01-01T12:00:00Z'),
		row('another-recipient', 'someone-else', '2030-01-04T12:00:00Z'),
		row('invalid-date', 'me', 'invalid'),
		row('newer', 'me', '2030-01-02T12:00:00Z')
	];
	assert.deepEqual(
		notificationItems(rows, 'me').map(({ id }) => id),
		['newer', 'older', 'invalid-date']
	);
	assert.deepEqual(notificationItems(rows, undefined), []);
	assert.deepEqual(notificationItems(rows, 'signed-out-account'), []);
	assert.equal(rows[0].id, 'older', 'Sorting must not mutate query/cache data');
	assert.equal(notificationItems(rows, 'me', '  ALEX  ').length, 3);
	assert.equal(notificationItems(rows, 'me', 'bring water').length, 3);
	assert.equal(notificationItems(rows, 'me', 'missing text').length, 0);
	assert.equal(notificationSender(rows[0]), 'Alex Morgan');
	assert.equal(
		notificationSender({ ...rows[0], notification: { ...rows[0].notification, creator: null } }),
		'Event host'
	);
	assert.equal(notificationDate('invalid'), null);
	assert.ok(notificationDate(rows[0].createdAt));
});

test('saved email previews do not suggest missing mappings that the backend would render blank', () => {
	const content = '<h1>{EventName}</h1><p>{Message}</p><p>{Host}</p>';
	const mappings = savedTemplateMappings(content, [{ key: '{Host}', value: 'Creator.Name' }]);
	assert.deepEqual(mappings, { '{EventName}': '', '{Message}': '', '{Host}': 'Creator.Name' });
	const preview = templatePreviewDocument(content, mappings);
	assert.ok(preview.includes('<h1></h1><p></p><p>Alex Morgan</p>'));
});

const values: EventFormValues = {
	name: ' Team meetup ',
	description: ' Meet the team and share ideas. ',
	date: '2030-01-10T12:00:00Z',
	endDate: '2030-01-10T13:00:00Z',
	location: ' Online ',
	imageUrl: 'linkop:cover/minimal',
	privacy: 'PRIVATE',
	category: 'MEETING',
	latitude: null,
	longitude: null,
	guestIds: ['guest-id', 'guest-id', 'email:Guest@Example.com', 'email:guest@example.com']
};

const invitationEventId = '550e8400-e29b-41d4-a716-446655440000';

test('new email templates preserve HTML and serialize selected contract mappings for GraphQL', () => {
	const content = '  <h1>{title}</h1>\n<p>{Message}</p><footer>{title}</footer>  ';
	const mappings = { '{title}': 'Event.Name', '{unused}': 'Creator.Name' };
	const input = addTemplateInput(' sendUpdateTemplate ', content, mappings);
	assert.deepEqual(input, {
		name: 'sendUpdateTemplate',
		content,
		contract: [
			{ key: '{title}', value: 'Event.Name' },
			{ key: '{Message}', value: 'Notification.Message' }
		]
	});
	const schema = buildSchema(readFileSync('schema.graphql', 'utf8'));
	const type = schema.getType('AddTemplateInput');
	assert.ok(isInputType(type));
	assert.deepEqual(coerceInputValue(input, type), input);
});

test('template contracts respect backend placeholder syntax, casing, and explicit selections', () => {
	assert.deepEqual(templatePlaceholders('{Event.Name} {title} {Event.Name} {Title} {bad-name}'), [
		'{Event.Name}',
		'{title}',
		'{Title}'
	]);
	assert.equal(defaultTemplateVariable('{Event.Name}'), 'Event.Name');
	assert.equal(defaultTemplateVariable('{EventUrl}'), 'Event.AcceptUrl');
	assert.equal(defaultTemplateVariable('{InviteGuestsUrl}'), 'Event.ManageUrl');
	assert.equal(defaultTemplateVariable('{Title}'), 'Notification.Title');
	assert.equal(defaultTemplateVariable('{eventname}'), '');
	assert.deepEqual(addTemplateInput('custom', '<p>Static content</p>', {}).contract, []);
	assert.deepEqual(
		addTemplateInput('custom', '{EventName}', { '{EventName}': 'Creator.Name' }).contract,
		[{ key: '{EventName}', value: 'Creator.Name' }]
	);
	for (const mappings of [{}, { '{unknown}': '' }, { '{unknown}': 'Share.FacebookUrl' }])
		assert.throws(() => addTemplateInput('custom', '{unknown}', mappings as TemplateMappings));
	assert.throws(() => addTemplateInput('custom', '{EventName}', { '{EventName}': '' }));
	assert.throws(() => addTemplateInput('  ', '<p>Hello</p>', {}));
	assert.throws(() => addTemplateInput('custom', ' \n\t ', {}));
});

test('template suggestions follow the backend shared notice and removal names', () => {
	assert.deepEqual(
		TEMPLATE_NAMES.map(({ value }) => value),
		['inviteTemplate', 'eventNoticeTemplate', 'createEventTemplate', 'removeTemplate']
	);
	assert.deepEqual(
		addTemplateInput('eventNoticeTemplate', '<h1>{Title}</h1><p>{Message}</p>', {}).contract,
		[
			{ key: '{Title}', value: 'Notification.Title' },
			{ key: '{Message}', value: 'Notification.Message' }
		]
	);
});

test('email previews use sample values, HTML-encode replacements, and restrict pasted content', () => {
	const content = '<h1>{title}</h1><a href="{VenueMapUrl}">Directions</a>{unknown}';
	const preview = templatePreviewDocument(content, { '{title}': 'Event.Name' });
	assert.ok(preview.startsWith('<meta http-equiv="Content-Security-Policy"'));
	assert.ok(preview.includes("script-src 'none'"));
	assert.ok(preview.includes("form-action 'none'"));
	assert.ok(preview.includes("base-uri 'none'"));
	assert.ok(preview.includes('<h1>Community meetup</h1>'));
	assert.ok(preview.includes('?api=1&amp;query=Riverside%20Studio'));
	assert.ok(!preview.includes('{unknown}'));
	assert.equal(content, '<h1>{title}</h1><a href="{VenueMapUrl}">Directions</a>{unknown}');
});

test('event updates use the backend template and preserve plain-text message content', () => {
	const message = '  Venue changed.\nBring <water> & a jacket.  ';
	assert.deepEqual(sendUpdateInput(invitationEventId, message), {
		eventId: invitationEventId,
		templateName: 'eventNoticeTemplate',
		message: 'Venue changed.\nBring <water> & a jacket.'
	});
	const schema = buildSchema(readFileSync('schema.graphql', 'utf8'));
	const type = schema.getType('SendUpdateInput');
	assert.ok(isInputType(type));
	assert.deepEqual(
		coerceInputValue(sendUpdateInput(invitationEventId, message), type),
		sendUpdateInput(invitationEventId, message)
	);
});

test('empty and oversized updates are rejected before sending', () => {
	for (const message of ['', '  \n\t ', 'x'.repeat(MAX_UPDATE_LENGTH + 1)])
		assert.throws(() => sendUpdateInput(invitationEventId, message));
	assert.equal(
		sendUpdateInput(invitationEventId, 'x'.repeat(MAX_UPDATE_LENGTH)).message.length,
		MAX_UPDATE_LENGTH
	);
});

test('update recipient counts exclude declined, cancelled, and unknown guest statuses', () => {
	assert.equal(updateRecipientCount([]), 0);
	assert.equal(
		updateRecipientCount([
			{ ...emailGuest, status: 'PENDING' },
			{ ...emailGuest, isSystemUser: true, status: 'ACCEPTED' },
			{ status: 'DECLINED' },
			{ status: 'CANCELLED' },
			{ status: 'UNKNOWN' }
		]),
		2
	);
	assert.equal(updateRecipientCount([{ status: 'DECLINED' }, { status: 'CANCELLED' }]), 0);
});

test('email invitation URLs retain an opaque token and acceptance sends the name without an event ID', () => {
	const token = 'opaque-token_123+/%2B=';
	const url = new URL(`https://linkop.example/events/${invitationEventId}/accept`);
	url.searchParams.set('token', token);
	assert.equal(isGuestInvitationLink(url), true);
	assert.deepEqual(readGuestInvitation(invitationEventId, url.searchParams), {
		kind: 'guest',
		token
	});
	const schema = buildSchema(readFileSync('schema.graphql', 'utf8'));
	const type = schema.getType('AcceptGuestEventInput');
	assert.ok(isInputType(type));
	const input = guestAcceptanceInput('  Zoë 李  ', token);
	assert.deepEqual(input, { name: 'Zoë 李', token });
	assert.deepEqual(coerceInputValue(input, type), input);
	assert.equal('eventId' in input, false);
	for (const name of ['', '   ', 'x'.repeat(MAX_GUEST_NAME_LENGTH + 1)])
		assert.throws(() => guestAcceptanceInput(name, token));
	assert.equal(guestAcceptanceInput('李', token).name, '李');
});

test('account invitations keep their existing flow while malformed token links never become account RSVPs', () => {
	assert.deepEqual(readGuestInvitation(invitationEventId, new URLSearchParams()), {
		kind: 'account'
	});
	for (const [id, query] of [
		[invitationEventId, 'token='],
		[invitationEventId, 'token=%20'],
		[invitationEventId, 'token=one&token=two'],
		['invalid-event', 'token=opaque']
	]) {
		const result = readGuestInvitation(id, new URLSearchParams(query));
		assert.equal(result.kind, 'invalid');
	}
	assert.equal(
		isGuestInvitationLink(new URL(`https://linkop.example/events/${invitationEventId}/accept`)),
		false
	);
	assert.equal(isGuestInvitationLink(new URL('https://linkop.example/planner?token=other')), false);
	assert.equal(
		isGuestInvitationLink(
			new URL(`https://linkop.example/events/${invitationEventId}/accept?token=`)
		),
		true
	);
});

test('guest acceptance handles CallResult success, business errors and GraphQL errors', () => {
	const calendar = 'https://calendar.google.com/calendar/r/eventedit?action=TEMPLATE';
	assert.deepEqual(guestAcceptanceOutcome({ success: true, message: calendar }), {
		ok: true,
		message: "You're on the guest list. Your attendance is confirmed.",
		calendarUrl: calendar
	});
	for (const payload of [
		null,
		undefined,
		{ success: false, message: 'Invalid token: private-value' }
	]) {
		const result = guestAcceptanceOutcome(payload);
		assert.equal(result.ok, false);
		assert.equal(result.calendarUrl, null);
		assert.equal(result.message.includes('private-value'), false);
	}
	assert.equal(guestAcceptanceOutcome({ success: true, message: calendar }, true).ok, false);
	for (const message of [
		null,
		'Accepted',
		'javascript:alert(1)',
		'https://example.com/calendar',
		'https://calendar.google.com.example.com/calendar/r/eventedit',
		'https://user:secret@calendar.google.com/calendar/r/eventedit'
	]) {
		const result = guestAcceptanceOutcome({ success: true, message });
		assert.equal(result.ok, true);
		assert.equal(result.calendarUrl, null);
	}
});

test('create request carries category, UTC dates, and both kinds of guest in one mutation', () => {
	const input = createEventInput(values);
	assert.equal(input.name, 'Team meetup');
	assert.equal(input.category, 'MEETING');
	assert.equal(input.location, 'Online');
	assert.equal(input.startDate, '2030-01-10T12:00:00.000Z');
	assert.equal(input.endDate, '2030-01-10T13:00:00.000Z');
	assert.deepEqual(input.guestIds, ['guest-id']);
	assert.deepEqual(input.guestsData, [{ email: 'guest@example.com', phoneNumber: null }]);
	assert.deepEqual(invitees(values.guestIds), {
		guestIds: ['guest-id'],
		guestsData: [{ email: 'guest@example.com', phoneNumber: null }]
	});
	assert.equal(input.eventLocation, undefined);
	assert.deepEqual(createEventInput({ ...values, latitude: 0, longitude: 0 }).eventLocation, {
		latitude: 0,
		longitude: 0
	});
});

test('creation and later invitations retain system users and external emails in their mutation variables', () => {
	const selections = [
		' system-user-1 ',
		'email: External@Example.com ',
		'system-user-2',
		'email:external@example.com',
		'system-user-1',
		'email:second@example.com',
		''
	];
	const created = createEventInput({ ...values, guestIds: selections });
	const invited = inviteGuestInput('event-id', selections);
	assert.deepEqual(created.guestIds, ['system-user-1', 'system-user-2']);
	assert.deepEqual(invited.guestListIds, created.guestIds);
	assert.deepEqual(created.guestsData, [
		{ email: 'external@example.com', phoneNumber: null },
		{ email: 'second@example.com', phoneNumber: null }
	]);
	assert.deepEqual(invited.guestsData, created.guestsData);
	for (const input of [created, invited]) {
		assert.deepEqual(JSON.parse(JSON.stringify({ input })).input.guestsData, created.guestsData);
		assert.equal('guestListEmail' in input, false);
	}
});

test('email-only invitations send an empty system list; system-only invitations send an empty email list', () => {
	assert.deepEqual(inviteGuestInput('event-id', ['email: external@example.com ']), {
		eventId: 'event-id',
		guestListIds: [],
		guestsData: [{ email: 'external@example.com', phoneNumber: null }]
	});
	assert.deepEqual(inviteGuestInput('event-id', ['user-id']), {
		eventId: 'event-id',
		guestListIds: ['user-id'],
		guestsData: []
	});
	assert.equal(normalizeGuestEmail(' Mixed.Case@Example.com '), 'mixed.case@example.com');
	assert.equal(normalizeGuestEmail('invalid'), null);
	assert.throws(
		() => createEventInput({ ...values, guestIds: ['email:invalid'] }),
		/valid email address/
	);
	assert.throws(
		() => inviteGuestInput('event-id', ['user-id', 'email:invalid']),
		/valid email address/
	);
});

test('external guest phone numbers travel with their email in creation and later invitations', () => {
	const guestIds = [
		'system-user',
		'email:Guest@Example.com',
		'email:guest@example.com',
		'email:other@example.com'
	];
	const guestContacts = [
		{ email: ' GUEST@Example.com ', phoneNumber: ' +233 (20) 123-4567 ' },
		{ email: 'removed@example.com', phoneNumber: 'not sent or validated' },
		{ email: 'other@example.com', phoneNumber: '   ' }
	];
	const expected = [
		{ email: 'guest@example.com', phoneNumber: '+233201234567' },
		{ email: 'other@example.com', phoneNumber: null }
	];
	const created = createEventInput({ ...values, guestIds, guestContacts });
	const invited = inviteGuestInput('event-id', guestIds, guestContacts);
	assert.deepEqual(created.guestsData, expected);
	assert.deepEqual(invited.guestsData, expected);
	assert.deepEqual(created.guestIds, ['system-user']);
	assert.deepEqual(invited.guestListIds, ['system-user']);
	const schema = buildSchema(readFileSync('schema.graphql', 'utf8'));
	for (const [name, input] of [
		['CreateEventInput', created],
		['InviteGuestInput', invited]
	] as const) {
		const type = schema.getType(name);
		assert.ok(isInputType(type));
		assert.deepEqual(coerceInputValue(input, type), JSON.parse(JSON.stringify(input)));
	}
	// Old drafts have only email selections; phone remains optional.
	assert.deepEqual(createEventInput(values).guestsData, [
		{ email: 'guest@example.com', phoneNumber: null }
	]);
});

test('optional SMS numbers require an explicit country code and retain all digits', () => {
	assert.equal(normalizeGuestPhone(''), null);
	assert.equal(normalizeGuestPhone('   '), null);
	assert.equal(normalizeGuestPhone(' +1 (202) 555-0123 '), '+12025550123');
	assert.equal(normalizeGuestPhone('+233 20 123 4567'), '+233201234567');
	for (const phoneNumber of [
		'0201234567',
		'+0123456789',
		'+123',
		'+1234567890123456',
		'+233letters',
		'++233201234567',
		'+23320/1234567'
	]) {
		assert.throws(() => normalizeGuestPhone(phoneNumber), /country code/);
		assert.throws(
			() =>
				inviteGuestInput(
					'event-id',
					['email:guest@example.com'],
					[{ email: 'guest@example.com', phoneNumber }]
				),
			/country code/
		);
	}
});

test('email-only guests render and export without a linked user or user id', () => {
	const emailGuest = {
		id: 'email-guest',
		userid: null,
		user: null,
		guestDetails: { name: null, email: 'guest@example.com', phoneNumber: null },
		isSystemUser: false,
		status: 'PENDING'
	};
	const registeredGuest = {
		id: 'registered-guest',
		userid: 'user-id',
		guestDetails: null,
		isSystemUser: true,
		status: 'ACCEPTED',
		user: { id: 'user-id', firstname: 'Jamie', lastname: 'Lee', email: 'jamie@example.com' }
	};
	assert.equal(guestName(emailGuest), 'guest@example.com');
	assert.equal(guestEmail(emailGuest), 'guest@example.com');
	assert.equal(guestName(emailGuest, false), 'Guest');
	assert.equal(guestName(registeredGuest), 'Jamie Lee');
	assert.equal(guestEmail(registeredGuest), 'jamie@example.com');
	assert.equal(guestName({ ...emailGuest, guestDetails: null }), 'Guest');
	const namedGuest = {
		...emailGuest,
		guestDetails: {
			name: '  Zoë 李  ',
			email: 'guest@example.com',
			phoneNumber: ' +233 20 000 0000 '
		}
	};
	assert.equal(guestName(namedGuest), 'Zoë 李');
	assert.equal(guestName(namedGuest, false), 'Zoë 李');
	assert.equal(guestPhone(namedGuest), '+233 20 000 0000');
	assert.equal(guestPhone(emailGuest), '');
	assert.equal(guestPhone(registeredGuest), '');
	assert.equal(
		guestName({ ...emailGuest, guestDetails: { name: '  ', email: 'guest@example.com' } }),
		'guest@example.com'
	);
	const event = { guests: [emailGuest, registeredGuest] };
	assert.deepEqual(guestPeople(event), [registeredGuest.user]);
	assert.equal(goingCount(event), 1);
});

test('edit request preserves category and updates only a moved pin using the saved location id', () => {
	const event = {
		id: 'event-id',
		eventLocation: { id: 'location-id', latitude: 0, longitude: 0 }
	} as EventSummary;
	assert.equal(updateEventInput(event, values).category, 'MEETING');
	assert.equal(
		updateEventInput(event, { ...values, latitude: 0, longitude: 0 }).eventLocation,
		undefined
	);
	assert.deepEqual(
		updateEventInput(event, { ...values, latitude: 1, longitude: 2 }).eventLocation,
		{ id: 'location-id', latitude: 1, longitude: 2 }
	);
	const input = updateEventInput(event, values);
	assert.equal(input.startDate, '2030-01-10T12:00:00.000Z');
	assert.equal(input.endDate, '2030-01-10T13:00:00.000Z');
	assert.equal('date' in input, false);
});

test('editing preserves exact saved times unless the displayed minute changes', () => {
	const event = {
		id: 'event-id',
		eventStartDate: '2030-01-10T13:00:45.123456+01:00',
		eventEndDate: '2030-01-10T14:00:59.654321+01:00'
	} as EventSummary;
	const edit = {
		...values,
		date: toDatetimeLocalValue(event.eventStartDate),
		endDate: toDatetimeLocalValue(event.eventEndDate)
	};
	const unchanged = updateEventInput(event, edit);
	assert.equal(unchanged.startDate, event.eventStartDate);
	assert.equal(unchanged.endDate, event.eventEndDate);
	// An unrelated edit must not silently move the event or notify guests of time changes.
	assert.equal(
		updateEventInput(event, { ...edit, name: 'New name' }).startDate,
		event.eventStartDate
	);
	const moved = updateEventInput(event, { ...edit, date: '2030-01-10T15:15' });
	assert.equal(moved.startDate, new Date('2030-01-10T15:15').toISOString());
	assert.equal(moved.endDate, event.eventEndDate);
	const endMoved = updateEventInput(event, { ...edit, endDate: '2030-01-10T16:30' });
	assert.equal(endMoved.startDate, event.eventStartDate);
	assert.equal(endMoved.endDate, new Date('2030-01-10T16:30').toISOString());
});

test('editing validates the end time, including when moving the start beyond the saved end', () => {
	const options = { requireFuture: false, requirePin: false };
	assert.deepEqual(validateEvent(values, options), {});
	assert.equal(
		validateEvent({ ...values, endDate: '' }, options).endDate,
		'Pick an end date and time'
	);
	assert.equal(
		validateEvent({ ...values, date: values.endDate }, options).endDate,
		'The event must end after it starts'
	);
	assert.equal(
		validateEvent({ ...values, date: '2030-01-10T14:00:00Z' }, options).endDate,
		'The event must end after it starts'
	);
});

const emailGuest = {
	id: 'guest-row-id',
	userid: null,
	user: null,
	guestDetails: { name: 'External guest', email: 'Guest@Example.com', phoneNumber: null },
	isSystemUser: false,
	status: 'PENDING'
};

test('individual guest removal uses the saved guest row ID and verifies only that row', async () => {
	const guest = { ...emailGuest, userid: 'registered-user-id' };
	assert.deepEqual(removeGuestInput('event-id', guest), { eventId: 'event-id', guestId: guest.id });
	assert.equal(removeGuestInput('event-id', { ...guest, id: '' }), null);
	const outcome = await removeGuestsFromEvent('event-id', [guest], {
		remove: async () => {
			assert.fail('Individual removal must use the dedicated endpoint');
		},
		removeOne: async (input) => {
			assert.deepEqual(input, { eventId: 'event-id', guestId: guest.id });
			return { ok: true, message: 'Guest deleted successfully' };
		},
		remainingGuestIds: async () => ['another-row-for-the-same-user']
	});
	assert.equal(outcome.ok, true);
	assert.deepEqual(outcome.removedGuestIds, [guest.id]);
	const failed = await removeGuestsFromEvent('event-id', [guest], {
		remove: async () => {
			assert.fail('Do not use the bulk endpoint');
		},
		removeOne: async () => ({ ok: false, message: 'Not permitted' }),
		remainingGuestIds: async () => {
			assert.fail('Do not verify a rejected deletion');
		}
	});
	assert.equal(failed.ok, false);
	assert.equal(failed.message, 'Not permitted');
});

test('uninviting maps user IDs and saved emails separately, never using the guest row ID', () => {
	assert.deepEqual(uninviteGuestInput('event-id', { ...emailGuest, userid: 'user-id' }), {
		eventId: 'event-id',
		guestListIds: ['user-id'],
		guestsData: []
	});
	assert.deepEqual(uninviteGuestInput('event-id', emailGuest), {
		eventId: 'event-id',
		guestListIds: [],
		guestsData: [{ email: 'Guest@Example.com', phoneNumber: null }]
	});
	assert.equal(uninviteGuestInput('event-id', { ...emailGuest, guestDetails: null }), null);
	const contact = { email: 'Guest@Example.com', phoneNumber: ' +233 20 123 4567 ' };
	assert.deepEqual(
		uninviteGuestsInput('event-id', [{ ...emailGuest, guestDetails: contact }])?.guestsData,
		[contact]
	);
});

test('guest removal only reports success after a fresh guest list confirms removal', async () => {
	const success = { ok: true, message: 'Saved' };
	assert.equal(
		(
			await removeGuestsFromEvent('event-id', [emailGuest], {
				remove: async () => success,
				remainingGuestIds: async () => [emailGuest.id]
			})
		).ok,
		false
	);
	assert.equal(
		(
			await removeGuestsFromEvent('event-id', [emailGuest], {
				remove: async () => success,
				remainingGuestIds: async () => ['another-guest']
			})
		).ok,
		true
	);
	assert.equal(
		(
			await removeGuestsFromEvent('event-id', [emailGuest], {
				remove: async () => success,
				remainingGuestIds: async () => {
					throw new Error('Offline');
				}
			})
		).ok,
		false
	);
	const failure = { ok: false, message: 'Not permitted' };
	assert.deepEqual(
		await removeGuestsFromEvent('event-id', [emailGuest], {
			remove: async () => failure,
			remainingGuestIds: async () => {
				assert.fail('Do not reload after a rejected mutation');
			}
		}),
		failure
	);
});

test('bulk removal sends registered users and email guests together in one request', async () => {
	const registered = { ...emailGuest, id: 'registered-row', userid: 'user-id', guestDetails: null };
	const guests = [emailGuest, registered, emailGuest];
	assert.deepEqual(uninviteGuestsInput('event-id', guests), {
		eventId: 'event-id',
		guestListIds: ['user-id'],
		guestsData: [{ email: 'Guest@Example.com', phoneNumber: null }]
	});
	let calls = 0;
	const outcome = await removeGuestsFromEvent('event-id', guests, {
		remove: async (input) => {
			calls++;
			assert.deepEqual(input, uninviteGuestsInput('event-id', guests));
			return { ok: true, message: 'Saved' };
		},
		remainingGuestIds: async () => ['unselected-guest']
	});
	assert.equal(calls, 1);
	assert.equal(outcome.ok, true);
	assert.equal(outcome.message, '2 guests removed');
	assert.deepEqual(outcome.removedGuestIds, [emailGuest.id, registered.id]);
});

test('partial bulk removal returns only confirmed removals', async () => {
	const otherGuest = {
		...emailGuest,
		id: 'other-row',
		guestDetails: { ...emailGuest.guestDetails, email: 'other@example.com' }
	};
	const outcome = await removeGuestsFromEvent('event-id', [emailGuest, otherGuest], {
		remove: async () => ({ ok: true, message: 'Saved' }),
		remainingGuestIds: async () => [otherGuest.id, 'unselected-guest']
	});
	assert.equal(outcome.ok, false);
	assert.deepEqual(outcome.removedGuestIds, [emailGuest.id]);
	assert.match(outcome.message, /Removed 1 of 2/);
});

test('empty or incomplete bulk selections never send a partial deletion request', async () => {
	for (const guests of [
		[],
		[emailGuest, { ...emailGuest, id: 'missing-details', guestDetails: null }]
	]) {
		const outcome = await removeGuestsFromEvent('event-id', guests, {
			remove: async () => {
				assert.fail('Do not delete an incomplete selection');
			},
			remainingGuestIds: async () => {
				assert.fail('Do not fetch after an invalid selection');
			}
		});
		assert.equal(outcome.ok, false);
	}
});

test('calendar links use renamed dates and replace stale server links after editing', () => {
	const event = {
		eventName: 'Meetup',
		eventDescription: 'Team meetup',
		locationName: 'Online',
		eventStartDate: values.date,
		eventEndDate: values.endDate
	};
	const generated = googleCalendarUrl(event);
	assert.ok(generated);
	assert.equal(new URL(generated).searchParams.get('dates'), '20300110T120000Z/20300110T130000Z');
	const saved = `${generated}&ctz=UTC`;
	assert.equal(googleCalendarUrl({ ...event, calendarUrl: saved }), saved);
	const edited = googleCalendarUrl({
		...event,
		eventEndDate: '2030-01-10T15:00:00Z',
		calendarUrl: saved
	});
	assert.ok(edited);
	assert.equal(new URL(edited).searchParams.get('dates'), '20300110T120000Z/20300110T150000Z');
	assert.equal(googleCalendarUrl({ ...event, calendarUrl: 'invalid' }), generated);
	assert.equal(googleCalendarUrl({ ...event, eventStartDate: 'invalid' }), null);
});

test('mapped mutation inputs match the schema, including fields passed through variables', () => {
	const schema = buildSchema(readFileSync('schema.graphql', 'utf8'));
	const event = { id: 'event-id' } as EventSummary;
	for (const [name, input] of [
		['CreateEventInput', createEventInput(values)],
		['InviteGuestInput', inviteGuestInput(event.id, values.guestIds)],
		['UpdateEventInput', updateEventInput(event, values)],
		['UnInviteGuestsInput', uninviteGuestInput(event.id, emailGuest)]
	] as const) {
		const type = schema.getType(name);
		assert.ok(isInputType(type));
		const errors: string[] = [];
		coerceInputValue(input, type, (_path, _value, error) => errors.push(error.message));
		assert.deepEqual(errors, [], name);
	}
});

test('mutations reject missing payloads, GraphQL failures, business failures, and transport failures', async () => {
	for (const result of [
		{ data: null },
		{ data: { action: null } },
		{ data: { action: { success: false, message: 'Try again' } } },
		{ data: { action: { success: true, message: 'Saved' } }, errors: [{ message: 'Forbidden' }] }
	]) {
		const outcome = await runMutation(
			async () => result,
			(data) => data.action,
			'Request failed'
		);
		assert.equal(outcome.ok, false);
	}
	assert.equal(
		(
			await runMutation(
				async () => {
					throw new Error('Offline');
				},
				() => null,
				'Request failed'
			)
		).ok,
		false
	);
	assert.equal(
		(
			await runMutation(
				async () => ({ data: { success: true, message: 'Saved' } }),
				(data) => data,
				'Request failed'
			)
		).ok,
		true
	);
});

const ownedTemplate: SavedEmailTemplate = {
	id: 'template-id',
	creatorId: 'owner-id',
	name: 'inviteTemplate',
	template: '<h1>{EventName}</h1>',
	contract: [{ key: '{EventName}', value: 'Event.Name' }]
};

test('template edits preserve HTML, explicit mappings, and additional saved contract entries', () => {
	const template = {
		...ownedTemplate,
		contract: [
			...ownedTemplate.contract,
			{ key: '{title}', value: 'Notification.CustomTitle' },
			{ key: '{Unused}', value: 'Venue.Name' }
		]
	};
	const html = ' <h1>{title}</h1>\r\n<p>{EventName}</p> ';
	const input = templateUpdateInput(template, ' inviteTemplate ', html, {
		'{title}': 'Notification.CustomTitle',
		'{EventName}': 'Event.Name'
	});
	assert.equal(input.templateId, template.id);
	assert.equal(input.name, template.name);
	assert.equal(input.content, html);
	assert.deepEqual(input.contract, [
		{ key: '{Unused}', value: 'Venue.Name' },
		{ key: '{title}', value: 'Notification.CustomTitle' },
		{ key: '{EventName}', value: 'Event.Name' }
	]);
	assert.throws(() =>
		templateUpdateInput(template, template.name, html, {
			'{title}': 'Unknown.NewValue',
			'{EventName}': 'Event.Name'
		})
	);
	assert.throws(() =>
		addTemplateInput(template.name, html, {
			'{title}': 'Notification.CustomTitle',
			'{EventName}': 'Event.Name'
		})
	);
});

test('template updates keep their row ID, allow their existing name, and verify persisted fields', async () => {
	let reads = 0;
	let updates = 0;
	const html = '<h2>{EventName}</h2>';
	const saved = { ...ownedTemplate, template: html };
	const result = await saveTemplateChanges(
		ownedTemplate,
		ownedTemplate.name,
		html,
		{ '{EventName}': 'Event.Name' },
		'owner-id',
		{
			list: async () => (++reads === 1 ? [ownedTemplate] : [saved]),
			update: async (input) => {
				updates++;
				assert.equal(input.templateId, ownedTemplate.id);
				assert.equal(input.content, html);
				return { ok: true, message: 'Saved' };
			}
		}
	);
	assert.equal(result.ok, true);
	assert.deepEqual(result.template, saved);
	assert.equal(updates, 1);
	assert.equal(reads, 2);
});

test('template updates reject duplicate names, stale edits, missing rows and other owners before writing', async () => {
	for (const templates of [
		[ownedTemplate, { ...ownedTemplate, id: 'other-id' }],
		[{ ...ownedTemplate, template: 'Changed by another session' }],
		[],
		[{ ...ownedTemplate, creatorId: 'another-owner' }]
	]) {
		const outcome = await saveTemplateChanges(
			ownedTemplate,
			ownedTemplate.name,
			'New HTML',
			{},
			'owner-id',
			{
				list: async () => templates,
				update: async () => {
					assert.fail('Do not write after a failed preflight');
				}
			}
		);
		assert.equal(outcome.ok, false);
	}
	const denied = await saveTemplateChanges(
		ownedTemplate,
		ownedTemplate.name,
		'New HTML',
		{},
		'other-user',
		{
			list: async () => {
				assert.fail('Do not read or write an edit for another owner');
			},
			update: async () => {
				assert.fail("Do not edit another owner's template");
			}
		}
	);
	assert.equal(denied.ok, false);
});

test('template update failures and unsuccessful persistence do not report success', async () => {
	const result = await saveTemplateChanges(
		ownedTemplate,
		ownedTemplate.name,
		'New HTML',
		{},
		'owner-id',
		{
			list: async () => [ownedTemplate],
			update: async () => ({ ok: true, message: 'Saved' })
		}
	);
	assert.equal(result.ok, false);
	assert.match(result.message, /verify/);
	let reads = 0;
	const rejected = await saveTemplateChanges(
		ownedTemplate,
		ownedTemplate.name,
		'New HTML',
		{},
		'owner-id',
		{
			list: async () => {
				reads++;
				return [ownedTemplate];
			},
			update: async () => ({ ok: false, message: 'Editing is unavailable' })
		}
	);
	assert.equal(rejected.ok, false);
	assert.equal(rejected.message, 'Editing is unavailable');
	assert.equal(reads, 1);
});

test('template deletion uses the saved row ID, checks ownership and verifies absence', async () => {
	let reads = 0;
	const result = await removeTemplate(ownedTemplate, 'owner-id', {
		list: async () => (++reads === 1 ? [ownedTemplate] : []),
		remove: async (input) => {
			assert.deepEqual(input, { templateId: ownedTemplate.id });
			return { ok: true, message: 'Deleted' };
		}
	});
	assert.equal(result.ok, true);
	const remains = await removeTemplate(ownedTemplate, 'owner-id', {
		list: async () => [ownedTemplate],
		remove: async () => ({ ok: true, message: 'Deleted' })
	});
	assert.equal(remains.ok, false);
	const denied = await removeTemplate(ownedTemplate, 'other-user', {
		list: async () => {
			assert.fail("Do not read or delete another owner's template");
		},
		remove: async () => {
			assert.fail("Do not delete another owner's template");
		}
	});
	assert.equal(denied.ok, false);
	const stale = await removeTemplate(ownedTemplate, 'owner-id', {
		list: async () => [{ ...ownedTemplate, name: 'Renamed' }],
		remove: async () => {
			assert.fail('Do not delete a changed template without renewed confirmation');
		}
	});
	assert.equal(stale.ok, false);
});

test('template mutations use registered fields and accept either backend update input type casing', () => {
	const source = readFileSync('schema.graphql', 'utf8');
	for (const schema of [
		buildSchema(source),
		buildSchema(source.replaceAll('UpdateTemplateInput', 'updateTemplateInput'))
	]) {
		for (const name of ['UpdateTemplate', 'DeleteTemplate']) {
			const document = parse(
				readFileSync(`src/features/planner/templates/services/${name}.gql`, 'utf8')
			);
			assert.deepEqual(validate(schema, document), []);
		}
	}
});

test('public event queries keep external guest contact details out of the selection', () => {
	const fields: string[] = [];
	visit(parse(readFileSync('src/features/planner/events/services/FetchEventPublic.gql', 'utf8')), {
		Field(node) {
			fields.push(node.name.value);
		}
	});
	for (const field of ['guestDetails', 'email', 'phoneNumber'])
		assert.equal(fields.includes(field), false);
});

test('every GraphQL operation matches the saved backend contract', () => {
	const schema = buildSchema(readFileSync('schema.graphql', 'utf8'));
	for (const file of readdirSync('src', { recursive: true }) as string[]) {
		if (!file.endsWith('.gql')) continue;
		assert.deepEqual(
			validate(schema, parse(readFileSync(`src/${file}`, 'utf8'))).map((error) => error.message),
			[],
			file
		);
	}
});
