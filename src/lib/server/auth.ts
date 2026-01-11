import bcrypt from 'bcryptjs';
import { db } from '$lib/db';
import { settings } from '$lib/db/schema';
import { eq } from 'drizzle-orm';

const SALT_ROUNDS = 10;

export async function getPasswordHash(): Promise<string | null> {
	const result = await db.select().from(settings).where(eq(settings.key, 'password_hash')).get();
	return result?.value || null;
}

export async function setPassword(password: string): Promise<void> {
	const hash = await bcrypt.hash(password, SALT_ROUNDS);
	
	const existing = await getPasswordHash();
	if (existing) {
		await db.update(settings).set({ value: hash }).where(eq(settings.key, 'password_hash'));
	} else {
		await db.insert(settings).values({ key: 'password_hash', value: hash });
	}
}

export async function verifyPassword(password: string): Promise<boolean> {
	const hash = await getPasswordHash();
	if (!hash) return false;
	return bcrypt.compare(password, hash);
}

export async function isPasswordSet(): Promise<boolean> {
	const hash = await getPasswordHash();
	return hash !== null;
}

// Quarter helpers
export function getCurrentQuarter(): string {
	const now = new Date();
	const quarter = Math.ceil((now.getMonth() + 1) / 3);
	return `${now.getFullYear()}-Q${quarter}`;
}

export async function getActiveQuarter(): Promise<string> {
	const result = await db.select().from(settings).where(eq(settings.key, 'active_quarter')).get();
	return result?.value || getCurrentQuarter();
}

export async function setActiveQuarter(quarter: string): Promise<void> {
	const existing = await db.select().from(settings).where(eq(settings.key, 'active_quarter')).get();
	if (existing) {
		await db.update(settings).set({ value: quarter }).where(eq(settings.key, 'active_quarter'));
	} else {
		await db.insert(settings).values({ key: 'active_quarter', value: quarter });
	}
}
