import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const AuditLog = sequelize.define(
  "AuditLog",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true, // Nullable jika aksi dilakukan sistem atau gagal login (user belum ketemu)
      references: {
        model: "users",
        key: "id",
      },
    },
    user_name: {
      type: DataTypes.STRING,
      allowNull: true, // Snapshot nama user saat itu (jaga-jaga user dihapus)
    },
    role: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    module: {
      type: DataTypes.STRING, // Contoh: "Inventaris", "Auth", "Produk"
      allowNull: false,
    },
    action: {
      type: DataTypes.STRING, // Contoh: "Create", "Update", "Login"
      allowNull: false,
    },
    details: {
      type: DataTypes.TEXT, // Deskripsi lengkap: "Menambahkan produk X"
      allowNull: true,
    },
    ip_address: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM("Success", "Failed"),
      defaultValue: "Success",
    },
  },
  {
    tableName: "audit_logs",
    timestamps: true,
    createdAt: "timestamp", // Kita rename field created_at jadi timestamp agar sesuai UI
    updatedAt: false, // Log tidak pernah di-update
  }
);

export default AuditLog;
