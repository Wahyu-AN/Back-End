import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const UserPhoto = sequelize.define(
  "UserPhoto",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true, // Pastikan 1 user cuma punya 1 record foto
    },
    filename: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    filepath: {
      type: DataTypes.STRING, // Path relatif untuk akses URL
      allowNull: false,
    },
  },
  {
    tableName: "user_photos",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

export default UserPhoto;
