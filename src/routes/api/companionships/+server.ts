import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { db } from '$lib/db';
import { companionships, companionshipMembers, families } from '$lib/db/schema';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';

const API_KEY = env.API_KEY || '';

function checkAuth(request: Request): boolean {
	const authHeader = request.headers.get('Authorization');
	const token = authHeader?.replace('Bearer ', '');
	return !!(API_KEY && token === API_KEY);
}

/**
 * GET /api/companionships
 * 
 * List all companionships with their members and families.
 * Optional query params:
 *   - quarter: filter by quarter (e.g., "2026-Q1")
 *   - status: filter by status
 */
export const GET: RequestHandler = async ({ request, url }) => {
	if (!checkAuth(request)) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const quarterFilter = url.searchParams.get('quarter');
		const statusFilter = url.searchParams.get('status');

		// Get all companionships
		let allComps = await db.select().from(companionships);
		
		// Apply filters
		if (quarterFilter) {
			allComps = allComps.filter(c => c.quarter === quarterFilter);
		}
		if (statusFilter) {
			allComps = allComps.filter(c => c.status === statusFilter);
		}

		// Build full response with members and families
		const result = await Promise.all(allComps.map(async (comp) => {
			const members = await db.select().from(companionshipMembers)
				.where(eq(companionshipMembers.companionshipId, comp.id));
			const fams = await db.select().from(families)
				.where(eq(families.companionshipId, comp.id));

			return {
				id: comp.id,
				status: comp.status,
				quarter: comp.quarter,
				scheduledAt: comp.scheduledAt,
				interviewedAt: comp.interviewedAt,
				createdAt: comp.createdAt,
				updatedAt: comp.updatedAt,
				members: members.map(m => ({
					id: m.id,
					name: m.name,
					notes: m.notes,
					order: m.order
				})),
				families: fams.map(f => ({
					id: f.id,
					name: f.name,
					contactStatus: f.contactStatus,
					notes: f.notes,
					starred: f.starred,
					actionTaken: f.actionTaken,
					actionNotes: f.actionNotes,
					actionTakenAt: f.actionTakenAt,
					order: f.order
				}))
			};
		}));

		return json({ companionships: result });

	} catch (err) {
		console.error('Error fetching companionships:', err);
		return json({ error: 'Failed to fetch companionships', details: String(err) }, { status: 500 });
	}
};

/**
 * POST /api/companionships
 * 
 * Create a new companionship (same as import but single)
 */
export const POST: RequestHandler = async ({ request }) => {
	if (!checkAuth(request)) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const body = await request.json();
		const { status = 'pending', quarter, members = [], families: fams = [] } = body;

		const [newComp] = await db.insert(companionships).values({
			status,
			quarter: quarter || getCurrentQuarter()
		}).returning();

		// Add members
		for (let i = 0; i < members.length; i++) {
			const member = members[i];
			const memberData = typeof member === 'string' ? { name: member } : member;
			await db.insert(companionshipMembers).values({
				companionshipId: newComp.id,
				name: memberData.name,
				notes: memberData.notes || '',
				order: i
			});
		}

		// Add families
		for (let i = 0; i < fams.length; i++) {
			const family = fams[i];
			const familyData = typeof family === 'string' ? { name: family } : family;
			await db.insert(families).values({
				companionshipId: newComp.id,
				name: familyData.name,
				contactStatus: familyData.contactStatus || 'not_contacted',
				notes: familyData.notes || '',
				order: i
			});
		}

		return json({ success: true, id: newComp.id }, { status: 201 });

	} catch (err) {
		console.error('Error creating companionship:', err);
		return json({ error: 'Failed to create companionship', details: String(err) }, { status: 500 });
	}
};

function getCurrentQuarter(): string {
	const now = new Date();
	const quarter = Math.ceil((now.getMonth() + 1) / 3);
	return `${now.getFullYear()}-Q${quarter}`;
}
