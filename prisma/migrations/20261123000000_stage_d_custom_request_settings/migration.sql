-- Additive migration: existing custom requests remain valid with NULL settings.
CREATE TYPE "PreliminaryEstimateStatus" AS ENUM ('UNCONFIRMED');
ALTER TABLE "CustomModelRequest"
  ADD COLUMN "fileStorageKey" TEXT,
  ADD COLUMN "infillPercent" INTEGER,
  ADD COLUMN "scalePercent" INTEGER,
  ADD COLUMN "preliminaryEstimateRub" DECIMAL(10,2),
  ADD COLUMN "preliminaryEstimateStatus" "PreliminaryEstimateStatus";

ALTER TABLE "CustomModelRequest"
  ADD CONSTRAINT "CustomModelRequest_infillPercent_check"
    CHECK ("infillPercent" IS NULL OR "infillPercent" IN (10, 20, 50, 100)),
  ADD CONSTRAINT "CustomModelRequest_scalePercent_check"
    CHECK ("scalePercent" IS NULL OR "scalePercent" BETWEEN 50 AND 200),
  ADD CONSTRAINT "CustomModelRequest_preliminaryEstimateRub_check"
    CHECK ("preliminaryEstimateRub" IS NULL OR "preliminaryEstimateRub" >= 0),
  ADD CONSTRAINT "CustomModelRequest_preliminaryEstimateStatus_check"
    CHECK (("preliminaryEstimateRub" IS NULL AND "preliminaryEstimateStatus" IS NULL)
      OR ("preliminaryEstimateRub" IS NOT NULL AND "preliminaryEstimateStatus" = 'UNCONFIRMED'));
