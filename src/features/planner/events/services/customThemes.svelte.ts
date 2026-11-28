import { customUrl, parseCustom, type CustomTheme } from './covers';

// The backend has no place for theme libraries yet, so saved themes live in this browser
const KEY = 'linkop:custom-themes';

export interface SavedTheme extends CustomTheme {
	id: string;
	name: string;
}

function load(): SavedTheme[] {
	try {
		const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		if (!Array.isArray(raw)) return [];
		return raw.flatMap((t: Partial<SavedTheme>) => {
			const theme = typeof t?.id === 'string' && parseCustom(customUrl(t as SavedTheme));
			return theme && theme.name ? [{ ...theme, id: t.id!, name: theme.name }] : [];
		});
	} catch {
		return [];
	}
}

function persist() {
	try {
		localStorage.setItem(KEY, JSON.stringify(customThemes.list));
	} catch {
		// Private mode or full storage: themes still work for this visit
	}
}

export const customThemes = $state({ list: load() });

export function newThemeId() {
	return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random()}`;
}

/** Adds the theme, or replaces the saved one with the same id */
export function saveTheme(theme: SavedTheme) {
	const i = customThemes.list.findIndex((t) => t.id === theme.id);
	if (i === -1) customThemes.list.unshift(theme);
	else customThemes.list[i] = theme;
	persist();
}

export function deleteTheme(id: string) {
	customThemes.list = customThemes.list.filter((t) => t.id !== id);
	persist();
}
