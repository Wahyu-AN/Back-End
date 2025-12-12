import User from "../models/user.js";
import Category from "../models/categories.js";
import Product from "../models/products.js";
import Color from "../models/colors.js";
import ProductItem from "../models/product_items.js";
import Location from "../models/locations.js";
import UserLocation from "../models/user_location.js";
import AdminStatus from "../models/admin_status.js";

export const defineAssociations = () => {
  // 1. User & Category
  User.hasMany(Category, { foreignKey: "users_id", onDelete: "CASCADE" });
  Category.belongsTo(User, { foreignKey: "users_id" });

  // 2. Category & Product
  Category.hasMany(Product, { foreignKey: "category_id", onDelete: "CASCADE" });
  Product.belongsTo(Category, { foreignKey: "category_id" });

  // 3. Product & Color
  Product.hasMany(Color, { foreignKey: "product_id", onDelete: "CASCADE" });
  Color.belongsTo(Product, { foreignKey: "product_id" });

  // 4. Product Items
  Product.hasMany(ProductItem, {
    foreignKey: "product_id",
    onDelete: "CASCADE",
  });
  ProductItem.belongsTo(Product, { foreignKey: "product_id" });

  Color.hasMany(ProductItem, { foreignKey: "color_id", onDelete: "CASCADE" });
  ProductItem.belongsTo(Color, { foreignKey: "color_id" });

  // ============================================
  // 5. RELASI ADMIN MANAGEMENT
  // ============================================

  // User <-> AdminStatus (1:1)
  User.hasOne(AdminStatus, { foreignKey: "user_id", onDelete: "CASCADE" });
  AdminStatus.belongsTo(User, { foreignKey: "user_id" });

  // User <-> UserLocation (1:1)
  User.hasOne(UserLocation, { foreignKey: "user_id", onDelete: "CASCADE" });
  UserLocation.belongsTo(User, { foreignKey: "user_id" });

  // UserLocation <-> Location (Many:1)
  UserLocation.belongsTo(Location, { foreignKey: "location_id" });
  Location.hasMany(UserLocation, { foreignKey: "location_id" });
};
