<script lang="ts">
	interface Props {
		firstName?: string | null;
		lastName?: string | null;
		photoUrl?: string | null;
		size?: 'xs' | 'sm' | 'md' | 'lg';
		/** `grey` swaps the red fallback for a quieter grey, for hosts and guest lists */
		tone?: 'brand' | 'grey';
	}

	let { firstName, lastName, photoUrl, size = 'md', tone = 'brand' }: Props = $props();

	const sizeClasses = {
		xs: 'h-6 w-6',
		sm: 'h-8 w-8',
		md: 'h-10 w-10',
		lg: 'h-16 w-16'
	};

	let imageFailed = $state(false);

	// A new photo deserves a fresh attempt, even if the previous one failed
	$effect(() => {
		void photoUrl;
		imageFailed = false;
	});
</script>

<span
	class="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full
		{tone === 'grey'
		? 'bg-lk-black-300 text-lk-white'
		: 'bg-lk-red-600 text-lk-white dark:text-lk-black-900'} {sizeClasses[size]}"
	title={[firstName, lastName].filter(Boolean).join(' ')}
>
	{#if photoUrl && !imageFailed}
		<img
			src={photoUrl}
			alt=""
			referrerpolicy="no-referrer"
			class="h-full w-full object-cover"
			onerror={() => (imageFailed = true)}
		/>
	{:else}
		<!-- No photo: a solid head-and-shoulders figure, cropped by the circle -->
		<svg
			viewBox="0 0 24 24"
			class="h-full w-full translate-y-[8%]"
			fill="currentColor"
			stroke="none"
			aria-hidden="true"
		>
			<circle cx="12" cy="9" r="4.4" />
			<path d="M3 24c0-5.2 4-8.9 9-8.9s9 3.7 9 8.9z" />
		</svg>
	{/if}
</span>
