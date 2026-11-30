import type { PageLoad } from './$types';
import { readGuestInvitation } from '../../../../../features/planner/events/services/guestInvitation';

export const load: PageLoad = ({ params, url }) => ({
	invitation: readGuestInvitation(params.id, url.searchParams)
});
