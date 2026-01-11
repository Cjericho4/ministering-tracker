import { db } from '$lib/db';
import { companionships, companionshipMembers, families } from '$lib/db/schema';
import { getActiveQuarter } from '$lib/server/auth';
import { eq, and, ne } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const quarter = await getActiveQuarter();
	
	// Get all companionships for current quarter with their members and families
	const allCompanionships = await db.select().from(companionships).where(eq(companionships.quarter, quarter));
	
	const companionshipsWithDetails = await Promise.all(
		allCompanionships.map(async (comp) => {
			const members = await db.select().from(companionshipMembers).where(eq(companionshipMembers.companionshipId, comp.id));
			const assignedFamilies = await db.select().from(families).where(eq(families.companionshipId, comp.id));
			return {
				...comp,
				members,
				families: assignedFamilies
			};
		})
	);

	// Split into active (not interviewed) and completed (interviewed)
	const active = companionshipsWithDetails.filter(c => c.status !== 'interviewed');
	const completed = companionshipsWithDetails.filter(c => c.status === 'interviewed');

	return {
		quarter,
		active,
		completed
	};
};

export const actions: Actions = {
	logout: async ({ cookies }) => {
		cookies.delete('session', { path: '/' });
		throw redirect(302, '/');
	},

	updateStatus: async ({ request }) => {
		const data = await request.formData();
		const id = parseInt(data.get('id') as string);
		const status = data.get('status') as string;
		const scheduledAt = data.get('scheduledAt') as string;

		if (!id || !status) {
			return fail(400, { error: 'Missing data' });
		}

		const updateData: Record<string, any> = { 
			status,
			updatedAt: new Date()
		};

		if (status === 'scheduled' && scheduledAt) {
			updateData.scheduledAt = new Date(scheduledAt);
		} else if (status === 'interviewed') {
			updateData.interviewedAt = new Date();
		} else if (status === 'pending' || status === 'no_answer') {
			// Clear scheduled time if moving away from scheduled
			updateData.scheduledAt = null;
		}

		await db.update(companionships).set(updateData).where(eq(companionships.id, id));
		return { success: true };
	},

	addCompanionship: async ({ request }) => {
		const data = await request.formData();
		const member1 = data.get('member1') as string;
		const member2 = data.get('member2') as string;

		if (!member1?.trim()) {
			return fail(400, { error: 'At least one member name is required' });
		}

		const quarter = await getActiveQuarter();

		const [comp] = await db.insert(companionships).values({
			quarter,
			status: 'pending',
			createdAt: new Date(),
			updatedAt: new Date()
		}).returning();

		// Add members
		const members = [member1.trim()];
		if (member2?.trim()) members.push(member2.trim());

		for (let i = 0; i < members.length; i++) {
			await db.insert(companionshipMembers).values({
				companionshipId: comp.id,
				name: members[i],
				order: i
			});
		}

		const companionshipName = members.join(' & ');
		return { success: true, companionshipId: comp.id, companionshipName };
	},

	addFamiliesToCompanionship: async ({ request }) => {
		const data = await request.formData();
		const companionshipId = parseInt(data.get('companionshipId') as string);
		const familiesJson = data.get('families') as string;

		if (!companionshipId) {
			return fail(400, { error: 'Missing companionship ID' });
		}

		try {
			const familyNames: string[] = JSON.parse(familiesJson || '[]');
			
			for (let i = 0; i < familyNames.length; i++) {
				if (familyNames[i]?.trim()) {
					await db.insert(families).values({
						companionshipId,
						name: familyNames[i].trim(),
						contactStatus: 'not_contacted',
						order: i
					});
				}
			}
		} catch (e) {
			return fail(400, { error: 'Invalid families data' });
		}

		return { success: true };
	},

	deleteCompanionship: async ({ request }) => {
		const data = await request.formData();
		const id = parseInt(data.get('id') as string);

		if (!id) {
			return fail(400, { error: 'Missing companionship ID' });
		}

		await db.delete(companionships).where(eq(companionships.id, id));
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
	},

	updateFamilyStatus: async ({ request }) => {
		const data = await request.formData();
		const familyId = parseInt(data.get('familyId') as string);
		const contactStatus = data.get('contactStatus') as string;

		if (!familyId || !contactStatus) {
			return fail(400, { error: 'Missing data' });
		}

		await db.update(families).set({ contactStatus: contactStatus as any }).where(eq(families.id, familyId));

		return { success: true };
	}
};
