import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const ItemLocationHistory = sequelize.define(
  "ItemLocationHistory",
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
    from_location_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "locations",
        key: "id",
      },
    },
    to_location_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "locations",
        key: "id",
      },
    },
    movement_type: {
      type: DataTypes.ENUM("IN", "MOVE", "SALE"),
      allowNull: false,
    },
    moved_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "item_location_history",
    timestamps: true,
    createdAt: "moved_at", // Menggunakan moved_at sebagai pengganti created_at
    updatedAt: false, // Tidak ada kolom updated_at di tabel ini
  }
);

export default ItemLocationHistory;
