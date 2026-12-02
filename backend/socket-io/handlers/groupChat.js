import Message from "../../models/Message.js";

export const registerGroupChatHandlers = (io, socket) => {
  // Join any room (e.g., "group_3" or "alex@test.com_priya@test.com")
  socket.on("join_room", (roomId, callback) => {
    if (!roomId) {
      if (typeof callback === "function") callback({ status: "error", message: "Room ID required" });
      return;
    }

    socket.join(roomId);
    console.log(`${socket.user.name} (${socket.id}) joined room: ${roomId}`);

    if (typeof callback === "function") {
      callback({ status: "ok", roomId });
    }
  });

  // Leave a room cleanly
  socket.on("leave_room", (roomId) => {
    if (!roomId) return;
    socket.leave(roomId);
    console.log(`${socket.user.name} (${socket.id}) left room: ${roomId}`);
  });

  // Send message to a group room or private 1-to-1 room
  socket.on("send_room_message", async (data, callback) => {
    try {
      const { roomId, groupId = null, message } = data || {};
      if (!roomId || !message || !message.trim()) {
        if (typeof callback === "function") callback({ status: "error", message: "Invalid message" });
        return;
      }

      let savedMessage = null;

      // Persist to database if this is a named Group Chat
      if (groupId) {
        savedMessage = await Message.create({
          message: message.trim(),
          UserId: socket.user.userId,
          GroupId: groupId
        });
      }

      const payload = {
        id: savedMessage ? savedMessage.id : Date.now(),
        roomId,
        groupId,
        message: message.trim(),
        userId: socket.user.userId,
        senderName: socket.user.name,
        createdAt: savedMessage ? savedMessage.createdAt : new Date().toISOString()
      };

      io.to(roomId).emit("new_message", payload);

      if (typeof callback === "function") {
        callback({ status: "ok", data: payload });
      }
    } catch (error) {
      console.error("Room Message Error:", error);
      if (typeof callback === "function") {
        callback({ status: "error", message: "Failed to send message" });
      }
    }
  });
};