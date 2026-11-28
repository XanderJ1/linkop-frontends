import type { IconSvgElement } from '@hugeicons/svelte';
import { Briefcase01Icon, DrinkIcon, PartyIcon, UserGroupIcon } from '@hugeicons/core-free-icons';
import { presetUrl } from '../../services/covers';
import type { EventCategory } from '../../services/categories';

export interface EventTemplate {
	category: EventCategory;
	id: string;
	label: string;
	icon: IconSvgElement;
	cover: string;
	name: string;
	description: string;
}

/** Starting points that pre-fill the cover and copy on the event form */
export const EVENT_TEMPLATES: EventTemplate[] = [
	{
		id: 'meetup',
		category: 'OTHER',
		label: 'Casual meetup',
		icon: UserGroupIcon,
		cover: presetUrl('citrus'),
		name: 'Coffee & catch-up',
		description:
			"Low-key hang to meet new people and catch up with familiar faces. Come as you are — we'll save you a seat."
	},
	{
		id: 'party',
		category: 'ENTERTAINMENT',
		label: 'Party',
		icon: PartyIcon,
		cover: presetUrl('sunset'),
		name: 'Friday night function',
		description: 'Good music, better people. Bring your energy and maybe a friend or two.'
	},
	{
		id: 'happy-hour',
		category: 'HAPPY_HOUR',
		label: 'Happy hour',
		icon: DrinkIcon,
		cover: presetUrl('grape'),
		name: 'Rooftop happy hour',
		description:
			'Unwind after work with drinks, snacks and easy conversation. First round is on the host.'
	},
	{
		id: 'meeting',
		category: 'MEETING',
		label: 'Formal meeting',
		icon: Briefcase01Icon,
		cover: presetUrl('minimal'),
		name: 'Quarterly planning session',
		description:
			'Agenda:\n1. Review of last quarter\n2. Priorities for the next quarter\n3. Open questions\n\nPlease arrive 5 minutes early.'
	}
];
