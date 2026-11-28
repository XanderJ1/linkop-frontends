import type { IconSvgElement } from '@hugeicons/svelte';
import { PartyIcon, Briefcase01Icon, DrinkIcon, UserGroupIcon } from '@hugeicons/core-free-icons';

export type EventCategory = 'ENTERTAINMENT' | 'MEETING' | 'HAPPY_HOUR' | 'OTHER';

export interface CategoryVibe {
	label: string;
	tagline: string;
	icon: IconSvgElement;
	/** Classes for the small pill shown on cards */
	pill: string;
	/** Solid accent for dots and highlights */
	dot: string;
}

export const CATEGORY_VIBES: Record<EventCategory, CategoryVibe> = {
	ENTERTAINMENT: {
		label: 'Party',
		tagline: 'Music, games, good energy',
		icon: PartyIcon,
		pill: 'bg-lk-red-600/10 text-lk-red-600 border-transparent',
		dot: 'bg-lk-red-600'
	},
	HAPPY_HOUR: {
		label: 'Happy hour',
		tagline: 'Drinks and easy conversation',
		icon: DrinkIcon,
		pill: 'bg-lk-red-100 text-lk-red-800 border-transparent',
		dot: 'bg-lk-red-300'
	},
	MEETING: {
		label: 'Meeting',
		tagline: 'Focused, formal, on the clock',
		icon: Briefcase01Icon,
		pill: 'bg-lk-black-900 text-lk-white border-transparent',
		dot: 'bg-lk-black-900'
	},
	OTHER: {
		label: 'Meetup',
		tagline: 'People, ideas, a place to gather',
		icon: UserGroupIcon,
		pill: 'bg-lk-black-100 text-lk-black-700 border-transparent',
		dot: 'bg-lk-black-400'
	}
};

export function vibeFor(category: string | null | undefined): CategoryVibe {
	return CATEGORY_VIBES[(category as EventCategory) ?? 'OTHER'] ?? CATEGORY_VIBES.OTHER;
}
