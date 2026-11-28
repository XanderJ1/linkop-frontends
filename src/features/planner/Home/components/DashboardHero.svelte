<script lang="ts">
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
	import { Button } from '#lib';

	interface Props {
		firstName: string;
	}

	let { firstName }: Props = $props();

	const hour = new Date().getHours();
	const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
</script>

<section class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<h1 class="text-base text-lk-black-400">
			{greeting}{firstName ? `, ${firstName}` : ''}
		</h1>
	</div>
	<Button variant="secondary" href="/planner/invites">
		See my invites
		<HugeiconsIcon icon={ArrowRight01Icon} size={15} color="currentColor" strokeWidth={2} />
	</Button>
</section>
