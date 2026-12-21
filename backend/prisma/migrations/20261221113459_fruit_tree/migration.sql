-- AlterTable
ALTER TABLE `categories` ADD COLUMN `parentId` INTEGER NULL;

-- AlterTable
ALTER TABLE `products` ADD COLUMN `months` JSON NULL;

-- AddForeignKey
ALTER TABLE `categories` ADD CONSTRAINT `categories_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
