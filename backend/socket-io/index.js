import { Server } from "socket.io";
import { socketAuthMiddleware } from "./middleware.js";
import { registerChatHandlers } from "./handlers/chat.js";
import { registerPersonalChatHandlers } from "./handlers/personalChat.js";
export const initSocketIO = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Apply authentication middleware
  io.use(socketAuthMiddleware);

  // Handle client connections
  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.user.name} (${socket.id})`);
    registerChatHandlers(io, socket);

    registerPersonalChatHandlers(io, socket);
  });

  return io;
};