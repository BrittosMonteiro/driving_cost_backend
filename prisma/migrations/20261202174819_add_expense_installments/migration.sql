-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "currentInstallment" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "installments" INTEGER NOT NULL DEFAULT 1;
