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
    // ID Unik Transaksi (Misal: TRX-20241106-001)
    transaction_ref_id: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Mengelompokkan item yang terjual dalam 1 waktu yang sama",
    },
    item_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "product_items",
        key: "id",
      },
    },
    location_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "locations",
        key: "id",
      },
    },
    old_status: {
      type: DataTypes.ENUM(
        "available",
        "sold",
        "damaged",
        "returned",
        "in_transit"
      ),
      allowNull: true,
    },
    new_status: {
      type: DataTypes.ENUM(
        "available",
        "sold",
        "damaged",
        "returned",
        "in_transit"
      ),
      allowNull: false,
    },
    price_at_sale: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0,
      comment: "Harga barang saat status berubah (terjual)",
    },
    payment_method: {
      type: DataTypes.STRING,
      allowNull: true, // Hanya terisi jika status = sold
    },
    changed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    is_active: {
      type: DataTypes.ENUM("yes", "no"),
      allowNull: false,
      defaultValue: "yes",
    },
  },
  {
    tableName: "product_item_status_history",
    timestamps: true,
    createdAt: "changed_at",
    updatedAt: false, // Kita anggap history itu immutable kecuali soft delete
  }
);

export default ProductItemStatusHistory;
