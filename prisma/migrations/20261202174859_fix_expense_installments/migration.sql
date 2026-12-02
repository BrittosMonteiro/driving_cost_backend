-- AlterTable
ALTER TABLE "Expense" ALTER COLUMN "currentInstallment" DROP NOT NULL,
ALTER COLUMN "installments" DROP NOT NULL;
