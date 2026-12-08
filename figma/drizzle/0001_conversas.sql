CREATE TABLE "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"guest_name" text,
	"guest_phone" text,
	"guest_token_hash" text,
	"channel" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "conversations_channel" CHECK ("conversations"."channel" in ('conta', 'whatsapp')),
	CONSTRAINT "conversations_identity" CHECK (("conversations"."channel" = 'conta' AND "conversations"."user_id" IS NOT NULL AND "conversations"."guest_name" IS NULL AND "conversations"."guest_phone" IS NULL AND "conversations"."guest_token_hash" IS NULL) OR ("conversations"."channel" = 'whatsapp' AND "conversations"."user_id" IS NULL AND "conversations"."guest_name" IS NOT NULL AND "conversations"."guest_phone" IS NOT NULL AND "conversations"."guest_token_hash" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "conversation_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"sender" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "conversation_messages_sender" CHECK ("conversation_messages"."sender" in ('cliente', 'loja')),
	CONSTRAINT "conversation_messages_body" CHECK (char_length(btrim("conversation_messages"."body")) > 0)
);
--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "conversations_user_unique" ON "conversations" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "conversations_guest_token_unique" ON "conversations" USING btree ("guest_token_hash");
