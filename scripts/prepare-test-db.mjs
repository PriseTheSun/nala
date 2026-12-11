import { PrismaClient } from "@prisma/client";

const url = new URL(process.env.DATABASE_URL || "");
if (process.env.NALA_REGISTRATION_TESTS !== "1" || url.hostname !== "127.0.0.1" || !url.pathname.endsWith("_test"))
  throw new Error("Esta ferramenta exige um banco descartável _test em loopback.");
const db = new PrismaClient();
try {
  await db.$executeRawUnsafe("DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='nala_app') THEN CREATE ROLE nala_app LOGIN PASSWORD 'fixture-only'; END IF; END $$");
  await db.$executeRawUnsafe("REVOKE CREATE ON SCHEMA public FROM PUBLIC");
  await db.$executeRawUnsafe("GRANT USAGE ON SCHEMA public TO nala_app");
  await db.$executeRawUnsafe('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "User","Session","FinanceState","AuditLog","Conversation","ChatTurn","MonthlyAnalysis","RegistrationChallenge","RegistrationGrant","RegistrationSendLimit","RegistrationWatch","SharedLedger","SharedTransaction","AppNotification" TO nala_app');
} finally { await db.$disconnect(); }
