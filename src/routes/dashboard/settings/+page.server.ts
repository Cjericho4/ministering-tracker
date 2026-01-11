import { db } from '$lib/db';
import { settings, companionships, companionshipMembers, families } from '$lib/db/schema';
import { getActiveQuarter, setActiveQuarter } from '$lib/server/auth';
import { eq, notInArray, inArray } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import type { Actions, PageServerLoad } from './$types';

function getQuarterList(): string[] {
	// Generate list of quarters (current + previous 7 for selection)
	const quarters: string[] = [];
	const now = new Date();
	let year = now.getFullYear();
	let quarter = Math.ceil((now.getMonth() + 1) / 3);
	
	for (let i = 0; i < 8; i++) {
		quarters.push(`${year}-Q${quarter}`);
		quarter--;
		if (quarter === 0) {
			quarter = 4;
			year--;
		}
	}
	return quarters;
}

function getCurrentQuarter(): string {
	const now = new Date();
	const quarter = Math.ceil((now.getMonth() + 1) / 3);
	return `${now.getFullYear()}-Q${quarter}`;
}

export const load: PageServerLoad = async () => {
	const activeQuarter = await getActiveQuarter();
	const currentQuarter = getCurrentQuarter();
	const quarterOptions = getQuarterList();
	
	// Get all quarters that have data
	const allCompanionships = await db.select({ quarter: companionships.quarter }).from(companionships);
	const quartersWithData = [...new Set(allCompanionships.map(c => c.quarter))].sort().reverse();
	
	return {
		activeQuarter,
		currentQuarter,
		quarterOptions,
		quartersWithData
	};
};

export const actions: Actions = {
	changePassword: async ({ request }) => {
		const data = await request.formData();
		const currentPassword = data.get('currentPassword') as string;
		const newPassword = data.get('newPassword') as string;
		const confirmPassword = data.get('confirmPassword') as string;

		if (!currentPassword || !newPassword || !confirmPassword) {
			return fail(400, { error: 'All fields are required', action: 'password' });
		}

		if (newPassword !== confirmPassword) {
			return fail(400, { error: 'New passwords do not match', action: 'password' });
		}

		if (newPassword.length < 4) {
			return fail(400, { error: 'Password must be at least 4 characters', action: 'password' });
		}

		// Verify current password
		const storedPassword = await db.select().from(settings).where(eq(settings.key, 'password_hash')).get();
		if (!storedPassword || !await bcrypt.compare(currentPassword, storedPassword.value)) {
			return fail(400, { error: 'Current password is incorrect', action: 'password' });
		}

		// Update password
		const hashedPassword = await bcrypt.hash(newPassword, 10);
		await db.update(settings).set({ value: hashedPassword }).where(eq(settings.key, 'password_hash'));

		return { success: true, message: 'Password changed successfully', action: 'password' };
	},

	switchQuarter: async ({ request }) => {
		const data = await request.formData();
		const quarter = data.get('quarter') as string;

		if (!quarter) {
			return fail(400, { error: 'Quarter is required', action: 'quarter' });
		}

		await setActiveQuarter(quarter);

		return { success: true, message: `Switched to ${quarter}`, action: 'quarter' };
	},

	rolloverQuarter: async ({ request }) => {
		const data = await request.formData();
		const newQuarter = data.get('newQuarter') as string;

		if (!newQuarter) {
			return fail(400, { error: 'New quarter is required', action: 'rollover' });
		}

		const currentActiveQuarter = await getActiveQuarter();

		// Get all companionships from current quarter
		const currentCompanionships = await db.select().from(companionships).where(eq(companionships.quarter, currentActiveQuarter));

		// Copy companionships to new quarter with reset status
		for (const comp of currentCompanionships) {
			const [newComp] = await db.insert(companionships).values({
				quarter: newQuarter,
				status: 'pending',
				scheduledAt: null,
				interviewedAt: null,
				createdAt: new Date(),
				updatedAt: new Date()
			}).returning();

			// Copy members
			const members = await db.select().from(companionshipMembers).where(eq(companionshipMembers.companionshipId, comp.id));
			for (const member of members) {
				await db.insert(companionshipMembers).values({
					companionshipId: newComp.id,
					name: member.name,
					notes: '', // Reset notes for new quarter
					order: member.order
				});
			}

			// Copy families
			const fams = await db.select().from(families).where(eq(families.companionshipId, comp.id));
			for (const family of fams) {
				await db.insert(families).values({
					companionshipId: newComp.id,
					name: family.name,
					contactStatus: 'not_contacted', // Reset contact status
					notes: '', // Reset notes
					starred: family.starred && !family.actionTaken ? true : false, // Carry over incomplete starred items
					actionTaken: false,
					actionNotes: '',
					actionTakenAt: null,
					order: family.order
				});
			}
		}

		// Set new quarter as active
		await setActiveQuarter(newQuarter);

		// Clean up old quarters (keep only 4 most recent)
		const allQuarters = await db.select({ quarter: companionships.quarter }).from(companionships);
		const uniqueQuarters = [...new Set(allQuarters.map(c => c.quarter))].sort().reverse();
		
		if (uniqueQuarters.length > 4) {
			const quartersToDelete = uniqueQuarters.slice(4);
			for (const oldQuarter of quartersToDelete) {
				const oldComps = await db.select().from(companionships).where(eq(companionships.quarter, oldQuarter));
				for (const comp of oldComps) {
					await db.delete(companionships).where(eq(companionships.id, comp.id));
				}
			}
		}

		return { success: true, message: `Rolled over to ${newQuarter}. Old data cleaned up.`, action: 'rollover' };
	}
};
