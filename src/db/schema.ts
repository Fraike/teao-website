import { sqliteTable, integer, text, index } from "drizzle-orm/sqlite-core";

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  image: text("image").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  model: text("model").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull().references(() => categories.slug),
  subType: text("sub_type"),
  series: text("series"),
  variant: text("variant"),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  features: text("features").notNull().default("[]"),
  image: text("image").notNull(),
  images: text("images").notNull().default("[]"),
  techParams: text("tech_params"),
  specifications: text("specifications").notNull().default("{}"),
  torque: text("torque"),
  forceRange: text("force_range"),
  hardTorque: text("hard_torque"),
  hardForce: text("hard_force"),
  soundType: text("sound_type"),
  durability: text("durability"),
  materials: text("materials").default("[]"),
  characteristics: text("characteristics").default("[]"),
  dimensionDrawing: text("dimension_drawing"),
  performanceCharts: text("performance_charts"),
  variants: text("variants"),
  bufferDirection: text("buffer_direction"),
  assemblyMethod: text("assembly_method"),
  applications: text("applications").notNull().default("[]"),
  applicationScenarios: text("application_scenarios").default("[]"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  tags: text("tags").default("[]"),
  status: text("status").default("active"),
  isActive: integer("is_active").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const news = sqliteTable("news", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  seoTitle: text("seo_title"),
  keywords: text("keywords"),
  summary: text("summary").notNull(),
  content: text("content").notNull(),
  image: text("image").notNull(),
  category: text("category").notNull(),
  articleType: text("article_type").notNull().default("article"),
  relatedProducts: text("related_products").notNull().default("[]"),
  isPublished: integer("is_published").notNull().default(0),
  publishedAt: text("published_at").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const productTranslations = sqliteTable("product_translations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  productId: integer("product_id").notNull().references(() => products.id),
  locale: text("locale").notNull(),
  name: text("name").notNull(),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  features: text("features").notNull().default("[]"),
  applications: text("applications").notNull().default("[]"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  tags: text("tags").default("[]"),
  translationStatus: text("translation_status").notNull().default("pending"),
  sourceHash: text("source_hash"),
  errorMessage: text("error_message"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const newsTranslations = sqliteTable("news_translations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  newsId: integer("news_id").notNull().references(() => news.id),
  locale: text("locale").notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  content: text("content").notNull(),
  seoTitle: text("seo_title"),
  keywords: text("keywords"),
  translationStatus: text("translation_status").notNull().default("pending"),
  sourceHash: text("source_hash"),
  errorMessage: text("error_message"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const staticTranslations = sqliteTable("static_translations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  locale: text("locale").notNull(),
  namespace: text("namespace").notNull(),
  key: text("key").notNull(),
  value: text("value").notNull(),
  translationStatus: text("translation_status").notNull().default("translated"),
  sourceHash: text("source_hash"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const admins = sqliteTable("admins", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const analyticsEvents = sqliteTable("analytics_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  event: text("event").notNull(),
  page: text("page").notNull(),
  targetType: text("target_type"),
  targetId: text("target_id"),
  source: text("source"),
  metadata: text("metadata"),
  sessionId: text("session_id").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const contactInquiries = sqliteTable("contact_inquiries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  company: text("company"),
  email: text("email").notNull(),
  phone: text("phone"),
  country: text("country"),
  productInterest: text("product_interest"),
  annualVolume: text("annual_volume"),
  message: text("message").notNull(),
  submissionKey: text("submission_key").unique(),
  attribution: text("attribution"),
  quality: text("quality", { enum: ["pending", "valid", "spam"] }).notNull().default("pending"),
  status: text("status", { enum: ["pending", "following_up", "replied", "closed"] }).notNull().default("pending"),
  firstHumanReplyAt: integer("first_human_reply_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const inquiryDrafts = sqliteTable("inquiry_drafts", {
  inquiryId: integer("inquiry_id").primaryKey().references(() => contactInquiries.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  sources: text("sources").notNull().default("[]"),
  version: text("version").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const inquiryMailJobs = sqliteTable("inquiry_mail_jobs", {
  id: text("id").primaryKey(),
  inquiryId: integer("inquiry_id").notNull().references(() => contactInquiries.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["notification", "acknowledgment", "reply"] }).notNull(),
  status: text("status", { enum: ["pending", "processing", "accepted", "delivered", "bounced", "failed"] }).notNull().default("pending"),
  payload: text("payload").notNull(),
  approvedBy: text("approved_by"),
  providerId: text("provider_id").unique(),
  providerEventAt: integer("provider_event_at", { mode: "timestamp_ms" }),
  attempts: integer("attempts").notNull().default(0),
  firstAttemptAt: integer("first_attempt_at", { mode: "timestamp" }),
  nextAttemptAt: integer("next_attempt_at", { mode: "timestamp" }).notNull(),
  leaseUntil: integer("lease_until", { mode: "timestamp" }),
  sentAt: integer("sent_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  lastError: text("last_error"),
}, (table) => [
  index("inquiry_mail_jobs_schedule").on(table.status, table.nextAttemptAt),
  index("inquiry_mail_jobs_inquiry").on(table.inquiryId),
]);

export const inquiryWecomJobs = sqliteTable("inquiry_wecom_jobs", {
  id: text("id").primaryKey(),
  inquiryId: integer("inquiry_id").notNull().unique().references(() => contactInquiries.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["pending", "processing", "sent", "failed"] }).notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  nextAttemptAt: integer("next_attempt_at", { mode: "timestamp" }).notNull(),
  leaseUntil: integer("lease_until", { mode: "timestamp" }),
  sentAt: integer("sent_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  lastError: text("last_error"),
}, (table) => [
  index("inquiry_wecom_jobs_schedule").on(table.status, table.nextAttemptAt),
]);
