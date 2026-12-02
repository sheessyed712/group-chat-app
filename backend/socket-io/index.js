import { Server } from "socket.io";
import { socketAuthMiddleware } from "./middleware.js";
import { registerChatHandlers } from "./handlers/chat.js";
import { registerGroupChatHandlers } from "./handlers/groupChat.js";

export const initSocketIO = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.use(socketAuthMiddleware);

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.user.name} (${socket.id})`);

    registerChatHandlers(io, socket);
    registerGroupChatHandlers(io, socket);
  });

  return io;
};