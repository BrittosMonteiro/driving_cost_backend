-- AlterTable
ALTER TABLE "Driver" ADD COLUMN     "preferredWeekdayStart" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "targetPerKilometer" INTEGER DEFAULT 0;
