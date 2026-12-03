/*
  Warnings:

  - Added the required column `itemReference` to the `StockItemEvent` table without a default value. This is not possible if the table is not empty.
  - Added the required column `itemTitle` to the `StockItemEvent` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "StockItemEvent" ADD COLUMN     "categoryAfter" VARCHAR(80),
ADD COLUMN     "categoryBefore" VARCHAR(80),
ADD COLUMN     "itemCategory" VARCHAR(80),
ADD COLUMN     "itemReference" VARCHAR(64) NOT NULL,
ADD COLUMN     "itemTitle" VARCHAR(200) NOT NULL,
ADD COLUMN     "referenceAfter" VARCHAR(64),
ADD COLUMN     "referenceBefore" VARCHAR(64),
ADD COLUMN     "titleAfter" VARCHAR(200),
ADD COLUMN     "titleBefore" VARCHAR(200);
