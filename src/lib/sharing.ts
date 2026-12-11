import { z } from "zod";
import { transactionSchema } from "./model";
export const sharedEntrySchema = transactionSchema.pick({ description: true, amount: true, date: true, category: true, status: true, paidDate: true })
  .extend({ kind: z.enum(["income", "expense"]) }).strict();
export type SharedEntryInput = z.infer<typeof sharedEntrySchema>;
export type SharedMember = { id: string; name: string; avatar?: string };
export type SharedLedgerView = { id: string; name: string; ownerId: string; recipientId: string | null; invitedEmail: string; status: string; expiresAt: string; createdAt: string; members: SharedMember[] };
export type SharedEntry = { id: string; creatorId: string; revision: number; sourceTransactionId: string | null; data: SharedEntryInput };
export type AppNotice = { id: string; title: string; detail: string; route: string; readAt: string | null; createdAt: string };
