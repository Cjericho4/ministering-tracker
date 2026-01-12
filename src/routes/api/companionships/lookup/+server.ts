import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { db } from '$lib/db';
import { companionships, companionshipMembers, families } from '$lib/db/schema';
import { eq, like, or } from 'drizzle-orm';
import type { RequestHandler } from './$types';

const API_KEY = env.API_KEY || '';

function checkAuth(request: Request): boolean {
	const authHeader = request.headers.get('Authorization');
	const token = authHeader?.replace('Bearer ', '');
	return !!(API_KEY && token === API_KEY);
}

/**
 * GET /api/companionships/lookup
 * 
 * Find companionships by member name(s). Useful for checking if a 
 * companionship already exists before importing.
 * 
 * Query params:
 *   - members: comma-separated list of member names to search for
 *   - quarter: optional quarter filter
 *   - exact: if "true", requires exact match (default: partial match)
 * 
 * Example: /api/companionships/lookup?members=John Smith,Jane Doe&quarter=2026-Q1
 * 
 * Returns companionships where ANY of the provided members match
 */
export const GET: RequestHandler = async ({ request, url }) => {
	if (!checkAuth(request)) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const membersParam = url.searchParams.get('members');
	const quarterFilter = url.searchParams.get('quarter');
	const exactMatch = url.searchParams.get('exact') === 'true';

	if (!membersParam) {
		return json({ error: 'members parameter is required' }, { status: 400 });
	}

	const memberNames = membersParam.split(',').map(n => n.trim()).filter(Boolean);

	if (memberNames.length === 0) {
		return json({ error: 'At least one member name is required' }, { status: 400 });
	}

	try {
		// Find matching members
		let matchingMembers;
		if (exactMatch) {
			// Exact match - build OR conditions for each name
			const conditions = memberNames.map(name => eq(companionshipMembers.name, name));
			matchingMembers = await db.select().from(companionshipMembers)
				.where(or(...conditions));
		} else {
			// Partial match - use LIKE for each name
			const conditions = memberNames.map(name => like(companionshipMembers.name, `%${name}%`));
			matchingMembers = await db.select().from(companionshipMembers)
				.where(or(...conditions));
		}

		// Get unique companionship IDs
		const compIds = [...new Set(matchingMembers.map(m => m.companionshipId))];

		if (compIds.length === 0) {
			return json({ companionships: [], matches: [] });
		}

		// Fetch full companionship data
		const results = [];
		for (const compId of compIds) {
			const [comp] = await db.select().from(companionships)
				.where(eq(companionships.id, compId));

			// Apply quarter filter
			if (quarterFilter && comp.quarter !== quarterFilter) {
				continue;
			}

			const members = await db.select().from(companionshipMembers)
				.where(eq(companionshipMembers.companionshipId, compId));
			const fams = await db.select().from(families)
				.where(eq(families.companionshipId, compId));

			results.push({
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
		}

		// Also return which search terms matched
		const matches = matchingMembers.map(m => ({
			searchedFor: memberNames.find(n => 
				exactMatch ? m.name === n : m.name.toLowerCase().includes(n.toLowerCase())
			),
			found: m.name,
			companionshipId: m.companionshipId
		}));

		return json({ 
			companionships: results, 
			matches,
			searchTerms: memberNames
		});

	} catch (err) {
		console.error('Error looking up companionships:', err);
		return json({ error: 'Lookup failed', details: String(err) }, { status: 500 });
	}
};
