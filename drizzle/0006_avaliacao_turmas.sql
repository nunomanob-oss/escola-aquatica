-- Avaliação de turmas: turmas (alunos + critérios) e avaliações preenchidas.
-- Cada registo pertence a um professor; apagar a conta apaga as suas turmas.
CREATE TABLE IF NOT EXISTS "class_group" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"level_id" text,
	"season" text,
	"criteria_title" text,
	"students" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"criteria" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_by_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "class_group_owner_idx" ON "class_group" USING btree ("created_by_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "class_assessment" (
	"id" text PRIMARY KEY NOT NULL,
	"class_group_id" text NOT NULL REFERENCES "class_group"("id") ON DELETE cascade,
	"title" text NOT NULL,
	"date" date,
	"scores" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"notes" text,
	"created_by_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "class_assessment_group_idx" ON "class_assessment" USING btree ("class_group_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "class_assessment_owner_idx" ON "class_assessment" USING btree ("created_by_id");
