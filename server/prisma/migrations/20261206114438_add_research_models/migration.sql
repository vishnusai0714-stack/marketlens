-- CreateEnum
CREATE TYPE "ResearchCategory" AS ENUM ('BUSINESS_STRATEGY', 'PRICING', 'PRODUCTS', 'MARKETING', 'TECHNOLOGY', 'CUSTOMER_EXPERIENCE', 'MARKET_POSITION', 'GENERAL_RESEARCH');

-- CreateEnum
CREATE TYPE "ConfidenceLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'VERIFIED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "ResearchOrigin" AS ENUM ('HUMAN_RESEARCH', 'AI_GENERATED', 'IMPORTED');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('NOTE_CREATED', 'NOTE_UPDATED', 'NOTE_DELETED', 'EVIDENCE_ADDED', 'EVIDENCE_UPDATED', 'EVIDENCE_REMOVED', 'ATTACHMENT_ADDED', 'ATTACHMENT_REMOVED', 'VERIFICATION_CHANGED', 'CONFIDENCE_CHANGED');

-- CreateTable
CREATE TABLE "research_notes" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "ResearchCategory" NOT NULL,
    "confidence" "ConfidenceLevel" NOT NULL DEFAULT 'MEDIUM',
    "verification" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "origin" "ResearchOrigin" NOT NULL DEFAULT 'HUMAN_RESEARCH',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "competitor_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "research_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "research_evidence" (
    "id" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "source_title" TEXT NOT NULL,
    "source_excerpt" TEXT,
    "competitor_id" TEXT NOT NULL,
    "note_id" TEXT,
    "collected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "research_evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "research_attachments" (
    "id" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "note_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "research_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "research_activities" (
    "id" TEXT NOT NULL,
    "type" "ActivityType" NOT NULL,
    "description" TEXT NOT NULL,
    "note_id" TEXT,
    "evidence_id" TEXT,
    "attachment_id" TEXT,
    "competitor_id" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "research_activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "research_notes_competitor_id_idx" ON "research_notes"("competitor_id");

-- CreateIndex
CREATE INDEX "research_notes_category_idx" ON "research_notes"("category");

-- CreateIndex
CREATE INDEX "research_notes_confidence_idx" ON "research_notes"("confidence");

-- CreateIndex
CREATE INDEX "research_notes_verification_idx" ON "research_notes"("verification");

-- CreateIndex
CREATE INDEX "research_notes_origin_idx" ON "research_notes"("origin");

-- CreateIndex
CREATE INDEX "research_notes_created_at_idx" ON "research_notes"("created_at");

-- CreateIndex
CREATE INDEX "research_evidence_competitor_id_idx" ON "research_evidence"("competitor_id");

-- CreateIndex
CREATE INDEX "research_evidence_note_id_idx" ON "research_evidence"("note_id");

-- CreateIndex
CREATE INDEX "research_evidence_collected_at_idx" ON "research_evidence"("collected_at");

-- CreateIndex
CREATE UNIQUE INDEX "research_evidence_competitor_id_source_url_key" ON "research_evidence"("competitor_id", "source_url");

-- CreateIndex
CREATE INDEX "research_attachments_note_id_idx" ON "research_attachments"("note_id");

-- CreateIndex
CREATE INDEX "research_activities_competitor_id_idx" ON "research_activities"("competitor_id");

-- CreateIndex
CREATE INDEX "research_activities_note_id_idx" ON "research_activities"("note_id");

-- CreateIndex
CREATE INDEX "research_activities_evidence_id_idx" ON "research_activities"("evidence_id");

-- CreateIndex
CREATE INDEX "research_activities_attachment_id_idx" ON "research_activities"("attachment_id");

-- CreateIndex
CREATE INDEX "research_activities_created_at_idx" ON "research_activities"("created_at");

-- AddForeignKey
ALTER TABLE "research_notes" ADD CONSTRAINT "research_notes_competitor_id_fkey" FOREIGN KEY ("competitor_id") REFERENCES "competitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_evidence" ADD CONSTRAINT "research_evidence_competitor_id_fkey" FOREIGN KEY ("competitor_id") REFERENCES "competitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_evidence" ADD CONSTRAINT "research_evidence_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "research_notes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_attachments" ADD CONSTRAINT "research_attachments_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "research_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_activities" ADD CONSTRAINT "research_activities_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "research_notes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_activities" ADD CONSTRAINT "research_activities_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "research_evidence"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_activities" ADD CONSTRAINT "research_activities_attachment_id_fkey" FOREIGN KEY ("attachment_id") REFERENCES "research_attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_activities" ADD CONSTRAINT "research_activities_competitor_id_fkey" FOREIGN KEY ("competitor_id") REFERENCES "competitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
