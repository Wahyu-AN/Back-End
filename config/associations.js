import User from "../models/user.js";
import UserLocation from "../models/user_location.js";
import Location from "../models/locations.js";
import Product from "../models/products.js";
import Category from "../models/categories.js"; // Assuming you have this
import Color from "../models/colors.js";
import ProductItem from "../models/product_items.js";
import ProductItemStatusHistory from "../models/product_item_status_history.js";
import ItemLocationHistory from "../models/item_location_history.js";
import AdminStatus from "../models/admin_status.js";

export const defineAssociations = () => {
  // --- USER & LOCATION & ADMIN STATUS ---
  User.hasOne(UserLocation, { foreignKey: "user_id" });
  UserLocation.belongsTo(User, { foreignKey: "user_id" });

  UserLocation.belongsTo(Location, { foreignKey: "location_id" });
  Location.hasMany(UserLocation, { foreignKey: "location_id" });

  User.hasOne(AdminStatus, { foreignKey: "user_id" });
  AdminStatus.belongsTo(User, { foreignKey: "user_id" });

  // --- PRODUCT CATALOG ---
  Category.hasMany(Product, { foreignKey: "category_id" });
  Product.belongsTo(Category, { foreignKey: "category_id" });

  Product.hasMany(Color, { foreignKey: "product_id" });
  Color.belongsTo(Product, { foreignKey: "product_id" });

  // --- PRODUCT ITEMS (INVENTORY) ---
  Product.hasMany(ProductItem, { foreignKey: "product_id" });
  ProductItem.belongsTo(Product, { foreignKey: "product_id" });

  Color.hasMany(ProductItem, { foreignKey: "color_id" });
  ProductItem.belongsTo(Color, { foreignKey: "color_id" });

  Location.hasMany(ProductItem, { foreignKey: "current_location_id" });
  ProductItem.belongsTo(Location, { foreignKey: "current_location_id" });

  // --- HISTORY & TRANSACTIONS ---
  // 1. Status History (Penjualan/Kerusakan)
  ProductItem.hasMany(ProductItemStatusHistory, { foreignKey: "item_id" });
  ProductItemStatusHistory.belongsTo(ProductItem, { foreignKey: "item_id" });

  Location.hasMany(ProductItemStatusHistory, { foreignKey: "location_id" });
  ProductItemStatusHistory.belongsTo(Location, { foreignKey: "location_id" });

  // 2. Movement History (Pindah Barang)
  ProductItem.hasMany(ItemLocationHistory, { foreignKey: "item_id" });
  ItemLocationHistory.belongsTo(ProductItem, { foreignKey: "item_id" });

  Location.hasMany(ItemLocationHistory, {
    as: "FromLocation",
    foreignKey: "from_location_id",
  });
  Location.hasMany(ItemLocationHistory, {
    as: "ToLocation",
    foreignKey: "to_location_id",
  });
  ItemLocationHistory.belongsTo(Location, {
    as: "FromLocation",
    foreignKey: "from_location_id",
  });
  ItemLocationHistory.belongsTo(Location, {
    as: "ToLocation",
    foreignKey: "to_location_id",
  });
};
