import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import sequelize from "./config/database.js";
import authRoutes from "./routes/authRoutes.js";
import chatRoutes from "./routes/chatRoutes.js"
import User from "./models/User.js";
import Message from "./models/Message.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Auth API routes
app.use("/api/auth", authRoutes);
app.use("/api/chat",chatRoutes);

User.hasMany(Message);
Message.belongsTo(User);

const PORT = process.env.PORT || 3000;

sequelize
  .sync()
  .then(() => {
    console.log("Database synced successfully.");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection error:", err);
  });