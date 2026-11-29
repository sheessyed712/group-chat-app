import sequelize from "../config/database.js";

import { DataTypes } from "sequelize";

const Message=sequelize.define("Message",{
    id:{
        type:DataTypes.INTEGER,
        allowNull:false,
        primaryKey:true,
        autoIncrement:true
    },
    message:{
        type:DataTypes.STRING,
        allowNull:false
    }
});

export default Message;