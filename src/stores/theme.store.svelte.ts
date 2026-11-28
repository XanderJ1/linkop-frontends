import { tick } from 'svelte';

/** Light, dark, or follow the device. app.html applies the saved choice before first paint. */
export type ThemeChoice = 'light' | 'dark' | 'system';

const KEY = 'linkop:theme';
const PAGE_COLOR = { light: '#fffbfb', dark: '#161616' };

const media = typeof window === 'undefined' ? null : matchMedia('(prefers-color-scheme: dark)');

function readChoice(): ThemeChoice {
	try {
		const saved = localStorage.getItem(KEY);
		return saved === 'light' || saved === 'dark' ? saved : 'system';
	} catch {
		return 'system';
	}
}

let choice = $state<ThemeChoice>(media ? readChoice() : 'system');
let systemDark = $state(media?.matches ?? false);

export const appTheme = {
	get choice() {
		return choice;
	},
	get dark() {
		return choice === 'dark' || (choice === 'system' && systemDark);
	}
};

function apply() {
	if (!media) return;
	document.documentElement.classList.toggle('dark', appTheme.dark);
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute('content', appTheme.dark ? PAGE_COLOR.dark : PAGE_COLOR.light);
}

export function setTheme(next: ThemeChoice) {
	const wasDark = appTheme.dark;
	const update = async () => {
		choice = next;
		await tick();
		apply();
	};
	try {
		if (next === 'system') localStorage.removeItem(KEY);
		else localStorage.setItem(KEY, next);
	} catch {
		// Storage blocked: the choice still holds for this visit
	}

	const willBeDark = next === 'dark' || (next === 'system' && systemDark);
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (wasDark === willBeDark || still || !document.startViewTransition) {
		update();
		return;
	}

	// The old look fades out as the new one fades in
	document.startViewTransition(update);
}

media?.addEventListener('change', (e) => {
	systemDark = e.matches;
	apply();
});
apply();
