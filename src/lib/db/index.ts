import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';

const DB_PATH = process.env.DB_PATH || './data/ministering.db';

// Ensure data directory exists
const dbDir = dirname(DB_PATH);
if (!existsSync(dbDir)) {
	mkdirSync(dbDir, { recursive: true });
}

const client = createClient({
	url: `file:${DB_PATH}`
});

export const db = drizzle(client, { schema });

// Initialize database with schema
export async function initDb() {
	await client.execute(`
		CREATE TABLE IF NOT EXISTS settings (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			key TEXT NOT NULL UNIQUE,
			value TEXT NOT NULL
		)
	`);

	await client.execute(`
		CREATE TABLE IF NOT EXISTS companionships (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'scheduled', 'interviewed', 'no_answer')),
			quarter TEXT NOT NULL,
			scheduled_at INTEGER,
			interviewed_at INTEGER,
			created_at INTEGER NOT NULL,
			updated_at INTEGER NOT NULL
		)
	`);

	// Migration: add scheduled_at column if it doesn't exist
	try {
		await client.execute(`ALTER TABLE companionships ADD COLUMN scheduled_at INTEGER`);
	} catch (e) {
		// Column already exists, ignore
	}

	await client.execute(`
		CREATE TABLE IF NOT EXISTS companionship_members (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			companionship_id INTEGER NOT NULL REFERENCES companionships(id) ON DELETE CASCADE,
			name TEXT NOT NULL,
			notes TEXT DEFAULT '',
			"order" INTEGER NOT NULL DEFAULT 0
		)
	`);

	await client.execute(`
		CREATE TABLE IF NOT EXISTS families (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			companionship_id INTEGER NOT NULL REFERENCES companionships(id) ON DELETE CASCADE,
			name TEXT NOT NULL,
			contact_status TEXT NOT NULL DEFAULT 'not_contacted' CHECK(contact_status IN ('contacted', 'unable_to_contact', 'not_contacted', 'no_contact')),
			notes TEXT DEFAULT '',
			starred INTEGER NOT NULL DEFAULT 0,
			action_taken INTEGER NOT NULL DEFAULT 0,
			action_notes TEXT DEFAULT '',
			action_taken_at INTEGER,
			"order" INTEGER NOT NULL DEFAULT 0
		)
	`);

	// Migrations for starred/action fields
	try {
		await client.execute(`ALTER TABLE families ADD COLUMN starred INTEGER NOT NULL DEFAULT 0`);
	} catch (e) { /* already exists */ }
	try {
		await client.execute(`ALTER TABLE families ADD COLUMN action_taken INTEGER NOT NULL DEFAULT 0`);
	} catch (e) { /* already exists */ }
	try {
		await client.execute(`ALTER TABLE families ADD COLUMN action_notes TEXT DEFAULT ''`);
	} catch (e) { /* already exists */ }
	try {
		await client.execute(`ALTER TABLE families ADD COLUMN action_taken_at INTEGER`);
	} catch (e) { /* already exists */ }

	// Migration: update old contact_status values to new ones
	try {
		await client.execute(`UPDATE families SET contact_status = 'contacted' WHERE contact_status = 'visited'`);
		await client.execute(`UPDATE families SET contact_status = 'unable_to_contact' WHERE contact_status = 'unable_to_contact'`);
		await client.execute(`UPDATE families SET contact_status = 'no_contact' WHERE contact_status = 'no_visit'`);
	} catch (e) { /* ignore */ }

	// SQLite doesn't allow altering CHECK constraints, so we need to recreate the table
	// For now, just remove the constraint by recreating
	try {
		await client.execute(`
			CREATE TABLE IF NOT EXISTS families_new (
				id INTEGER PRIMARY KEY AUTOINCREMENT,
				companionship_id INTEGER NOT NULL REFERENCES companionships(id) ON DELETE CASCADE,
				name TEXT NOT NULL,
				contact_status TEXT NOT NULL DEFAULT 'not_contacted',
				notes TEXT DEFAULT '',
				starred INTEGER NOT NULL DEFAULT 0,
				action_taken INTEGER NOT NULL DEFAULT 0,
				action_notes TEXT DEFAULT '',
				action_taken_at INTEGER,
				"order" INTEGER NOT NULL DEFAULT 0
			)
		`);
		await client.execute(`INSERT OR IGNORE INTO families_new SELECT * FROM families`);
		await client.execute(`DROP TABLE IF EXISTS families_old`);
		await client.execute(`ALTER TABLE families RENAME TO families_old`);
		await client.execute(`ALTER TABLE families_new RENAME TO families`);
		await client.execute(`DROP TABLE IF EXISTS families_old`);
	} catch (e) { /* migration may have already run */ }

	await client.execute(`
		CREATE TABLE IF NOT EXISTS archived_quarters (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			quarter TEXT NOT NULL,
			data TEXT NOT NULL,
			archived_at INTEGER NOT NULL
		)
	`);
}
