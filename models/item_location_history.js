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
      allowNull: true, // Bisa NULL jika ini adalah inisialisasi awal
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
      type: DataTypes.ENUM("IN", "MOVE", "SALE", "RETURN", "ADJUSTMENT"),
      allowNull: false,
      defaultValue: "MOVE",
    },
    // TAMBAHAN: Untuk mencatat keterangan (misal: "Restock Lebaran", "Retur Barang")
    remarks: {
      type: DataTypes.STRING,
      allowNull: true,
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
    createdAt: "moved_at",
    updatedAt: false,
  }
);

export default ItemLocationHistory;
