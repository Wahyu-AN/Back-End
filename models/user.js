import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nama_user: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    nohp: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    kelamin: {
      type: DataTypes.ENUM("Laki-laki", "Perempuan"),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("Super_Admin", "Admin", "Pengunjung"),
      allowNull: false,
      defaultValue: "Pengunjung",
    },
    reset_token: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "reset_token", // pastikan nama kolom cocok dengan DB
    },
    reset_token_expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "reset_token_expires_at",
    },
  },
  {
    tableName: "users",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

export default User;
