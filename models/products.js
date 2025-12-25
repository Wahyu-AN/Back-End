import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const Product = sequelize.define(
  "Product",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    sku: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    price: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    // --- KOLOM BARU & PERUBAHAN POSISI ---
    min_stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 5,
    },
    // Atribut Baru (Nullable/Optional)
    image: {
      type: DataTypes.STRING, // Menyimpan nama file (misal: product-123.jpg)
      allowNull: true,
    },
    tag: {
      type: DataTypes.STRING, // Misal: "Best Seller", "New Arrival"
      allowNull: true,
    },
    external_link: {
      type: DataTypes.STRING, // Link Shopee, Tokopedia, dll
      allowNull: true,
    },
    // -------------------------------------
    is_active: {
      type: DataTypes.ENUM("yes", "no"),
      allowNull: false,
      defaultValue: "yes",
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "categories",
        key: "id",
      },
    },
  },
  {
    tableName: "products",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

export default Product;
