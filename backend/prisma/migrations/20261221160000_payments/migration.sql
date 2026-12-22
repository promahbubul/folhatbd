-- AlterTable
ALTER TABLE `orders` ADD COLUMN `paidAmount` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `paidAt` DATETIME(3) NULL,
    ADD COLUMN `paidFrom` VARCHAR(191) NULL,
    ADD COLUMN `paidTo` VARCHAR(191) NULL,
    ADD COLUMN `paymentMethod` ENUM('COD', 'BKASH', 'NAGAD', 'ROCKET', 'BANK') NOT NULL DEFAULT 'COD',
    ADD COLUMN `paymentStatus` ENUM('UNPAID', 'PENDING', 'PAID', 'REJECTED', 'REFUNDED') NOT NULL DEFAULT 'UNPAID',
    ADD COLUMN `trxId` VARCHAR(40) NULL;

-- CreateTable
CREATE TABLE `payment_methods` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `type` ENUM('COD', 'BKASH', 'NAGAD', 'ROCKET', 'BANK') NOT NULL,
    `accountType` ENUM('PERSONAL', 'AGENT', 'MERCHANT') NULL,
    `number` VARCHAR(40) NOT NULL,
    `accountName` VARCHAR(191) NULL,
    `bankName` VARCHAR(191) NULL,
    `branch` VARCHAR(191) NULL,
    `routing` VARCHAR(20) NULL,
    `instructions` TEXT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `orders_trxId_key` ON `orders`(`trxId`);

-- CreateIndex
CREATE INDEX `orders_paymentStatus_idx` ON `orders`(`paymentStatus`);

