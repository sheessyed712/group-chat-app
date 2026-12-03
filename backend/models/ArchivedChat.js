import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const ArchivedChat = sequelize.define("ArchivedChat", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  originalMessageId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: ""
  },
  mediaUrl: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: null
  },
  mediaType: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: null
  },
  UserId: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  GroupId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null
  },
  originalCreatedAt: {
    type: DataTypes.DATE,
    allowNull: false
  }
});

export default ArchivedChat;