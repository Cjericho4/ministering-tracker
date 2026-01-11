import { db } from '$lib/db';
import { families, companionships, companionshipMembers } from '$lib/db/schema';
import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	// Get all starred families with their companionship info
	const allFamilies = await db.select().from(families).where(eq(families.starred, true));
	
	const starredFamilies = await Promise.all(
		allFamilies.map(async (family) => {
			const companionship = await db.select().from(companionships).where(eq(companionships.id, family.companionshipId)).get();
			const members = await db.select().from(companionshipMembers).where(eq(companionshipMembers.companionshipId, family.companionshipId));
			return {
				...family,
				companionshipName: members.map(m => m.name).join(' & ')
			};
		})
	);

	// Split into action needed and resolved
	const actionNeeded = starredFamilies.filter(f => !f.actionTaken);
	const resolved = starredFamilies.filter(f => f.actionTaken);

	return {
		actionNeeded,
		resolved
	};
};

export const actions: Actions = {
	markActionTaken: async ({ request }) => {
		const data = await request.formData();
		const familyId = parseInt(data.get('familyId') as string);
		const actionNotes = data.get('actionNotes') as string;

		if (!familyId) {
			return fail(400, { error: 'Missing family ID' });
		}

		await db.update(families).set({
			actionTaken: true,
			actionNotes: actionNotes?.trim() || '',
			actionTakenAt: new Date()
		}).where(eq(families.id, familyId));

		return { success: true };
	},

	undoAction: async ({ request }) => {
		const data = await request.formData();
		const familyId = parseInt(data.get('familyId') as string);

		if (!familyId) {
			return fail(400, { error: 'Missing family ID' });
		}

		await db.update(families).set({
			actionTaken: false,
			actionNotes: '',
			actionTakenAt: null
		}).where(eq(families.id, familyId));

		return { success: true };
	}
};
