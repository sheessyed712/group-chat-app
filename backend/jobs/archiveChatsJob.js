import cron from "node-cron";
import { Op } from "sequelize";
import sequelize from "../config/database.js";
import Message from "../models/Message.js";
import ArchivedChat from "../models/ArchivedChat.js";

export const archiveOldChats = async () => {
  const transaction = await sequelize.transaction();

  try {
    // Cutoff timestamp: 24 hours ago (1 day old)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // 1. Find all messages older than 1 day
    const oldMessages = await Message.findAll({
      where: {
        createdAt: {
          [Op.lt]: oneDayAgo
        }
      },
      transaction
    });

    if (oldMessages.length === 0) {
      await transaction.commit();
      console.log("[Cron] No messages older than 1 day to archive.");
      return;
    }

    // 2. Prepare records for ArchivedChats table
    const recordsToArchive = oldMessages.map((msg) => ({
      originalMessageId: msg.id,
      message: msg.message,
      mediaUrl: msg.mediaUrl,
      mediaType: msg.mediaType,
      UserId: msg.UserId,
      GroupId: msg.GroupId,
      originalCreatedAt: msg.createdAt
    }));

    // Bulk insert into ArchivedChats
    await ArchivedChat.bulkCreate(recordsToArchive, { transaction });

    // 3. Delete archived messages from active Messages table
    const oldMessageIds = oldMessages.map((msg) => msg.id);
    await Message.destroy({
      where: {
        id: {
          [Op.in]: oldMessageIds
        }
      },
      transaction
    });

    await transaction.commit();
    console.log(`[Cron] Successfully archived and deleted ${oldMessages.length} messages.`);
  } catch (error) {
    await transaction.rollback();
    console.error("[Cron] Failed to archive old chats (rolled back):", error);
  }
};

// Schedule to run every night at 12:00 AM (0 0 * * *)
export const startArchiveCronJob = () => {
  cron.schedule("0 0 * * *", async () => {
    console.log("[Cron] Running nightly chat archival job...");
    await archiveOldChats();
  });

  console.log("Nightly chat archival cron job scheduled (runs daily at 00:00).");
};