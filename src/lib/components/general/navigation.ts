import type { IconSvgElement } from '@hugeicons/svelte';
import {
	Home01Icon,
	Calendar03Icon,
	Ticket01Icon,
	Radar01Icon,
	MailEdit01Icon,
	UserMultiple02Icon
} from '@hugeicons/core-free-icons';

export interface NavItem {
	label: string;
	href: string;
	icon: IconSvgElement;
}

export const plannerNav: NavItem[] = [
	{ label: 'Home', href: '/planner', icon: Home01Icon },
	{ label: 'Events', href: '/planner/events', icon: Calendar03Icon },
	{ label: 'Invites', href: '/planner/invites', icon: Ticket01Icon },
	{ label: 'Nearby', href: '/planner/nearby', icon: Radar01Icon },
	{ label: 'Templates', href: '/planner/templates', icon: MailEdit01Icon }
];

export const adminNav: NavItem[] = [{ label: 'People', href: '/admin', icon: UserMultiple02Icon }];

export function isActive(href: string, path: string): boolean {
	if (href === '/planner') return path === '/planner';
	// The create page has its own button, so it doesn't light up Events
	if (href === '/planner/events') return /^\/planner\/events(?!\/create)/.test(path);
	return path.startsWith(href);
}

// Width (rem) of each page's centered content column, so the nav links can line up with it
const WIDE_PAGES = [/^\/planner\/events\/create/];

export function contentWidthRem(path: string): number {
	return WIDE_PAGES.some((page) => page.test(path)) ? 56 : 51.25;
}
