<script lang="ts">
	import { onDestroy } from 'svelte';

	interface Props {
		to: string;
	}

	let { to }: Props = $props();

	let now = $state(Date.now());
	const timer = setInterval(() => (now = Date.now()), 1000);
	onDestroy(() => clearInterval(timer));

	const parts = $derived.by(() => {
		const diff = Math.max(0, new Date(to).getTime() - now);
		return [
			{ label: 'd', value: Math.floor(diff / 86_400_000) },
			{ label: 'h', value: Math.floor((diff / 3_600_000) % 24) },
			{ label: 'm', value: Math.floor((diff / 60_000) % 60) },
			{ label: 's', value: Math.floor((diff / 1000) % 60) }
		];
	});
</script>

<div class="flex items-baseline gap-3 font-mono" aria-label="Time until the event">
	{#each parts as part (part.label)}
		<span>
			<span class="text-xl font-medium text-lk-black-900 tabular-nums">
				{String(part.value).padStart(2, '0')}
			</span><span class="ml-0.5 text-xs text-lk-black-400">{part.label}</span>
		</span>
	{/each}
</div>
