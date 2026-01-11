import { db } from '$lib/db';
import { companionships, companionshipMembers, families } from '$lib/db/schema';
import { eq } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const id = parseInt(params.id);
	
	const companionship = await db.select().from(companionships).where(eq(companionships.id, id)).get();
	
	if (!companionship) {
		throw error(404, 'Companionship not found');
	}
	
	const members = await db.select().from(companionshipMembers).where(eq(companionshipMembers.companionshipId, id));
	const assignedFamilies = await db.select().from(families).where(eq(families.companionshipId, id));
	
	return {
		companionship,
		members,
		families: assignedFamilies
	};
};

export const actions: Actions = {
	updateMember: async ({ request }) => {
		const data = await request.formData();
		const id = parseInt(data.get('id') as string);
		const name = data.get('name') as string;
		const notes = data.get('notes') as string;

		if (!id || !name?.trim()) {
			return fail(400, { error: 'Name is required' });
		}

		await db.update(companionshipMembers).set({ 
			name: name.trim(), 
			notes: notes?.trim() || '' 
		}).where(eq(companionshipMembers.id, id));

		return { success: true };
	},

	addMember: async ({ request, params }) => {
		const data = await request.formData();
		const name = data.get('name') as string;
		const companionshipId = parseInt(params.id);

		if (!name?.trim()) {
			return fail(400, { error: 'Name is required' });
		}

		const existingMembers = await db.select().from(companionshipMembers).where(eq(companionshipMembers.companionshipId, companionshipId));

		await db.insert(companionshipMembers).values({
			companionshipId,
			name: name.trim(),
			order: existingMembers.length
		});

		return { success: true };
	},

	deleteMember: async ({ request }) => {
		const data = await request.formData();
		const id = parseInt(data.get('id') as string);

		await db.delete(companionshipMembers).where(eq(companionshipMembers.id, id));
		return { success: true };
	},

	addFamily: async ({ request, params }) => {
		const data = await request.formData();
		const name = data.get('name') as string;
		const companionshipId = parseInt(params.id);

		if (!name?.trim()) {
			return fail(400, { error: 'Family name is required' });
		}

		const existingFamilies = await db.select().from(families).where(eq(families.companionshipId, companionshipId));

		await db.insert(families).values({
			companionshipId,
			name: name.trim(),
			contactStatus: 'not_contacted',
			order: existingFamilies.length
		});

		return { success: true };
	},

	updateFamily: async ({ request }) => {
		const data = await request.formData();
		const id = parseInt(data.get('id') as string);
		const name = data.get('name') as string;
		const contactStatus = data.get('contactStatus') as string;
		const notes = data.get('notes') as string;

		if (!id) {
			return fail(400, { error: 'Missing family ID' });
		}

		if (!name?.trim()) {
			return fail(400, { error: 'Family name is required' });
		}

		await db.update(families).set({ 
			name: name.trim(),
			contactStatus: contactStatus as any,
			notes: notes?.trim() || ''
		}).where(eq(families.id, id));

		return { success: true };
	},

	deleteFamily: async ({ request }) => {
		const data = await request.formData();
		const id = parseInt(data.get('id') as string);

		await db.delete(families).where(eq(families.id, id));
		return { success: true };
	},

	toggleStar: async ({ request }) => {
		const data = await request.formData();
		const familyId = parseInt(data.get('familyId') as string);

		if (!familyId) {
			return fail(400, { error: 'Missing family ID' });
		}

		const family = await db.select().from(families).where(eq(families.id, familyId)).get();
		if (family) {
			await db.update(families).set({ starred: !family.starred }).where(eq(families.id, familyId));
		}

		return { success: true };
	}
};
