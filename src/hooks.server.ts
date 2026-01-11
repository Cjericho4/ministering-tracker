import { initDb } from '$lib/db';
import type { Handle } from '@sveltejs/kit';

// Initialize database on server start
await initDb();

export const handle: Handle = async ({ event, resolve }) => {
	// Get session from cookie
	const session = event.cookies.get('session');
	event.locals.authenticated = session === 'authenticated';

	// Protect dashboard routes
	if (event.url.pathname.startsWith('/dashboard') && !event.locals.authenticated) {
		return new Response(null, {
			status: 302,
			headers: { Location: '/' }
		});
	}

	return resolve(event);
};
