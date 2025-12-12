import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const ProductItemStatusHistory = sequelize.define(
  "ProductItemStatusHistory",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    item_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "product_items",
        key: "id",
      },
    },
    old_status: {
      type: DataTypes.ENUM("available", "sold", "damaged", "returned"),
      allowNull: true,
    },
    new_status: {
      type: DataTypes.ENUM("available", "sold", "damaged", "returned"),
      allowNull: false,
    },
    changed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "product_item_status_history",
    timestamps: true,
    createdAt: "changed_at", // Menggunakan changed_at sebagai pengganti created_at
    updatedAt: false, // Tidak ada kolom updated_at di tabel ini
  }
);

export default ProductItemStatusHistory;
