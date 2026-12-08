import { asc, eq, inArray } from 'drizzle-orm'
import { getDb } from '../db/client'
import { catalogItems } from './catalogo'
import { services } from '../db/schema'

export async function ensureCatalogServices() {
  const db = getDb()
  for (const item of catalogItems) {
    await db
      .insert(services)
      .values({
        name: item.name,
        durationMinutes: item.durationMinutes,
        catalogKey: item.key,
        active: true,
      })
      .onConflictDoNothing({ target: services.catalogKey })
    await db
      .update(services)
      .set({ name: item.name, durationMinutes: item.durationMinutes, active: true })
      .where(eq(services.catalogKey, item.key))
  }
  await db
    .update(services)
    .set({ active: false })
    .where(inArray(services.name, ['Banho, porte pequeno', 'Banho dermatológico', 'Banho, porte grande', 'Banho e tosa']))
}

export async function listActiveServices() {
  await ensureCatalogServices()
  return getDb()
    .select({
      id: services.id,
      name: services.name,
      durationMinutes: services.durationMinutes,
      catalogKey: services.catalogKey,
    })
    .from(services)
    .where(eq(services.active, true))
    .orderBy(asc(services.name))
}
