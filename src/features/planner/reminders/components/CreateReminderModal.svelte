<script lang="ts">
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Cancel01Icon, Add01Icon } from '@hugeicons/core-free-icons';
	import { scheduleReminder } from '../services/scheduleReminder';
	import { reminderInput, reminderTime, type ReminderSchedule } from '../services/reminderRequests';
	import { session } from '#stores/session.store.svelte.js';
	import { Modal, Button, formatDateTime, toDatetimeLocalValue } from '#lib';

	interface Props {
		open: boolean;
		eventId: string;
		eventStartDate: string;
		reminder?: ReminderSchedule | null;
		onclose: () => void;
		onsaved?: () => void;
	}

	let { open, eventId, eventStartDate, reminder = null, onclose, onsaved }: Props = $props();

	let title = $state('');
	let description = $state('');
	let alertTimes = $state<string[]>([]);
	let customTime = $state('');
	let error = $state<string | null>(null);
	let saving = $state(false);
	let target = $state<ReminderSchedule | null>(null);
	const formId = $props.id();

	const OFFSETS = [
		{ label: '1 week before', ms: 7 * 86_400_000 },
		{ label: '1 day before', ms: 86_400_000 },
		{ label: '1 hour before', ms: 3_600_000 },
		{ label: '15 min before', ms: 900_000 }
	];

	$effect(() => {
		if (open) {
			untrack(() => {
				target = reminder;
				title = reminder?.title ?? '';
				description = reminder?.description ?? '';
				alertTimes = reminder?.alertTime.map(reminderTime) ?? [];
				customTime = '';
				error = null;
			});
		}
	});

	function addOffset(ms: number) {
		if (saving) return;
		const at = new Date(new Date(eventStartDate).getTime() - ms);
		if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) {
			error = 'That time has already passed. Choose a future time.';
			return;
		}
		addTime(at.toISOString());
	}

	function addCustom() {
		if (!customTime || saving) return;
		const at = new Date(customTime);
		if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) {
			error = 'Pick a valid time in the future.';
			return;
		}
		if (at.getTime() >= new Date(eventStartDate).getTime()) {
			error = 'Pick a time before the event starts.';
			return;
		}
		addTime(at.toISOString());
		customTime = '';
	}

	function addTime(iso: string) {
		const time = reminderTime(iso);
		if (!alertTimes.includes(time)) alertTimes = [...alertTimes, time].sort();
		error = null;
	}

	async function save() {
		if (saving) return;
		let input;
		try {
			input = reminderInput(
				{ eventId, title, description, alertTimes },
				eventStartDate,
				target?.alertTime
			);
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Check the reminder times.';
			return;
		}
		error = null;

		saving = true;
		const outcome = session.user
			? await scheduleReminder(input, eventStartDate, session.user.id, target?.id)
			: { ok: false, message: 'Sign in before scheduling a reminder.' };
		saving = false;
		if ('reminder' in outcome && outcome.reminder) target = outcome.reminder;
		if (!outcome.ok) {
			error = outcome.message;
			return;
		}
		toast.success(outcome.message);
		onsaved?.();
		onclose();
	}
</script>

<Modal
	{open}
	onclose={() => {
		if (!saving) onclose();
	}}
	title={target ? 'Edit reminder' : 'Remind your guests'}
	description="Guests who accepted their invitation receive a reminder at each selected time."
>
	<form
		id={formId}
		onsubmit={(event) => {
			event.preventDefault();
			void save();
		}}
		class="space-y-4"
		aria-busy={saving}
	>
		<div>
			<label for="rm-title" class="lk-label"
				>Title <span class="font-normal text-lk-black-400">(optional)</span></label
			>
			<input
				id="rm-title"
				class="lk-input"
				bind:value={title}
				disabled={saving}
				placeholder="Upcoming event"
			/>
		</div>

		<div>
			<label for="rm-desc" class="lk-label"
				>Message <span class="font-normal text-lk-black-300">(optional)</span></label
			>
			<input
				id="rm-desc"
				class="lk-input"
				bind:value={description}
				disabled={saving}
				placeholder="Doors open at 8. Bring your ticket."
			/>
		</div>

		<div>
			<p class="lk-label">Send it</p>
			<div class="flex flex-wrap gap-2">
				{#each OFFSETS as o (o.label)}
					<button
						type="button"
						onclick={() => addOffset(o.ms)}
						disabled={saving}
						class="cursor-pointer rounded-full border border-lk-black-200 px-3 py-1.5 text-xs font-semibold
							text-lk-black-600 transition-colors hover:border-lk-red-600 hover:text-lk-red-600"
					>
						{o.label}
					</button>
				{/each}
			</div>
			<div class="mt-2 flex gap-2">
				<input
					type="datetime-local"
					class="lk-input"
					bind:value={customTime}
					disabled={saving}
					min={toDatetimeLocalValue(new Date())}
					max={toDatetimeLocalValue(new Date(eventStartDate))}
					aria-label="Custom reminder time"
				/>
				<Button variant="soft" onclick={addCustom} disabled={saving}>
					<HugeiconsIcon icon={Add01Icon} size={14} color="currentColor" strokeWidth={2.4} />
					Add
				</Button>
			</div>

			{#if alertTimes.length}
				<div class="mt-3 flex flex-wrap gap-2">
					{#each alertTimes as t (t)}
						<span
							class="flex items-center gap-1.5 rounded-full bg-lk-black-900/6 py-1 pr-1.5 pl-3 text-xs font-medium
								text-lk-black-900"
						>
							{formatDateTime(t)}
							<button
								type="button"
								aria-label="Remove time"
								onclick={() => (alertTimes = alertTimes.filter((x) => x !== t))}
								disabled={saving}
								class="cursor-pointer rounded-full p-0.5 hover:bg-lk-black-900/10"
							>
								<HugeiconsIcon
									icon={Cancel01Icon}
									size={12}
									color="currentColor"
									strokeWidth={2.5}
								/>
							</button>
						</span>
					{/each}
				</div>
			{/if}
		</div>
		<p class="text-xs text-lk-black-500">
			Times are shown in your local time zone. These are fixed send times; update the schedule if
			the event date changes.
		</p>

		{#if error}
			<p role="alert" class="text-sm font-medium text-lk-red-600">{error}</p>
		{/if}
	</form>

	{#snippet footer()}
		<Button variant="secondary" onclick={onclose} disabled={saving}>Cancel</Button>
		<button
			type="submit"
			form={formId}
			disabled={saving}
			class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-lk-black-900 px-5 text-sm font-medium text-lk-white hover:bg-lk-black-700 disabled:cursor-default disabled:opacity-50"
			>{saving ? 'Saving…' : target ? 'Save changes' : 'Schedule reminder'}</button
		>
	{/snippet}
</Modal>
