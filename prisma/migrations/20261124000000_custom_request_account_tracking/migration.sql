-- Existing guest requests remain unassigned; no request data is deleted.
ALTER TYPE "CustomRequestStatus" ADD VALUE IF NOT EXISTS 'CLARIFICATION';
ALTER TYPE "CustomRequestStatus" ADD VALUE IF NOT EXISTS 'READY';
ALTER TABLE "CustomModelRequest"
  ADD COLUMN "userId" TEXT,
  ADD COLUMN "guestClaimTokenHash" TEXT;

CREATE UNIQUE INDEX "CustomModelRequest_guestClaimTokenHash_key"
  ON "CustomModelRequest"("guestClaimTokenHash");
CREATE INDEX "CustomModelRequest_userId_createdAt_idx"
  ON "CustomModelRequest"("userId", "createdAt");
ALTER TABLE "CustomModelRequest"
  ADD CONSTRAINT "CustomModelRequest_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
