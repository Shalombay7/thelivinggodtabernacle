CREATE TABLE `ActiveVisitor` (
  `sessionHash` VARCHAR(64) NOT NULL,
  `visitorHash` VARCHAR(64) NOT NULL,
  `pagePath` VARCHAR(500) NOT NULL,
  `lastSeen` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`sessionHash`),
  INDEX `ActiveVisitor_lastSeen_idx` (`lastSeen`),
  INDEX `ActiveVisitor_visitorHash_lastSeen_idx` (`visitorHash`, `lastSeen`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
