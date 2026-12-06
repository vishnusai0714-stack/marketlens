-- CreateTable
CREATE TABLE "industries" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "industries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competitors" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "website" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "industry_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "competitors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "technologies" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "technologies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competitor_services" (
    "competitorId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "competitor_services_pkey" PRIMARY KEY ("competitorId","serviceId")
);

-- CreateTable
CREATE TABLE "competitor_technologies" (
    "competitorId" TEXT NOT NULL,
    "technologyId" TEXT NOT NULL,

    CONSTRAINT "competitor_technologies_pkey" PRIMARY KEY ("competitorId","technologyId")
);

-- CreateIndex
CREATE UNIQUE INDEX "industries_nameKey_key" ON "industries"("nameKey");

-- CreateIndex
CREATE UNIQUE INDEX "competitors_nameKey_key" ON "competitors"("nameKey");

-- CreateIndex
CREATE UNIQUE INDEX "competitors_website_key" ON "competitors"("website");

-- CreateIndex
CREATE INDEX "competitors_industry_id_idx" ON "competitors"("industry_id");

-- CreateIndex
CREATE INDEX "competitors_created_at_idx" ON "competitors"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "services_nameKey_key" ON "services"("nameKey");

-- CreateIndex
CREATE UNIQUE INDEX "technologies_nameKey_key" ON "technologies"("nameKey");

-- CreateIndex
CREATE INDEX "competitor_services_serviceId_idx" ON "competitor_services"("serviceId");

-- CreateIndex
CREATE INDEX "competitor_technologies_technologyId_idx" ON "competitor_technologies"("technologyId");

-- AddForeignKey
ALTER TABLE "competitors" ADD CONSTRAINT "competitors_industry_id_fkey" FOREIGN KEY ("industry_id") REFERENCES "industries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitor_services" ADD CONSTRAINT "competitor_services_competitorId_fkey" FOREIGN KEY ("competitorId") REFERENCES "competitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitor_services" ADD CONSTRAINT "competitor_services_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitor_technologies" ADD CONSTRAINT "competitor_technologies_competitorId_fkey" FOREIGN KEY ("competitorId") REFERENCES "competitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitor_technologies" ADD CONSTRAINT "competitor_technologies_technologyId_fkey" FOREIGN KEY ("technologyId") REFERENCES "technologies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
