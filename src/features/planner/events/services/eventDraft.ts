import type { EventFormValues } from './types';

// The create form's unsent values, kept in this browser so a reload doesn't lose them
const DRAFT_KEY = 'linkop:event-draft';

export interface EventDraft {
	values: EventFormValues;
	template: string | null;
}

export function loadEventDraft(): EventDraft | null {
	try {
		const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null');
		return saved && typeof saved.values === 'object' ? saved : null;
	} catch {
		return null;
	}
}

export function saveEventDraft(draft: EventDraft) {
	try {
		localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
	} catch {
		// Storage blocked: the form still works, it just won't survive a reload
	}
}

export function clearEventDraft() {
	try {
		localStorage.removeItem(DRAFT_KEY);
	} catch {
		// Nothing saved to clear
	}
}
