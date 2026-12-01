import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";

import sequelize from "./config/database.js";
import authRoutes from "./routes/authRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import User from "./models/User.js";
import Message from "./models/Message.js";
import { initSocketIO } from "./socket-io/index.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

// Initialize modular Socket.IO server
const io = initSocketIO(server);

// Make io accessible in Express controllers (e.g., chatController.js)
app.set("io", io);

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);

// Associations
User.hasMany(Message);
Message.belongsTo(User);

const PORT = process.env.PORT || 3000;

sequelize
  .sync()
  .then(() => {
    console.log("Database synced successfully.");
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection error:", err);
  });