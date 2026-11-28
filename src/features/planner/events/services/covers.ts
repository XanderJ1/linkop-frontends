// Themes are saved in `pictureUrl` as `linkop:cover/<id>` and drawn with CSS, so no image hosting is needed.
// Events store these ids, so rename a theme's `name`, never its `id`.
export const COVER_PREFIX = 'linkop:cover/';

export type SceneKind =
	| 'minimal'
	| 'confetti'
	| 'bokeh'
	| 'beams'
	| 'horizon'
	| 'sparkle'
	| 'bubbles'
	| 'gingham'
	| 'embers'
	| 'aurora'
	| 'waves';

export interface CoverPreset {
	id: string;
	name: string;
	/** The kind of event it suits, shown under the name */
	vibe: string;
	scene: SceneKind;
	base: string;
	/** Colors the scene's shapes are drawn in */
	colors: [string, string, string];
	/** Text color that reads on top of the cover */
	ink: 'light' | 'dark';
}

const red = (shade: number) => `var(--color-lk-red-${shade})`;
const black = (shade: number) => `var(--color-lk-black-${shade})`;
const white = 'var(--color-lk-white)';
// Campfire's own browns and ember glow; the rest of the app stays red and black
const brown = { deep: '#3d2617', wood: '#3f2516', bark: '#4f2f1c' };
const ember = { flame: '#f4a261', gold: '#f6c177' };
// Seaside's light blues
const sky = { mist: '#eaf6fd', light: '#bfe3f8', sea: '#7cc4ee', deep: '#4aa8de' };

export const COVER_PRESETS: CoverPreset[] = [
	// The default: no motion, just a calm light gray
	{
		id: 'minimal',
		name: 'Minimal',
		vibe: 'Anything',
		scene: 'minimal',
		base: 'linear-gradient(160deg, var(--lk-minimal-from), var(--lk-minimal-to))',
		colors: [black(200), black(100), white],
		ink: 'dark'
	},
	{
		id: 'sunset',
		name: 'Confetti Pop',
		vibe: 'Party',
		scene: 'confetti',
		base: `linear-gradient(160deg, ${red(400)}, ${red(600)})`,
		colors: [white, red(200), black(900)],
		ink: 'light'
	},
	{
		id: 'grape',
		name: 'Velvet Lounge',
		vibe: 'Night out',
		scene: 'bokeh',
		base: `linear-gradient(160deg, ${red(900)}, ${red(950)})`,
		colors: [red(500), red(300), red(700)],
		ink: 'light'
	},
	{
		id: 'midnight',
		name: 'Mosh Pit',
		vibe: 'Rock',
		scene: 'beams',
		base: `linear-gradient(180deg, ${black(950)}, ${black(800)})`,
		colors: [red(500), white, red(300)],
		ink: 'light'
	},
	{
		id: 'lagoon',
		name: 'After Hours',
		vibe: 'Late night',
		scene: 'horizon',
		base: `linear-gradient(180deg, ${black(950)} 0%, ${red(950)} 58%, ${black(900)} 100%)`,
		colors: [red(400), red(700), red(500)],
		ink: 'light'
	},
	{
		id: 'sparkler',
		name: 'Sparkler',
		vibe: 'Celebration',
		scene: 'sparkle',
		base: `radial-gradient(circle at 50% 40%, ${black(700)}, ${black(950)})`,
		colors: [white, red(200), red(300)],
		ink: 'light'
	},
	{
		id: 'citrus',
		name: 'Sunday Brunch',
		vibe: 'Casual',
		scene: 'bubbles',
		base: `linear-gradient(160deg, ${red(50)}, ${red(100)})`,
		colors: [white, red(200), red(300)],
		ink: 'dark'
	},
	{
		id: 'picnic',
		name: 'Picnic Blanket',
		vibe: 'Casual',
		scene: 'gingham',
		base: red(50),
		colors: [red(300), red(200), white],
		ink: 'dark'
	},
	{
		id: 'campfire',
		name: 'Campfire',
		vibe: 'Cozy',
		scene: 'embers',
		base: `linear-gradient(180deg, ${brown.deep} 0%, ${brown.wood} 70%, ${brown.bark} 100%)`,
		colors: [ember.flame, ember.gold, red(400)],
		ink: 'light'
	},
	{
		id: 'seaside',
		name: 'Seaside',
		vibe: 'Beach day',
		scene: 'waves',
		base: `linear-gradient(180deg, ${sky.mist}, ${sky.light})`,
		colors: [sky.sea, white, sky.deep],
		ink: 'dark'
	}
];

// Retired themes and what events saved with them show instead
const RETIRED: Record<string, string> = { peach: 'minimal' };

export function presetUrl(id: string) {
	return `${COVER_PREFIX}${id}`;
}

/** Motion styles a custom theme can use */
export const SCENES: { id: SceneKind; label: string }[] = [
	{ id: 'minimal', label: 'Still' },
	{ id: 'confetti', label: 'Confetti' },
	{ id: 'bokeh', label: 'Glow' },
	{ id: 'beams', label: 'Spotlights' },
	{ id: 'horizon', label: 'Horizon' },
	{ id: 'sparkle', label: 'Sparkle' },
	{ id: 'bubbles', label: 'Bubbles' },
	{ id: 'gingham', label: 'Gingham' },
	{ id: 'embers', label: 'Embers' },
	{ id: 'aurora', label: 'Aurora' },
	{ id: 'waves', label: 'Waves' }
];

export interface CustomTheme {
	scene: SceneKind;
	/** Hex colors, e.g. `#2b1a10` */
	from: string;
	to: string;
	accent: string;
	name?: string;
}

// Saved as `linkop:cover/custom/<scene>/<from>/<to>/<accent>/<name>`, hex without the `#`
const CUSTOM = `${COVER_PREFIX}custom/`;
const HEX = /^[0-9a-f]{6}$/i;
export const THEME_NAME_MAX = 30;

export function customUrl(t: CustomTheme) {
	const hex = (c: string) => c.replace('#', '').toLowerCase();
	const name = t.name?.trim() ? `/${encodeURIComponent(t.name.trim())}` : '';
	return `${CUSTOM}${t.scene}/${hex(t.from)}/${hex(t.to)}/${hex(t.accent)}${name}`;
}

function decodeName(raw: string | undefined) {
	try {
		return raw ? decodeURIComponent(raw).slice(0, THEME_NAME_MAX) : undefined;
	} catch {
		return undefined;
	}
}

export function parseCustom(pictureUrl: string | null | undefined): CustomTheme | null {
	if (!pictureUrl?.startsWith(CUSTOM)) return null;
	const [scene, from, to, accent, name] = pictureUrl.slice(CUSTOM.length).split('/');
	const valid =
		SCENES.some((s) => s.id === scene) && [from, to, accent].every((c) => HEX.test(c ?? ''));
	return valid
		? {
				scene: scene as SceneKind,
				from: `#${from}`,
				to: `#${to}`,
				accent: `#${accent}`,
				name: decodeName(name)
			}
		: null;
}

/** Perceived brightness 0–1, to pick text that reads on top */
function luminance(hex: string) {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function customPreset(t: CustomTheme): CoverPreset {
	return {
		id: 'custom',
		name: t.name || 'Custom theme',
		vibe: 'Yours',
		scene: t.scene,
		base: `linear-gradient(180deg, ${t.from}, ${t.to})`,
		colors: [
			t.accent,
			`color-mix(in srgb, ${t.accent} 50%, white)`,
			`color-mix(in srgb, ${t.accent} 70%, black)`
		],
		ink: (luminance(t.from) + luminance(t.to)) / 2 > 0.55 ? 'dark' : 'light'
	};
}

export function resolveCover(
	pictureUrl: string | null | undefined,
	seed = ''
): {
	preset: CoverPreset | null;
	imageUrl: string | null;
} {
	const custom = parseCustom(pictureUrl);
	if (custom) return { preset: customPreset(custom), imageUrl: null };
	if (pictureUrl?.startsWith(COVER_PREFIX)) {
		const saved = pictureUrl.slice(COVER_PREFIX.length);
		const id = RETIRED[saved] ?? saved;
		return {
			preset: COVER_PRESETS.find((p) => p.id === id) ?? fallbackPreset(seed),
			imageUrl: null
		};
	}
	if (pictureUrl && /^https?:\/\//.test(pictureUrl)) {
		return { preset: fallbackPreset(seed), imageUrl: pictureUrl };
	}
	return { preset: fallbackPreset(seed), imageUrl: null };
}

/** Same theme for the same event, so covers without art still look distinct */
export function fallbackPreset(seed: string): CoverPreset {
	const hash = seed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
	return COVER_PRESETS[hash % COVER_PRESETS.length];
}
