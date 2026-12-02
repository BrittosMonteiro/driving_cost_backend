-- CreateTable
CREATE TABLE "DrivingSessions" (
    "id" TEXT NOT NULL,
    "initialOdometer" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "finalOdometer" INTEGER NOT NULL,
    "finishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DrivingSessions_pkey" PRIMARY KEY ("id")
);
