// D:\Projek Sofware Project\back end\models\user.js
import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

// HAPUS IMPORT UserLocation DARI SINI AGAR TIDAK LOOPING
// import UserLocation from "./user_location.js"; <--- HAPUS INI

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
    },
    reset_token_expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "users",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

// HAPUS RELASI DI BAWAH INI DARI FILE INI
// User.hasOne(...) <--- HAPUS/PINDAHKAN KODE INI

export default User;
