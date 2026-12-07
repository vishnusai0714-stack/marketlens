-- CreateEnum
CREATE TYPE "TrendStatus" AS ENUM ('EMERGING', 'GROWING', 'STABLE', 'DECLINING');

-- CreateEnum
CREATE TYPE "TrendOrigin" AS ENUM ('HUMAN_RESEARCH', 'AI_GENERATED', 'IMPORTED');

-- CreateEnum
CREATE TYPE "OpportunityStatus" AS ENUM ('IDENTIFIED', 'UNDER_EVALUATION', 'VALIDATED', 'IN_PROGRESS', 'CAPTURED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PotentialLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateTable
CREATE TABLE "market_trends" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "industry_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" "TrendStatus" NOT NULL DEFAULT 'EMERGING',
    "origin" "TrendOrigin" NOT NULL DEFAULT 'HUMAN_RESEARCH',
    "confidence" "ConfidenceLevel" NOT NULL DEFAULT 'MEDIUM',
    "verification" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "source_url" TEXT,
    "source_title" TEXT,
    "first_observed" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_updated" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_trends_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trend_competitors" (
    "trend_id" TEXT NOT NULL,
    "competitor_id" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "trend_competitors_pkey" PRIMARY KEY ("trend_id","competitor_id")
);

-- CreateTable
CREATE TABLE "trend_observations" (
    "id" TEXT NOT NULL,
    "trend_id" TEXT NOT NULL,
    "observed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "TrendStatus" NOT NULL,
    "confidence" "ConfidenceLevel" NOT NULL,
    "notes" TEXT,
    "evidence_url" TEXT,
    "evidence_title" TEXT,

    CONSTRAINT "trend_observations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "opportunities" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "market_problem" TEXT NOT NULL,
    "proposed_opportunity" TEXT NOT NULL,
    "industry_id" TEXT NOT NULL,
    "status" "OpportunityStatus" NOT NULL DEFAULT 'IDENTIFIED',
    "confidence" "ConfidenceLevel" NOT NULL DEFAULT 'MEDIUM',
    "score" INTEGER NOT NULL DEFAULT 0,
    "score_breakdown" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "opportunity_competitors" (
    "opportunity_id" TEXT NOT NULL,
    "competitor_id" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "opportunity_competitors_pkey" PRIMARY KEY ("opportunity_id","competitor_id")
);

-- CreateTable
CREATE TABLE "opportunity_scores" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "market_demand" INTEGER NOT NULL,
    "competitive_intensity" INTEGER NOT NULL,
    "market_gap" INTEGER NOT NULL,
    "growth_potential" INTEGER NOT NULL,
    "evidence_confidence" INTEGER NOT NULL,
    "overall_score" INTEGER NOT NULL,
    "potential" "PotentialLevel" NOT NULL,
    "weights" JSONB,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "opportunity_scores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "market_trends_industry_id_idx" ON "market_trends"("industry_id");

-- CreateIndex
CREATE INDEX "market_trends_category_idx" ON "market_trends"("category");

-- CreateIndex
CREATE INDEX "market_trends_status_idx" ON "market_trends"("status");

-- CreateIndex
CREATE INDEX "market_trends_origin_idx" ON "market_trends"("origin");

-- CreateIndex
CREATE INDEX "market_trends_confidence_idx" ON "market_trends"("confidence");

-- CreateIndex
CREATE INDEX "market_trends_verification_idx" ON "market_trends"("verification");

-- CreateIndex
CREATE INDEX "market_trends_first_observed_idx" ON "market_trends"("first_observed");

-- CreateIndex
CREATE INDEX "trend_competitors_competitor_id_idx" ON "trend_competitors"("competitor_id");

-- CreateIndex
CREATE INDEX "trend_observations_trend_id_idx" ON "trend_observations"("trend_id");

-- CreateIndex
CREATE INDEX "trend_observations_observed_at_idx" ON "trend_observations"("observed_at");

-- CreateIndex
CREATE INDEX "opportunities_industry_id_idx" ON "opportunities"("industry_id");

-- CreateIndex
CREATE INDEX "opportunities_status_idx" ON "opportunities"("status");

-- CreateIndex
CREATE INDEX "opportunities_confidence_idx" ON "opportunities"("confidence");

-- CreateIndex
CREATE INDEX "opportunities_created_at_idx" ON "opportunities"("created_at");

-- CreateIndex
CREATE INDEX "opportunity_competitors_competitor_id_idx" ON "opportunity_competitors"("competitor_id");

-- CreateIndex
CREATE INDEX "opportunity_scores_opportunity_id_idx" ON "opportunity_scores"("opportunity_id");

-- CreateIndex
CREATE INDEX "opportunity_scores_calculated_at_idx" ON "opportunity_scores"("calculated_at");

-- AddForeignKey
ALTER TABLE "market_trends" ADD CONSTRAINT "market_trends_industry_id_fkey" FOREIGN KEY ("industry_id") REFERENCES "industries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trend_competitors" ADD CONSTRAINT "trend_competitors_trend_id_fkey" FOREIGN KEY ("trend_id") REFERENCES "market_trends"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trend_competitors" ADD CONSTRAINT "trend_competitors_competitor_id_fkey" FOREIGN KEY ("competitor_id") REFERENCES "competitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trend_observations" ADD CONSTRAINT "trend_observations_trend_id_fkey" FOREIGN KEY ("trend_id") REFERENCES "market_trends"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunities" ADD CONSTRAINT "opportunities_industry_id_fkey" FOREIGN KEY ("industry_id") REFERENCES "industries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity_competitors" ADD CONSTRAINT "opportunity_competitors_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity_competitors" ADD CONSTRAINT "opportunity_competitors_competitor_id_fkey" FOREIGN KEY ("competitor_id") REFERENCES "competitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity_scores" ADD CONSTRAINT "opportunity_scores_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
