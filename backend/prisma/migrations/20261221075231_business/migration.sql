-- AlterTable
ALTER TABLE `custom_orders` ADD COLUMN `cost` INTEGER NULL,
    ADD COLUMN `deliveredAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `order_items` ADD COLUMN `productId` INTEGER NULL,
    ADD COLUMN `size` DECIMAL(12, 3) NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE `orders` ADD COLUMN `area` VARCHAR(191) NULL,
    ADD COLUMN `deliveredAt` DATETIME(3) NULL,
    ADD COLUMN `deliveryDate` DATE NULL,
    ADD COLUMN `deliverySlot` VARCHAR(191) NULL,
    ADD COLUMN `riderId` VARCHAR(191) NULL,
    ADD COLUMN `riderNote` TEXT NULL;

-- AlterTable
ALTER TABLE `products` ADD COLUMN `preorder` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `stock` DECIMAL(12, 3) NOT NULL DEFAULT 0,
    ADD COLUMN `unit` VARCHAR(20) NOT NULL DEFAULT 'কেজি',
    ADD COLUMN `unitCost` DECIMAL(12, 2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `session` ADD COLUMN `impersonatedBy` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `settings` ADD COLUMN `deliverySlots` TEXT NULL;

-- AlterTable
ALTER TABLE `user` ADD COLUMN `banExpires` DATETIME(3) NULL,
    ADD COLUMN `banReason` TEXT NULL,
    ADD COLUMN `banned` BOOLEAN NULL DEFAULT false,
    ADD COLUMN `role` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `variants` ADD COLUMN `size` DECIMAL(12, 3) NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE `purchases` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `date` DATE NOT NULL,
    `supplier` VARCHAR(191) NOT NULL,
    `transport` INTEGER NOT NULL DEFAULT 0,
    `total` INTEGER NOT NULL,
    `note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `purchases_date_idx`(`date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `purchase_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productName` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(20) NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `total` INTEGER NOT NULL,
    `cost` DECIMAL(12, 2) NOT NULL,
    `productId` INTEGER NULL,
    `purchaseId` INTEGER NOT NULL,

    INDEX `purchase_items_purchaseId_idx`(`purchaseId`),
    INDEX `purchase_items_productId_idx`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `wastes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `date` DATE NOT NULL,
    `productName` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(20) NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `cost` INTEGER NOT NULL,
    `reason` VARCHAR(191) NULL,
    `productId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `wastes_date_idx`(`date`),
    INDEX `wastes_productId_idx`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `expenses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `date` DATE NOT NULL,
    `category` ENUM('ADS', 'DELIVERY', 'PACKAGING', 'STAFF', 'OTHER') NOT NULL,
    `amount` INTEGER NOT NULL,
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `expenses_date_idx`(`date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `delivery_areas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `zone` ENUM('INSIDE_DHAKA', 'OUTSIDE_DHAKA') NOT NULL,
    `charge` INTEGER NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `activities` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userName` VARCHAR(191) NOT NULL,
    `action` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `activities_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `order_items_productId_idx` ON `order_items`(`productId`);

-- CreateIndex
CREATE INDEX `orders_riderId_status_idx` ON `orders`(`riderId`, `status`);

-- CreateIndex
CREATE INDEX `orders_deliveredAt_idx` ON `orders`(`deliveredAt`);

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_riderId_fkey` FOREIGN KEY (`riderId`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_items` ADD CONSTRAINT `purchase_items_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `purchase_items` ADD CONSTRAINT `purchase_items_purchaseId_fkey` FOREIGN KEY (`purchaseId`) REFERENCES `purchases`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `wastes` ADD CONSTRAINT `wastes_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- আগের তথ্য নতুন কলামে আনা -----------------------------------
UPDATE `user` SET `role` = 'owner';

UPDATE `products` SET `unit` = 'টি' WHERE `slug` IN ('lychee', 'pineapple', 'jambura', 'dab', 'bel');
UPDATE `products` SET `unit` = 'প্যাক' WHERE `slug` = 'family-pack';
UPDATE `products` SET `unit` = 'ডজন' WHERE `slug` = 'sagor-kola';

UPDATE `variants` v JOIN `products` p ON p.`id` = v.`productId` SET v.`size` =
  CASE
    WHEN p.`slug` = 'family-pack' THEN 1
    WHEN p.`slug` = 'kathal' THEN IF(v.`sortOrder` = 0, 6, 10)
    WHEN p.`slug` IN ('kiwi', 'avocado') AND v.`label` NOT LIKE '%কেজি%' THEN 0.4
    WHEN v.`label` = '২৫০ গ্রাম' THEN 0.25
    WHEN v.`label` = '৫০০ গ্রাম' THEN 0.5
    WHEN v.`label` = '৪-৫ কেজির ১টি' THEN 4.5
    WHEN v.`label` = '৭-৮ কেজির ১টি' THEN 7.5
    WHEN v.`label` = '৫ কেজি' THEN 5
    WHEN v.`label` = '১০ কেজি' THEN 10
    WHEN v.`label` = 'কার্টন (১৮ কেজি)' THEN 18
    WHEN v.`label` = '৪টি' THEN 4
    WHEN v.`label` = '৬টি' THEN 6
    WHEN v.`label` = '৫০টি' THEN 50
    WHEN v.`label` = '১০০টি' THEN 100
    ELSE 1
  END;

-- প্যাকের স্টক যোগ করে ফলের স্টক, আর প্রথম প্যাকের কেনা দাম থেকে প্রতি এককের দাম
UPDATE `products` p JOIN (SELECT `productId`, SUM(`stock` * `size`) AS total FROM `variants` GROUP BY `productId`) t ON t.`productId` = p.`id`
  SET p.`stock` = t.total;
UPDATE `products` p JOIN `variants` v ON v.`productId` = p.`id` AND v.`sortOrder` = 0 SET p.`unitCost` = ROUND(v.`costPrice` / v.`size`, 2);

UPDATE `order_items` i JOIN `variants` v ON v.`id` = i.`variantId` SET i.`productId` = v.`productId`, i.`size` = v.`size`;
UPDATE `orders` SET `deliveredAt` = `updatedAt` WHERE `status` = 'DELIVERED';
UPDATE `custom_orders` SET `deliveredAt` = `updatedAt` WHERE `status` = 'DELIVERED';
