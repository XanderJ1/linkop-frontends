import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// Editing happens in a panel on the manage page now
export const load: PageLoad = ({ params }) => {
	redirect(307, `/planner/events/${params.id}/manage?edit`);
};
