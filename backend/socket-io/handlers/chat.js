import Message from "../../models/Message.js";

export const registerChatHandlers = (io, socket) => {
  // Listen for direct socket message events
  socket.on("send_message", async (data) => {
    try {
      if (!data?.message || !data.message.trim()) return;

      const savedMessage = await Message.create({
        message: data.message.trim(),
        UserId: socket.user.userId
      });

      io.emit("new_message", {
        id: savedMessage.id,
        message: savedMessage.message,
        userId: savedMessage.UserId,
        senderName: socket.user.name,
        createdAt: savedMessage.createdAt
      });
    } catch (error) {
      console.error("Socket send_message error:", error);
      socket.emit("error_message", { message: "Failed to send message." });
    }
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.user.name} (${socket.id})`);
  });
};