-- Definições da app guardadas pelo admin (ex.: configuração do "Guardar no Drive").
CREATE TABLE IF NOT EXISTS "app_setting" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"updated_by_id" text REFERENCES "user"("id") ON DELETE set null,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
