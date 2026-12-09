<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Add01Icon, Notification03Icon } from '@hugeicons/core-free-icons';
	import Logo from './Logo.svelte';
	import UserAvatar from './UserAvatar.svelte';
	import UserMenu from './UserMenu.svelte';
	import { adminNav, contentWidthRem, isActive, plannerNav } from './navigation';
	import { auth } from '#stores/auth.store.svelte.js';
	import { profile } from '#stores/profile.store.svelte.js';
	import { session } from '#stores/session.store.svelte.js';
	import { pageTone } from '#stores/pageTone.store.svelte.js';

	const navItems = $derived(auth.userRole === 'ADMIN' ? [...plannerNav, ...adminNav] : plannerNav);
	const pageIndex = $derived(navItems.findIndex((i) => isActive(i.href, page.url.pathname)));

	let menuOpen = $state(false);
	let profileEl = $state<HTMLDivElement>();

	// A window listener, because the header's backdrop blur would trap a fixed overlay inside the header
	function closeMenuOnOutside(event: MouseEvent) {
		if (menuOpen && !profileEl?.contains(event.target as Node)) menuOpen = false;
	}

	/**
	 * One red bar slides under the current link, as wide as its icon and label. Icons take half a second to
	 * grow, so from md up the bar goes straight to where the links will settle, worked out from the labels:
	 * each link is its label plus PAD a side, GAP apart, and the current one adds its ICON (20px + 8px gap).
	 */
	const PAD = 12,
		GAP = 4,
		ICON = 28;
	const labels: HTMLSpanElement[] = $state([]);
	const links: HTMLAnchorElement[] = $state([]);
	let barLeft = $state(0);
	let barWidth = $state(0);
	let barShown = $state(false);
	// Animates only once it has its first place, so it never slides in on load
	let barReady = $state(false);
	// The link just clicked: the bar sets off at the click, not when the next page arrives
	let clicked = $state<number | null>(null);
	const activeIndex = $derived(clicked ?? pageIndex);

	// The page arrived (or changed another way), so it decides what's current again
	$effect(() => {
		void pageIndex;
		clicked = null;
	});

	function placeBar() {
		const i = activeIndex;
		const label = labels[i];
		if (i < 0 || !label) {
			barShown = false;
			return;
		}
		if (label.offsetWidth > 0) {
			const before = labels
				.slice(0, i)
				.reduce((sum, l) => sum + (l?.offsetWidth ?? 0) + PAD * 2 + GAP, 0);
			barLeft = before + PAD;
			barWidth = ICON + label.offsetWidth;
		} else {
			// Phones show icons only, and they don't animate, so measure the link itself
			barLeft = links[i].offsetLeft;
			barWidth = links[i].offsetWidth;
		}
		barShown = true;
	}

	$effect(() => {
		void activeIndex;
		void navItems.length;
		void tick().then(placeBar);
	});

	// Labels settle once the font loads and when the layout switches at md
	$effect(() => {
		const observer = new ResizeObserver(placeBar);
		[...labels, ...links].forEach((el) => el && observer.observe(el));
		void document.fonts?.ready.then(placeBar);
		requestAnimationFrame(() => (barReady = true));
		return () => observer.disconnect();
	});
</script>

<svelte:window onclick={closeMenuOnOutside} />

<!-- Transparent; the blur keeps links readable when content scrolls underneath -->
<header
	class="sticky top-0 z-40 bg-transparent backdrop-blur-md"
	class:lk-fixed-palette={pageTone.fixed}
>
	<div class="flex h-15 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
		<div class="flex h-full min-w-0 items-center gap-4 sm:gap-8">
			<a href="/planner" aria-label="LinkOp home" class="shrink-0">
				<Logo wordmark={false} size={30} tone={pageTone.dark ? 'light' : 'dark'} />
			</a>

			<!-- From lg the labels line up with the current page's centered column (see contentWidthRem); links have 12px padding -->
			<nav
				class="relative flex h-full min-w-0 [scrollbar-width:none] items-center gap-1 overflow-x-auto lg:absolute lg:inset-y-0 lg:left-[max(5rem,calc(50%-var(--content-half)-0.75rem))] lg:overflow-visible lg:transition-[left] lg:duration-500 lg:ease-[cubic-bezier(0.22,1,0.36,1)] [&::-webkit-scrollbar]:hidden"
				style:--content-half="{contentWidthRem(page.url.pathname) / 2}rem"
				aria-label="Main"
			>
				{#each navItems as item, i (item.href)}
					{@const active = i === pageIndex}
					<a
						bind:this={links[i]}
						href={item.href}
						onclick={() => (clicked = i)}
						title={item.label}
						aria-label={item.label}
						aria-current={active ? 'page' : undefined}
						class="flex h-full shrink-0 items-center px-2 text-sm font-medium whitespace-nowrap transition-colors duration-200 md:px-3
							{pageTone.dark
							? active
								? 'text-lk-white'
								: 'text-lk-white/60 hover:text-lk-white'
							: active
								? 'text-lk-black-900'
								: 'text-lk-black-400 hover:text-lk-black-900'}"
					>
						<!-- From md the icon shows only on the current link, growing in with a springy pop like the X app's tabs -->
						<span
							aria-hidden="true"
							class="inline-flex w-5 shrink-0 items-center overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none
								{active
								? 'md:mr-2 md:w-5 md:scale-100 md:rotate-0 md:opacity-100'
								: 'md:mr-0 md:w-0 md:scale-50 md:-rotate-45 md:opacity-0'}"
						>
							<HugeiconsIcon icon={item.icon} size={20} color="currentColor" strokeWidth={1.6} />
						</span>
						<span bind:this={labels[i]} class="hidden md:inline">{item.label}</span>
					</a>
				{/each}

				<span
					aria-hidden="true"
					class="pointer-events-none absolute bottom-0 h-0.5 bg-lk-red-600
						{barReady
						? 'transition-[left,width,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
						: ''}"
					style:left="{barLeft}px"
					style:width="{barWidth}px"
					style:opacity={barShown ? 1 : 0}
				></span>
			</nav>
		</div>

		<div class="flex shrink-0 items-center gap-3">
			<a
				href="/planner/notifications"
				aria-label="Notifications"
				title="Notifications"
				aria-current={page.url.pathname === '/planner/notifications' ? 'page' : undefined}
				class="flex h-10 w-10 items-center justify-center rounded-full transition-colors {pageTone.dark
					? 'text-lk-white/80 hover:bg-lk-white/15 hover:text-lk-white'
					: page.url.pathname === '/planner/notifications'
						? 'bg-lk-black-900/6 text-lk-red-600'
						: 'text-lk-black-500 hover:bg-lk-black-900/6 hover:text-lk-black-900'}"
			>
				<HugeiconsIcon icon={Notification03Icon} size={21} strokeWidth={1.7} />
			</a>
			<a
				href="/planner/events/create"
				aria-label="Create event"
				class="flex h-9.5 items-center gap-2 rounded-full px-2.5 text-sm font-medium transition-colors sm:px-4 {pageTone.dark
					? 'bg-lk-white/15 text-lk-white hover:bg-lk-white/25'
					: 'bg-lk-black-900/6 text-lk-black-700 hover:bg-lk-black-900/10 hover:text-lk-black-900'}"
			>
				<HugeiconsIcon icon={Add01Icon} size={15} color="currentColor" strokeWidth={2.4} />
				<span class="hidden sm:inline">Create event</span>
			</a>
			<div class="relative" bind:this={profileEl}>
				<button
					onclick={() => (menuOpen = !menuOpen)}
					aria-label="Account menu"
					aria-expanded={menuOpen}
					class="flex cursor-pointer rounded-full"
				>
					<UserAvatar
						firstName={session.user?.firstname}
						lastName={session.user?.lastname}
						photoUrl={profile.photoUrl}
						size="sm"
					/>
				</button>
				{#if menuOpen}
					<UserMenu onclose={() => (menuOpen = false)} />
				{/if}
			</div>
		</div>
	</div>
</header>
