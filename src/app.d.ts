// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
		interface Metadata {
			/** Send the request without the Authorization header */
			public?: boolean;
		}
	}

	interface ImportMetaEnv {
		readonly VITE_APP_SERVER_API_URL: string;
		readonly VITE_APP_SERVER_ORIGIN: string;
		readonly VITE_KEYCLOAK_URL: string;
		readonly VITE_KEYCLOAK_REALM: string;
		readonly VITE_KEYCLOAK_CLIENT_ID: string;
		readonly VITE_CLOUDINARY_CLOUD_NAME?: string;
		readonly VITE_CLOUDINARY_UPLOAD_PRESET?: string;
	}
}

export {};
