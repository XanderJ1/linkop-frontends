import { error } from '@sveltejs/kit';
import { dev } from '$app/env';
import type { PageLoad } from './$types';

// Dev-only: /error-preview/500 (or 404, 403…) renders the error page with that status.
export const load: PageLoad = ({ params }) => {
	if (!dev) error(404, 'Not found');

	const status = Number(params.status);
	error(
		Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500,
		'This is a preview of the error page.'
	);
};
