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
 * GET /api/companionships/[id]
 * 
 * Get a single companionship with members and families
 */
export const GET: RequestHandler = async ({ request, params }) => {
	if (!checkAuth(request)) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const id = parseInt(params.id);
	if (isNaN(id)) {
		return json({ error: 'Invalid companionship ID' }, { status: 400 });
	}

	try {
		const [comp] = await db.select().from(companionships).where(eq(companionships.id, id));
		
		if (!comp) {
			return json({ error: 'Companionship not found' }, { status: 404 });
		}

		const members = await db.select().from(companionshipMembers)
			.where(eq(companionshipMembers.companionshipId, id));
		const fams = await db.select().from(families)
			.where(eq(families.companionshipId, id));

		return json({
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
		});

	} catch (err) {
		console.error('Error fetching companionship:', err);
		return json({ error: 'Failed to fetch companionship', details: String(err) }, { status: 500 });
	}
};

/**
 * PUT /api/companionships/[id]
 * 
 * Full update of a companionship. Replaces members and families.
 * 
 * Request body:
 * {
 *   "status": "pending",
 *   "quarter": "2026-Q1",
 *   "members": ["Name 1", "Name 2"] or [{ "name": "Name 1", "notes": "" }],
 *   "families": ["Family 1"] or [{ "name": "Family 1", "contactStatus": "not_contacted" }]
 * }
 */
export const PUT: RequestHandler = async ({ request, params }) => {
	if (!checkAuth(request)) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const id = parseInt(params.id);
	if (isNaN(id)) {
		return json({ error: 'Invalid companionship ID' }, { status: 400 });
	}

	try {
		// Check if exists
		const [existing] = await db.select().from(companionships).where(eq(companionships.id, id));
		if (!existing) {
			return json({ error: 'Companionship not found' }, { status: 404 });
		}

		const body = await request.json();
		const { status, quarter, members, families: fams } = body;

		// Update companionship
		const updateData: Record<string, unknown> = { updatedAt: new Date() };
		if (status !== undefined) updateData.status = status;
		if (quarter !== undefined) updateData.quarter = quarter;

		await db.update(companionships).set(updateData).where(eq(companionships.id, id));

		// Replace members if provided
		if (members !== undefined) {
			await db.delete(companionshipMembers).where(eq(companionshipMembers.companionshipId, id));
			for (let i = 0; i < members.length; i++) {
				const member = members[i];
				const memberData = typeof member === 'string' ? { name: member } : member;
				await db.insert(companionshipMembers).values({
					companionshipId: id,
					name: memberData.name,
					notes: memberData.notes || '',
					order: i
				});
			}
		}

		// Replace families if provided
		if (fams !== undefined) {
			await db.delete(families).where(eq(families.companionshipId, id));
			for (let i = 0; i < fams.length; i++) {
				const family = fams[i];
				const familyData = typeof family === 'string' ? { name: family } : family;
				await db.insert(families).values({
					companionshipId: id,
					name: familyData.name,
					contactStatus: familyData.contactStatus || 'not_contacted',
					notes: familyData.notes || '',
					starred: familyData.starred || false,
					actionTaken: familyData.actionTaken || false,
					actionNotes: familyData.actionNotes || '',
					order: i
				});
			}
		}

		return json({ success: true, id });

	} catch (err) {
		console.error('Error updating companionship:', err);
		return json({ error: 'Failed to update companionship', details: String(err) }, { status: 500 });
	}
};

/**
 * PATCH /api/companionships/[id]
 * 
 * Partial update - only update fields provided, don't touch members/families
 * unless explicitly provided.
 */
export const PATCH: RequestHandler = async ({ request, params }) => {
	if (!checkAuth(request)) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const id = parseInt(params.id);
	if (isNaN(id)) {
		return json({ error: 'Invalid companionship ID' }, { status: 400 });
	}

	try {
		const [existing] = await db.select().from(companionships).where(eq(companionships.id, id));
		if (!existing) {
			return json({ error: 'Companionship not found' }, { status: 404 });
		}

		const body = await request.json();
		const { status, quarter, scheduledAt, interviewedAt } = body;

		const updateData: Record<string, unknown> = { updatedAt: new Date() };
		if (status !== undefined) updateData.status = status;
		if (quarter !== undefined) updateData.quarter = quarter;
		if (scheduledAt !== undefined) updateData.scheduledAt = scheduledAt ? new Date(scheduledAt) : null;
		if (interviewedAt !== undefined) updateData.interviewedAt = interviewedAt ? new Date(interviewedAt) : null;

		await db.update(companionships).set(updateData).where(eq(companionships.id, id));

		return json({ success: true, id });

	} catch (err) {
		console.error('Error patching companionship:', err);
		return json({ error: 'Failed to patch companionship', details: String(err) }, { status: 500 });
	}
};

/**
 * DELETE /api/companionships/[id]
 * 
 * Delete a companionship and its members/families
 */
export const DELETE: RequestHandler = async ({ request, params }) => {
	if (!checkAuth(request)) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const id = parseInt(params.id);
	if (isNaN(id)) {
		return json({ error: 'Invalid companionship ID' }, { status: 400 });
	}

	try {
		const [existing] = await db.select().from(companionships).where(eq(companionships.id, id));
		if (!existing) {
			return json({ error: 'Companionship not found' }, { status: 404 });
		}

		// Cascade delete handles members and families
		await db.delete(companionships).where(eq(companionships.id, id));

		return json({ success: true, deleted: id });

	} catch (err) {
		console.error('Error deleting companionship:', err);
		return json({ error: 'Failed to delete companionship', details: String(err) }, { status: 500 });
	}
};
