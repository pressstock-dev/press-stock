-- CreateTable
CREATE TABLE "StockItem" (
    "id" UUID NOT NULL,
    "reference" VARCHAR(64) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "category" VARCHAR(80),
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "coverUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" UUID NOT NULL,
    "updatedAt" TIMESTAMP(3),
    "updatedById" UUID,
    "archivedAt" TIMESTAMP(3),
    "archivedById" UUID,
    "archiveReasonCode" VARCHAR(64),
    "archiveReasonText" VARCHAR(500),

    CONSTRAINT "StockItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockItemEvent" (
    "id" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "type" VARCHAR(32) NOT NULL,
    "actorId" UUID NOT NULL,
    "quantityBefore" INTEGER,
    "quantityAfter" INTEGER,
    "quantityDelta" INTEGER,
    "reasonCode" VARCHAR(64),
    "reasonText" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockItemEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StockItem_reference_key" ON "StockItem"("reference");

-- CreateIndex
CREATE INDEX "StockItem_archivedAt_createdAt_idx" ON "StockItem"("archivedAt", "createdAt");

-- CreateIndex
CREATE INDEX "StockItem_createdById_idx" ON "StockItem"("createdById");

-- CreateIndex
CREATE INDEX "StockItem_updatedById_idx" ON "StockItem"("updatedById");

-- CreateIndex
CREATE INDEX "StockItem_archivedById_idx" ON "StockItem"("archivedById");

-- CreateIndex
CREATE INDEX "StockItemEvent_itemId_createdAt_idx" ON "StockItemEvent"("itemId", "createdAt");

-- CreateIndex
CREATE INDEX "StockItemEvent_actorId_createdAt_idx" ON "StockItemEvent"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "StockItemEvent_type_createdAt_idx" ON "StockItemEvent"("type", "createdAt");

-- AddForeignKey
ALTER TABLE "StockItem" ADD CONSTRAINT "StockItem_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockItem" ADD CONSTRAINT "StockItem_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockItem" ADD CONSTRAINT "StockItem_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockItemEvent" ADD CONSTRAINT "StockItemEvent_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "StockItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockItemEvent" ADD CONSTRAINT "StockItemEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
