import { isPasswordSet, verifyPassword, setPassword } from '$lib/server/auth';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	// If already authenticated, go to dashboard
	if (locals.authenticated) {
		throw redirect(302, '/dashboard');
	}

	const passwordSet = await isPasswordSet();
	return { passwordSet };
};

export const actions: Actions = {
	login: async ({ request, cookies }) => {
		const data = await request.formData();
		const password = data.get('password') as string;

		if (!password) {
			return fail(400, { error: 'Password is required' });
		}

		const valid = await verifyPassword(password);
		if (!valid) {
			return fail(400, { error: 'Invalid password' });
		}

		cookies.set('session', 'authenticated', {
			path: '/',
			httpOnly: true,
			sameSite: 'strict',
			maxAge: 60 * 60 * 24 * 7 // 1 week
		});

		throw redirect(302, '/dashboard');
	},

	setup: async ({ request, cookies }) => {
		const data = await request.formData();
		const password = data.get('password') as string;
		const confirm = data.get('confirm') as string;

		if (!password || password.length < 4) {
			return fail(400, { error: 'Password must be at least 4 characters' });
		}

		if (password !== confirm) {
			return fail(400, { error: 'Passwords do not match' });
		}

		await setPassword(password);

		cookies.set('session', 'authenticated', {
			path: '/',
			httpOnly: true,
			sameSite: 'strict',
			maxAge: 60 * 60 * 24 * 7
		});

		throw redirect(302, '/dashboard');
	}
};
