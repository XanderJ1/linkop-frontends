<script lang="ts">
	import { backOut, cubicOut } from 'svelte/easing';
	import { fade, fly } from 'svelte/transition';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Logout01Icon, Settings01Icon } from '@hugeicons/core-free-icons';
	import { logout } from '#stores/auth.store.svelte.js';
	import { resetSession, session } from '#stores/session.store.svelte.js';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	// iOS-style pop: grows out of the avatar corner with a soft overshoot and a quick unblur
	function pop(_node: Element, { duration = 320 } = {}) {
		return {
			duration,
			css: (t: number) => {
				const s = backOut(t);
				return `opacity: ${cubicOut(t)};
					transform: scale(${0.86 + 0.14 * s}) translateY(${(1 - s) * -6}px);
					filter: blur(${(1 - t) * 6}px);`;
			}
		};
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div
	role="menu"
	class="absolute top-full right-0 z-50 mt-3 w-52 origin-top-right rounded-2xl border border-lk-black-100 bg-lk-white/95 p-1.5 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.22)] backdrop-blur-xl"
	in:pop
	out:fade={{ duration: 140 }}
>
	<div class="px-3 pt-2.5 pb-3">
		<p class="truncate text-sm font-medium text-lk-black-900">
			{session.user?.firstname}
			{session.user?.lastname}
		</p>
		<p class="truncate text-xs text-lk-black-400">{session.user?.email}</p>
	</div>

	<div class="mx-2 border-t border-lk-black-100"></div>

	<div class="flex flex-col gap-1 pt-2">
		<a
			href="/planner/settings"
			role="menuitem"
			onclick={onclose}
			in:fly={{ y: -4, duration: 260, delay: 60, easing: cubicOut }}
			class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-lk-black-600 transition-colors
				hover:bg-lk-black-900/5 hover:text-lk-black-900"
		>
			<HugeiconsIcon icon={Settings01Icon} size={17} color="currentColor" strokeWidth={1.8} />
			<span>Settings</span>
		</a>

		<button
			type="button"
			role="menuitem"
			onclick={() => {
				onclose();
				resetSession();
				logout();
			}}
			in:fly={{ y: -4, duration: 260, delay: 100, easing: cubicOut }}
			class="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-lk-black-600
				transition-colors hover:bg-lk-red-50 hover:text-lk-red-600"
		>
			<HugeiconsIcon icon={Logout01Icon} size={17} color="currentColor" strokeWidth={1.8} />
			<span>Log out</span>
		</button>
	</div>
</div>
