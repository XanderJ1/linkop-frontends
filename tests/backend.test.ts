import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { buildSchema, parse, validate } from 'graphql';
import {
	createEventInput,
	invitees,
	updateEventInput
} from '../src/features/planner/events/services/eventRequests.ts';
import { runMutation } from '../src/lib/helpers/mutation.ts';
import type {
	EventFormValues,
	EventSummary
} from '../src/features/planner/events/services/types.ts';
import {
	guestEmail,
	guestName,
	guestPeople,
	goingCount
} from '../src/features/planner/events/services/types.ts';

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

test('create request carries category, UTC dates, and both kinds of guest in one mutation', () => {
	const input = createEventInput(values);
	assert.equal(input.name, 'Team meetup');
	assert.equal(input.category, 'MEETING');
	assert.equal(input.location, 'Online');
	assert.equal(input.startDate, '2030-01-10T12:00:00.000Z');
	assert.equal(input.endDate, '2030-01-10T13:00:00.000Z');
	assert.deepEqual(input.guestIds, ['guest-id']);
	assert.deepEqual(input.guestListEmail, ['guest@example.com']);
	assert.deepEqual(invitees(values.guestIds), {
		guestIds: ['guest-id'],
		guestListEmail: ['guest@example.com']
	});
	assert.equal(input.eventLocation, undefined);
	assert.deepEqual(createEventInput({ ...values, latitude: 0, longitude: 0 }).eventLocation, {
		latitude: 0,
		longitude: 0
	});
});

test('email-only guests render and export without a linked user or user id', () => {
	const emailGuest = {
		id: 'email-guest',
		userid: null,
		user: null,
		email: 'guest@example.com',
		isSystemUser: false,
		status: 'PENDING'
	};
	const registeredGuest = {
		id: 'registered-guest',
		userid: 'user-id',
		email: null,
		isSystemUser: true,
		status: 'ACCEPTED',
		user: { id: 'user-id', firstname: 'Jamie', lastname: 'Lee', email: 'jamie@example.com' }
	};
	assert.equal(guestName(emailGuest), 'guest@example.com');
	assert.equal(guestEmail(emailGuest), 'guest@example.com');
	assert.equal(guestName(emailGuest, false), 'Guest');
	assert.equal(guestName(registeredGuest), 'Jamie Lee');
	assert.equal(guestEmail(registeredGuest), 'jamie@example.com');
	assert.equal(guestName({ ...emailGuest, email: null }), 'Guest');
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
	assert.equal('endDate' in updateEventInput(event, values), false);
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
