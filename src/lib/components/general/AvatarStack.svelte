<script lang="ts">
	import UserAvatar from './UserAvatar.svelte';

	interface Person {
		id?: string | null;
		firstname?: string | null;
		lastname?: string | null;
		profilePictureUrl?: string | null;
	}

	interface Props {
		people: Person[];
		max?: number;
		size?: 'xs' | 'sm';
	}

	let { people, max = 4, size = 'xs' }: Props = $props();

	const shown = $derived(people.slice(0, max));
	const extra = $derived(people.length - shown.length);
</script>

<div class="flex items-center -space-x-1.5">
	{#each shown as person, i (person.id ?? i)}
		<!-- The white ring separates overlapping avatars; relative keeps it above the previous avatar -->
		<span class="relative flex rounded-full ring-[3px] ring-lk-white">
			<UserAvatar
				firstName={person.firstname}
				lastName={person.lastname}
				photoUrl={person.profilePictureUrl}
				{size}
				tone="grey"
			/>
		</span>
	{/each}
	{#if extra > 0}
		<span
			class="relative inline-flex shrink-0 items-center justify-center rounded-full bg-lk-black-100 font-medium text-lk-black-500 ring-[3px] ring-lk-white
				{size === 'xs' ? 'h-6 min-w-6 px-1 text-[10px]' : 'h-8 min-w-8 px-1.5 text-xs'}"
		>
			+{extra}
		</span>
	{/if}
</div>
