/*
  Warnings:

  - You are about to drop the `DrivingSessions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "DrivingSessions";

-- CreateTable
CREATE TABLE "DrivingSession" (
    "id" TEXT NOT NULL,
    "initialOdometer" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "finalOdometer" INTEGER NOT NULL,
    "finishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "driverId" TEXT NOT NULL,

    CONSTRAINT "DrivingSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DrivingSession_driverId_idx" ON "DrivingSession"("driverId");

-- AddForeignKey
ALTER TABLE "DrivingSession" ADD CONSTRAINT "DrivingSession_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE CASCADE ON UPDATE CASCADE;
