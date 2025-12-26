import ProductItem from "../models/product_items.js";
import Location from "../models/locations.js";
import ItemLocationHistory from "../models/item_location_history.js";
import Product from "../models/products.js";
import Color from "../models/colors.js";
import Category from "../models/categories.js";
import { sequelize } from "../config/database.js";
import Boom from "@hapi/boom";
import { Op } from "sequelize";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

export const InventoryController = {
  // ============================================================
  // 1. AMBIL STOK DETAIL (Item per Item - RAW DATA)
  // Digunakan untuk view detail teknis per item
  // ============================================================
  async getStockByLocation(request, h) {
    try {
      const { locationId } = request.params;
      const isUnset = locationId === "belum_ditentukan";

      const whereCondition = {
        is_active: "yes",
        status: "available",
      };

      if (isUnset) {
        whereCondition.current_location_id = null;
      } else {
        whereCondition.current_location_id = locationId;
      }

      const items = await ProductItem.findAll({
        where: whereCondition,
        include: [
          {
            model: Product,
            attributes: ["id", "sku", "name", "price"],
          },
          {
            model: Color,
            attributes: ["id", "name", "code"],
          },
          {
            model: Location,
            attributes: ["id", "name"],
          },
        ],
        order: [
          ["product_id", "ASC"],
          ["color_id", "ASC"],
        ],
      });

      const formatted = items.map((item) => ({
        id: item.item_sku,
        realId: item.id,
        parentId: item.Product?.id,
        colorId: item.Color?.id,
        productName: item.Product?.name,
        productSku: item.Product?.sku,
        price: item.Product?.price,
        color: item.Color?.name,
        colorCode: item.Color?.code || "#CCCCCC",
        status: item.status,
        location: item.Location?.name || "Belum Ditentukan",
        locationId: item.current_location_id,
        isUnset: !item.Location,
      }));

      return h.response(formatted).code(200);
    } catch (error) {
      console.error("[Inventory Error] Get Stock:", error);
      return Boom.internal(error.message);
    }
  },

  // ============================================================
  // 2. PINDAHKAN BARANG (TRANSFER)
  // ============================================================
  async moveItems(request, h) {
    const t = await sequelize.transaction();
    try {
      const { itemIds, targetLocationId, remarks } = request.payload;

      if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
        return Boom.badRequest("Tidak ada item yang dipilih.");
      }

      const targetLoc = await Location.findByPk(targetLocationId);
      if (!targetLoc) {
        await t.rollback();
        return Boom.notFound("Lokasi tujuan tidak ditemukan.");
      }

      const items = await ProductItem.findAll({
        where: { id: itemIds },
      });

      const historyRecords = [];
      let movedCount = 0;

      for (const item of items) {
        const fromLocationId = item.current_location_id;
        if (fromLocationId === parseInt(targetLocationId)) continue;

        let movementType = "MOVE";
        if (fromLocationId === null) movementType = "IN";

        historyRecords.push({
          item_id: item.id,
          from_location_id: fromLocationId,
          to_location_id: targetLocationId,
          movement_type: movementType,
          remarks: remarks || "Transfer via Admin Panel",
          moved_at: new Date(),
        });

        item.current_location_id = targetLocationId;
        await item.save({ transaction: t });
        movedCount++;
      }

      if (historyRecords.length > 0) {
        await ItemLocationHistory.bulkCreate(historyRecords, {
          transaction: t,
        });
      }

      await t.commit();

      // CATAT LOG
      await logActivity(
        request,
        "Inventaris",
        "Transfer Stok",
        `Transfer ${items.length} item ke lokasi ID ${targetLocationId} (${
          targetLoc.name
        }). Note: ${remarks || "-"}`,
        "Success"
      );

      return h
        .response({
          message: `Berhasil memindahkan ${movedCount} item ke ${targetLoc.name}.`,
        })
        .code(200);
    } catch (error) {
      await t.rollback();
      console.error("[Inventory Error] Move Items:", error);
      await logActivity(
        request,
        "Inventaris",
        "Transfer Stok",
        `Gagal Transfer: ${error.message}`,
        "Failed"
      );
      return Boom.internal(error.message);
    }
  },

  // ============================================================
  // 3. RINGKASAN STOK SEMUA OUTLET (DASHBOARD)
  // ============================================================
  async getOutletSummary(request, h) {
    try {
      const locations = await Location.findAll({ where: { is_active: "yes" } });
      const summary = [];

      for (const loc of locations) {
        const count = await ProductItem.count({
          where: {
            current_location_id: loc.id,
            is_active: "yes",
            status: "available",
          },
        });

        const uniqueProds = await ProductItem.count({
          where: {
            current_location_id: loc.id,
            is_active: "yes",
            status: "available",
          },
          distinct: true,
          col: "product_id",
        });

        summary.push({
          id: loc.id,
          name: loc.name,
          totalProducts: count,
          uniqueProducts: uniqueProds,
          alerts: 0,
        });
      }

      const unsetCount = await ProductItem.count({
        where: {
          current_location_id: null,
          is_active: "yes",
          status: "available",
        },
      });
      const unsetUnique = await ProductItem.count({
        where: {
          current_location_id: null,
          is_active: "yes",
          status: "available",
        },
        distinct: true,
        col: "product_id",
      });

      summary.push({
        id: "belum_ditentukan",
        name: "Lokasi Belum Ditentukan",
        totalProducts: unsetCount,
        uniqueProducts: unsetUnique,
        alerts: unsetCount > 0 ? unsetCount : 0,
      });

      return h.response(summary).code(200);
    } catch (error) {
      console.error("[Inventory Error] Get Summary:", error);
      return Boom.internal(error.message);
    }
  },

  // ============================================================
  // 4. [UPDATED] AGGREGATE STOK PER OUTLET (Based on Product)
  // Fix: Group by Product ONLY, use correct Min Stock
  // ============================================================
  async getAggregatedStockByLocation(request, h) {
    try {
      const { locationId } = request.params;

      if (!locationId) return Boom.badRequest("Location ID diperlukan");

      // 1. Ambil semua produk aktif
      const products = await Product.findAll({
        where: { is_active: "yes" },
        include: [{ model: Category, attributes: ["name"] }],
        order: [["name", "ASC"]],
      });

      // 2. Hitung Stok di Lokasi (Group by Product ID only)
      const stockCounts = await ProductItem.findAll({
        where: {
          current_location_id: locationId,
          status: "available",
          is_active: "yes",
        },
        attributes: [
          "product_id",
          [sequelize.fn("COUNT", sequelize.col("id")), "total"],
        ],
        group: ["product_id"],
      });

      // Map stok: key = product_id
      const stockMap = {};
      stockCounts.forEach((item) => {
        stockMap[item.product_id] = parseInt(item.getDataValue("total"));
      });

      // 3. Gabungkan Data
      const result = products.map((p) => {
        const stock = stockMap[p.id] || 0;
        // FIX: Ambil Min Stock dari Database Product
        const minStock = p.min_stock !== undefined ? p.min_stock : 0;

        let status = "Aman";
        if (stock === 0) {
          status = "Habis";
        } else if (stock <= minStock) {
          status = "Menipis";
        }

        return {
          id: p.id, // Penting untuk key detail
          sku: p.sku,
          name: p.name, // Nama Produk Murni
          category: p.Category?.name || "Uncategorized",
          price: p.price,
          stock: stock,
          minStock: minStock, // Data Real DB
          status: status,
        };
      });

      return h.response(result).code(200);
    } catch (error) {
      console.error("[Inventory Aggregation Error]:", error);
      return Boom.internal(error.message);
    }
  },

  // ============================================================
  // 5. [NEW] DETAIL ITEM PER PRODUK DI LOKASI (POPUP)
  // ============================================================
  async getItemDetailsByProduct(request, h) {
    try {
      const { locationId, productId } = request.params;

      const items = await ProductItem.findAll({
        where: {
          current_location_id: locationId,
          product_id: productId,
          is_active: "yes",
          status: "available",
        },
        include: [
          {
            model: Color,
            attributes: ["name", "code"],
          },
        ],
        order: [["created_at", "DESC"]],
      });

      const formatted = items.map((item) => ({
        id: item.id,
        sku: item.item_sku || "-",
        color: item.Color?.name || "Standard",
        code: item.Color?.code || "#000",
        createdAt: item.created_at,
      }));

      return h.response(formatted).code(200);
    } catch (error) {
      console.error("[Inventory Detail Error]:", error);
      return Boom.internal(error.message);
    }
  },
};
