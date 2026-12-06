-- A partir daqui só entra quem confirmou o email.
-- Contas já aprovadas por um administrador continuam a poder entrar sem confirmar.
UPDATE "user" SET "email_verified" = true WHERE "approved" = true;
