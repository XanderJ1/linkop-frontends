<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Alert02Icon,
		ArrowRight01Icon,
		Copy01Icon,
		Edit02Icon,
		Image01Icon,
		Location01Icon,
		Megaphone01Icon,
		Share08Icon,
		Tick02Icon,
		UserAdd01Icon,
		Video01Icon
	} from '@hugeicons/core-free-icons';
	import ActionTile from './ActionTile.svelte';
	import Countdown from '../Countdown.svelte';
	import EventCover from '../EventCover.svelte';
	import { presetUrl } from '../../services/covers';
	import { isVirtualLink, splitLocation } from '../../services/location';
	import { copyEventLink, eventPageUrl } from '../../services/share';
	import {
		isUpcoming,
		relativeWhen,
		type EventSummary,
		type ManageTab
	} from '../../services/types';
	import { UserAvatar, formatTime } from '#lib';

	interface Props {
		event: EventSummary;
		remindersCount: number;
		oninvite: () => void;
		onedit: () => void;
		onsendupdate: () => void;
		ontab: (tab: ManageTab) => void;
	}

	let { event, remindersCount, oninvite, onedit, onsendupdate, ontab }: Props = $props();

	const upcoming = $derived(isUpcoming(event));
	const date = $derived(new Date(event.eventStartDate));
	const month = $derived(date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase());
	const hasLocation = $derived(event.locationName.trim().length > 0);
	const online = $derived(isVirtualLink(event.locationName));
	const place = $derived(splitLocation(event.locationName));
	const link = $derived(eventPageUrl(event.id).replace(/^https?:\/\//, ''));

	// A short to-do list that gets a planner from "created" to "ready"
	const checklist = $derived([
		{
			label: 'Pick a cover or theme',
			done: event.pictureUrl !== presetUrl('minimal'),
			action: onedit
		},
		{ label: 'Add a location', done: hasLocation, action: onedit },
		{
			label: 'Describe the event',
			done: event.eventDescription.trim().length > 0,
			action: onedit
		},
		{ label: 'Invite guests', done: event.guests.length > 0, action: oninvite },
		{ label: 'Schedule a reminder', done: remindersCount > 0, action: () => ontab('updates') }
	]);
	const doneCount = $derived(checklist.filter((c) => c.done).length);
</script>

<div class="space-y-8">
	<div class="grid gap-3 sm:grid-cols-3">
		<ActionTile
			icon={UserAdd01Icon}
			label="Invite guests"
			hint="Pick people to invite"
			onclick={oninvite}
		/>
		<ActionTile
			icon={Megaphone01Icon}
			label="Send an update"
			hint="Message everyone invited"
			onclick={onsendupdate}
		/>
		<ActionTile
			icon={Share08Icon}
			label="Share event"
			hint="Copy the event link"
			onclick={() => copyEventLink(event.id)}
		/>
	</div>

	<section class="lk-card grid gap-5 p-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
		<div class="space-y-3">
			<a
				href="/planner/events/{event.id}"
				class="group relative block overflow-hidden rounded-xl"
				aria-label="Open the event page"
			>
				<EventCover
					pictureUrl={event.pictureUrl}
					seed={event.id}
					class="aspect-[5/4] w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
				/>
			</a>
			<div
				class="flex items-center gap-2 rounded-full bg-lk-black-900/5 py-1 pr-1 pl-3.5 text-sm dark:bg-lk-black-900/8"
			>
				<span class="min-w-0 flex-1 truncate text-lk-black-500">{link}</span>
				<button
					type="button"
					onclick={() => copyEventLink(event.id)}
					class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-lk-white px-3 py-1 text-xs font-medium text-lk-black-900 shadow-card transition-colors hover:text-lk-red-600"
				>
					<HugeiconsIcon icon={Copy01Icon} size={13} color="currentColor" strokeWidth={2} />
					Copy
				</button>
			</div>
		</div>

		<div class="flex min-w-0 flex-col gap-5">
			<div class="space-y-4">
				<p class="lk-eyebrow">When &amp; where</p>
				<div class="flex items-center gap-3">
					<div
						class="flex size-11 shrink-0 flex-col overflow-hidden rounded-lg border border-lk-black-900/10 text-center"
						aria-hidden="true"
					>
						<span class="bg-lk-black-900/5 py-px text-[9px] font-medium text-lk-black-400"
							>{month}</span
						>
						<span
							class="flex flex-1 items-center justify-center text-base leading-none font-medium"
						>
							{date.getDate()}
						</span>
					</div>
					<div class="min-w-0">
						<p class="font-medium text-lk-black-900">
							{date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
						</p>
						<p class="text-sm text-lk-black-400">
							{formatTime(event.eventStartDate)} – {formatTime(event.eventEndDate)} · {relativeWhen(
								event.eventStartDate
							)}
						</p>
					</div>
				</div>

				{#if hasLocation}
					<div class="flex items-center gap-3">
						<div
							class="grid size-11 shrink-0 place-items-center rounded-lg border border-lk-black-900/10 text-lk-black-400"
							aria-hidden="true"
						>
							<HugeiconsIcon
								icon={online ? Video01Icon : Location01Icon}
								size={18}
								color="currentColor"
								strokeWidth={1.8}
							/>
						</div>
						<div class="min-w-0">
							<p class="truncate font-medium text-lk-black-900">
								{online ? 'Online event' : place.name}
							</p>
							<p class="truncate text-sm text-lk-black-400">
								{online ? event.locationName : place.address || 'No address added'}
							</p>
						</div>
					</div>
				{:else}
					<button
						type="button"
						onclick={onedit}
						class="flex w-full cursor-pointer items-center gap-3 rounded-xl bg-lk-red-600/6 p-2 pr-3 text-left transition-colors hover:bg-lk-red-600/10"
					>
						<span class="grid size-11 shrink-0 place-items-center rounded-lg text-lk-red-600">
							<HugeiconsIcon icon={Alert02Icon} size={18} color="currentColor" strokeWidth={1.8} />
						</span>
						<span class="min-w-0">
							<span class="block font-medium text-lk-red-600">Location missing</span>
							<span class="block text-sm text-lk-black-500">
								Add where it's happening so guests can find it.
							</span>
						</span>
					</button>
				{/if}
			</div>

			{#if upcoming}
				<Countdown to={event.eventStartDate} />
			{/if}

			<div class="mt-auto grid grid-cols-2 gap-2">
				<button
					type="button"
					onclick={onedit}
					class="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-lk-black-900/6 text-sm font-medium text-lk-black-900 transition-colors hover:bg-lk-black-900/10"
				>
					<HugeiconsIcon icon={Edit02Icon} size={15} color="currentColor" strokeWidth={2} />
					Edit event
				</button>
				<button
					type="button"
					onclick={onedit}
					class="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-lk-black-900/6 text-sm font-medium text-lk-black-900 transition-colors hover:bg-lk-black-900/10"
				>
					<HugeiconsIcon icon={Image01Icon} size={15} color="currentColor" strokeWidth={2} />
					Change cover
				</button>
			</div>
		</div>
	</section>

	<section class="space-y-3">
		<div class="flex items-end justify-between gap-3">
			<div>
				<h2 class="text-lg font-semibold text-lk-black-900">Get ready</h2>
				<p class="text-sm text-lk-black-400">{doneCount} of {checklist.length} done</p>
			</div>
			<div class="h-1.5 w-28 overflow-hidden rounded-full bg-lk-black-900/8" aria-hidden="true">
				<div
					class="h-full rounded-full bg-lk-red-600 transition-[width] duration-500"
					style:width="{(doneCount / checklist.length) * 100}%"
				></div>
			</div>
		</div>
		<ul class="lk-card divide-y divide-lk-black-100 overflow-hidden dark:divide-lk-black-900/15">
			{#each checklist as item (item.label)}
				<li>
					<button
						type="button"
						onclick={item.action}
						class="group flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-lk-black-50"
					>
						<span
							class="grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors {item.done
								? 'border-lk-red-600 bg-lk-red-600 text-lk-white dark:text-lk-black-900'
								: 'border-lk-black-200'}"
						>
							{#if item.done}
								<HugeiconsIcon icon={Tick02Icon} size={11} color="currentColor" strokeWidth={3} />
							{/if}
						</span>
						<span
							class="flex-1 text-sm {item.done
								? 'text-lk-black-400 line-through decoration-lk-black-300'
								: 'font-medium text-lk-black-900'}"
						>
							{item.label}
						</span>
						{#if !item.done}
							<span
								class="text-lk-black-300 transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-lk-black-900"
							>
								<HugeiconsIcon
									icon={ArrowRight01Icon}
									size={16}
									color="currentColor"
									strokeWidth={2}
								/>
							</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
	</section>

	<section class="space-y-3">
		<div class="flex items-center justify-between gap-3">
			<h2 class="text-lg font-semibold text-lk-black-900">Hosts</h2>
			<span
				class="rounded-full bg-lk-black-900/6 px-2.5 py-1 text-xs font-medium text-lk-black-500"
				title="Co-hosts are coming once the backend supports them"
			>
				Co-hosts soon
			</span>
		</div>
		{#if event.creator}
			<div class="lk-card flex items-center gap-3 px-4 py-3">
				<UserAvatar
					firstName={event.creator.firstname}
					lastName={event.creator.lastname}
					photoUrl={event.creator.profilePictureUrl}
					size="sm"
				/>
				<div class="min-w-0 flex-1">
					<p class="truncate text-sm font-medium text-lk-black-900">
						{event.creator.firstname}
						{event.creator.lastname}
					</p>
					{#if event.creator.email}
						<p class="truncate text-xs text-lk-black-400">{event.creator.email}</p>
					{/if}
				</div>
				<span
					class="rounded-full bg-lk-red-600/10 px-2 py-0.5 text-[11px] font-medium text-lk-red-600"
				>
					Creator
				</span>
			</div>
		{/if}
	</section>
</div>
