import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Message = sequelize.define("Message", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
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
  GroupId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: null
  }
});

export default Message;