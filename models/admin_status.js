import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const AdminStatus = sequelize.define(
  "AdminStatus",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true, // Satu user admin hanya punya satu status record
    },
    is_active: {
      type: DataTypes.ENUM("yes", "no"),
      allowNull: false,
      defaultValue: "yes",
    },
  },
  {
    tableName: "admin_statuses",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

export default AdminStatus;
