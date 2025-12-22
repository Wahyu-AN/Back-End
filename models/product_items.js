import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const ProductItem = sequelize.define(
  "ProductItem",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "products",
        key: "id",
      },
    },
    color_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "colors",
        key: "id",
      },
    },
    current_location_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "locations",
        key: "id",
      },
    },
    item_sku: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    // Status tetap ada untuk "Current State"
    status: {
      type: DataTypes.ENUM(
        "available",
        "sold",
        "damaged",
        "returned",
        "in_transit"
      ),
      defaultValue: "available",
    },
    is_active: {
      type: DataTypes.ENUM("yes", "no"),
      allowNull: false,
      defaultValue: "yes",
    },
  },
  {
    tableName: "product_items",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

export default ProductItem;
