import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const INITIAL_ADMIN_EMAIL = 'haisah.rudi@gmail.com';

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid));
    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email,
          name: name || existing[0].name,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    const totalCountResult = await db.select({ total: count() }).from(users);
    const totalUsers = Number(totalCountResult[0]?.total ?? 0);
    const defaultRole =
      totalUsers === 0 || email.toLowerCase() === INITIAL_ADMIN_EMAIL
        ? 'admin'
        : 'operator';

    const displayName =
      name && name.trim().length > 0
        ? name.trim()
        : email.split('@')[0] || 'Pengurus RT';

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email,
        name: displayName,
        role: defaultRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          name: displayName,
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Failed to sync user in database:', error);
    throw new Error('Gagal menyinkronkan data pengguna.', { cause: error });
  }
}

export async function listUsers() {
  try {
    return await db.select().from(users);
  } catch (error) {
    console.error('Failed to fetch users:', error);
    throw new Error('Gagal memuat daftar pengguna.', { cause: error });
  }
}

export async function updateUserRole(userId: number, role: string) {
  try {
    const updated = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Failed to update user role:', error);
    throw new Error('Gagal memperbarui hak akses pengguna.', { cause: error });
  }
}
