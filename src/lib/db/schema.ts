import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// Settings table for password and current quarter
export const settings = sqliteTable('settings', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	key: text('key').notNull().unique(),
	value: text('value').notNull()
});

// Companionships
export const companionships = sqliteTable('companionships', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	status: text('status', { enum: ['pending', 'scheduled', 'interviewed', 'no_answer'] }).notNull().default('pending'),
	quarter: text('quarter').notNull(), // e.g., "2026-Q1"
	scheduledAt: integer('scheduled_at', { mode: 'timestamp' }),
	interviewedAt: integer('interviewed_at', { mode: 'timestamp' }),
	createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
	updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date())
});

// Members of a companionship
export const companionshipMembers = sqliteTable('companionship_members', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	companionshipId: integer('companionship_id').notNull().references(() => companionships.id, { onDelete: 'cascade' }),
	name: text('name').notNull(),
	notes: text('notes').default(''),
	order: integer('order').notNull().default(0)
});

// Families being ministered to
export const families = sqliteTable('families', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	companionshipId: integer('companionship_id').notNull().references(() => companionships.id, { onDelete: 'cascade' }),
	name: text('name').notNull(),
	contactStatus: text('contact_status', { enum: ['contacted', 'unable_to_contact', 'not_contacted', 'no_contact'] }).notNull().default('not_contacted'),
	notes: text('notes').default(''),
	starred: integer('starred', { mode: 'boolean' }).notNull().default(false),
	actionTaken: integer('action_taken', { mode: 'boolean' }).notNull().default(false),
	actionNotes: text('action_notes').default(''),
	actionTakenAt: integer('action_taken_at', { mode: 'timestamp' }),
	order: integer('order').notNull().default(0)
});

// Archived quarters
export const archivedQuarters = sqliteTable('archived_quarters', {
	id: integer('id').primaryKey({ autoIncrement: true }),
	quarter: text('quarter').notNull(),
	data: text('data').notNull(), // JSON snapshot
	archivedAt: integer('archived_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date())
});

// Types for use in the app
export type Companionship = typeof companionships.$inferSelect;
export type NewCompanionship = typeof companionships.$inferInsert;
export type CompanionshipMember = typeof companionshipMembers.$inferSelect;
export type Family = typeof families.$inferSelect;
export type ContactStatus = 'contacted' | 'unable_to_contact' | 'not_contacted' | 'no_contact';
export type CompanionshipStatus = 'pending' | 'scheduled' | 'interviewed' | 'no_answer';
