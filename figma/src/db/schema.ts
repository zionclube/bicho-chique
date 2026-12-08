import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  customType,
  integer,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return 'bytea'
  },
})

export const userRole = pgEnum('user_role', ['client', 'admin'])
export const petSize = pgEnum('pet_size', ['micro', 'pequeno', 'medio', 'grande', 'xg'])
export const appointmentStatus = pgEnum('appointment_status', [
  'marcado',
  'confirmado',
  'cancelado',
])

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    role: userRole('role').notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone'),
    cpfCiphertext: text('cpf_ciphertext'),
    cpfHmac: text('cpf_hmac'),
    address: text('address'),
    passwordHash: text('password_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('users_email_unique').on(table.email),
    uniqueIndex('users_cpf_hmac_unique').on(table.cpfHmac),
    check(
      'users_client_has_required_fields',
      sql`${table.role} <> 'client' OR (${table.phone} IS NOT NULL AND ${table.cpfHmac} IS NOT NULL AND ${table.cpfCiphertext} IS NOT NULL AND ${table.address} IS NOT NULL)`,
    ),
  ],
)

export const pets = pgTable('pets', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id')
    .notNull()
    .references(() => users.id),
  name: text('name').notNull(),
  species: text('species').notNull(),
  breed: text('breed').notNull(),
  size: petSize('size').notNull(),
  coat: text('coat'),
  photoMime: text('photo_mime'),
  photoBytes: bytea('photo_bytes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const services = pgTable(
  'services',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    catalogKey: text('catalog_key'),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('services_name_unique').on(table.name),
    uniqueIndex('services_catalog_key_unique').on(table.catalogKey),
    check('services_duration_positive', sql`${table.durationMinutes} > 0`),
  ],
)

export const shopSettings = pgTable(
  'shop_settings',
  {
    id: integer('id').primaryKey().default(1),
    capacity: integer('capacity').notNull().default(1),
    bufferMinutes: integer('buffer_minutes').notNull().default(0),
  },
  (table) => [
    check('shop_settings_singleton', sql`${table.id} = 1`),
    check('shop_settings_capacity_positive', sql`${table.capacity} >= 1`),
    check('shop_settings_buffer_non_negative', sql`${table.bufferMinutes} >= 0`),
  ],
)

export const openingHours = pgTable(
  'opening_hours',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    weekday: integer('weekday').notNull(),
    startsAt: time('starts_at').notNull(),
    endsAt: time('ends_at').notNull(),
  },
  (table) => [
    check('opening_hours_weekday', sql`${table.weekday} BETWEEN 1 AND 7`),
    check('opening_hours_order', sql`${table.startsAt} < ${table.endsAt}`),
  ],
)

export const blockedIntervals = pgTable(
  'blocked_intervals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('blocked_intervals_order', sql`${table.startsAt} < ${table.endsAt}`)],
)

export const appointments = pgTable(
  'appointments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .notNull()
      .references(() => users.id),
    petId: uuid('pet_id')
      .notNull()
      .references(() => pets.id),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    status: appointmentStatus('status').notNull().default('marcado'),
    priceCents: integer('price_cents'),
    priceDetail: text('price_detail'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('appointments_order', sql`${table.startsAt} < ${table.endsAt}`)],
)

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('sessions_token_hash_unique').on(table.tokenHash)],
)

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    guestName: text('guest_name'),
    guestPhone: text('guest_phone'),
    guestTokenHash: text('guest_token_hash'),
    channel: text('channel').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('conversations_user_unique').on(table.userId),
    uniqueIndex('conversations_guest_token_unique').on(table.guestTokenHash),
    check('conversations_channel', sql`${table.channel} in ('conta', 'whatsapp')`),
    check(
      'conversations_identity',
      sql`(${table.channel} = 'conta' AND ${table.userId} IS NOT NULL AND ${table.guestName} IS NULL AND ${table.guestPhone} IS NULL AND ${table.guestTokenHash} IS NULL) OR (${table.channel} = 'whatsapp' AND ${table.userId} IS NULL AND ${table.guestName} IS NOT NULL AND ${table.guestPhone} IS NOT NULL AND ${table.guestTokenHash} IS NOT NULL)`,
    ),
  ],
)

export const conversationMessages = pgTable(
  'conversation_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    sender: text('sender').notNull(),
    body: text('body').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('conversation_messages_sender', sql`${table.sender} in ('cliente', 'loja')`),
    check('conversation_messages_body', sql`char_length(btrim(${table.body})) > 0`),
  ],
)

export const shopProducts = pgTable(
  'shop_products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    category: text('category').notNull(),
    priceCents: integer('price_cents').notNull(),
    measure: text('measure').notNull(),
    summary: text('summary').notNull(),
    description: text('description').notNull(),
    usedInShop: boolean('used_in_shop').notNull().default(false),
    shopUse: text('shop_use'),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('shop_products_slug_unique').on(table.slug),
    check(
      'shop_products_category',
      sql`${table.category} in ('banho', 'brinquedo', 'comestivel', 'acessorio', 'higiene')`,
    ),
    check('shop_products_price', sql`${table.priceCents} > 0`),
    check('shop_products_used', sql`${table.usedInShop} = false OR ${table.shopUse} IS NOT NULL`),
  ],
)

export const shopProductImages = pgTable(
  'shop_product_images',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => shopProducts.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    mime: text('mime').notNull(),
    bytes: bytea('bytes').notNull(),
    isCard: boolean('is_card').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('shop_product_images_mime', sql`${table.mime} in ('image/jpeg', 'image/png', 'image/webp')`),
    check('shop_product_images_position', sql`${table.position} >= 0`),
  ],
)

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('password_reset_tokens_token_hash_unique').on(table.tokenHash)],
)
