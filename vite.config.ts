import houdini from 'houdini/vite';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '');

	return {
		plugins: [
			houdini(),
			tailwindcss(),
			sveltekit({
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},

				// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
				// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
				// See https://svelte.dev/docs/kit/adapters for more information about adapters.
				adapter: adapter(),

				// Lets TypeScript resolve Houdini's generated $houdini module.
				alias: {
					$houdini: '.houdini',
					'$houdini/*': '.houdini/*'
				}
			})
		],
		server: {
			port: 5173,
			proxy: {
				// In development every GraphQL call goes through this proxy to avoid CORS.
				'/graphql': {
					target: env.VITE_APP_SERVER_ORIGIN || 'http://localhost:8000',
					changeOrigin: true
				}
			}
		}
	};
});
