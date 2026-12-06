ALTER TABLE "user" ADD COLUMN "approved" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Contas já existentes continuam a poder entrar.
UPDATE "user" SET "approved" = true;