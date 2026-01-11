import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { db } from '$lib/db';
import { companionships, companionshipMembers, families } from '$lib/db/schema';
import type { RequestHandler } from './$types';

const API_KEY = env.API_KEY || '';

/**
 * POST /api/import
 * 
 * Requires header: Authorization: Bearer <API_KEY>
 * 
 * Bulk import companionships with members and families.
 * 
 * Request body:
 * {
 *   "companionships": [
 *     {
 *       "members": ["Elder Smith", "Elder Jones"],
 *       "families": ["Johnson Family", "Williams Family"]
 *     }
 *   ]
 * }
 * 
 * Or with more detail:
 * {
 *   "companionships": [
 *     {
 *       "status": "pending",
 *       "members": [
 *         { "name": "Elder Smith", "notes": "EQP" },
 *         { "name": "Elder Jones" }
 *       ],
 *       "families": [
 *         { "name": "Johnson Family", "contactStatus": "contacted", "notes": "Active" },
 *         { "name": "Williams Family" }
 *       ]
 *     }
 *   ],
 *   "clearExisting": false
 * }
 */
export const POST: RequestHandler = async ({ request }) => {
	// Check API key
	const authHeader = request.headers.get('Authorization');
	const token = authHeader?.replace('Bearer ', '');
	
	if (!API_KEY || token !== API_KEY) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const body = await request.json();
		const { companionships: comps, clearExisting = false } = body;

		if (!Array.isArray(comps)) {
			return json({ error: 'companionships must be an array' }, { status: 400 });
		}

		// Optionally clear existing data
		if (clearExisting) {
			await db.delete(families);
			await db.delete(companionshipMembers);
			await db.delete(companionships);
		}

		const results = {
			companionships: 0,
			members: 0,
			families: 0
		};

		for (const comp of comps) {
			// Create companionship
			const [newComp] = await db.insert(companionships).values({
				status: comp.status || 'pending',
				quarter: comp.quarter || getCurrentQuarter()
			}).returning();

			results.companionships++;

			// Add members
			const members = comp.members || [];
			for (let i = 0; i < members.length; i++) {
				const member = members[i];
				const memberData = typeof member === 'string' 
					? { name: member } 
					: member;

				await db.insert(companionshipMembers).values({
					companionshipId: newComp.id,
					name: memberData.name,
					notes: memberData.notes || '',
					order: i
				});
				results.members++;
			}

			// Add families
			const fams = comp.families || [];
			for (let i = 0; i < fams.length; i++) {
				const family = fams[i];
				const familyData = typeof family === 'string'
					? { name: family }
					: family;

				await db.insert(families).values({
					companionshipId: newComp.id,
					name: familyData.name,
					contactStatus: familyData.contactStatus || 'not_contacted',
					notes: familyData.notes || '',
					order: i
				});
				results.families++;
			}
		}

		return json({ 
			success: true, 
			imported: results 
		});

	} catch (err) {
		console.error('Import error:', err);
		return json({ error: 'Import failed', details: String(err) }, { status: 500 });
	}
};

function getCurrentQuarter(): string {
	const now = new Date();
	const quarter = Math.ceil((now.getMonth() + 1) / 3);
	return `${now.getFullYear()}-Q${quarter}`;
}
