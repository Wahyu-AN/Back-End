import ProductItem from "../models/product_items.js";
import Product from "../models/products.js";
import Color from "../models/colors.js";
import Boom from "@hapi/boom";
import { sequelize } from "../config/database.js";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

export const ProductItemController = {
  // GET ALL ITEMS BY PRODUCT ID
  async getItemsByProduct(request, h) {
    try {
      const { productId } = request.params;

      const items = await ProductItem.findAll({
        where: { product_id: productId },
        include: [
          { model: Color, attributes: ["name", "code"] },
          { model: Product, attributes: ["sku", "name", "price"] },
        ],
        order: [["created_at", "DESC"]], // Tampilkan yang terbaru dibuat
      });

      return h.response(items).code(200);
    } catch (error) {
      console.error("Error fetching items:", error);
      return Boom.internal(error.message);
    }
  },

  // CREATE BATCH (SISTEM GENERATE BANYAK DATA)
  async createBatchItems(request, h) {
    const transaction = await sequelize.transaction(); // Gunakan transaksi agar aman
    try {
      const { productId } = request.params;
      const { color_id, quantity } = request.payload;

      // 1. Validasi Input
      if (!color_id || !quantity || quantity < 1) {
        return Boom.badRequest("Warna dan Jumlah (minimal 1) harus diisi.");
      }

      // 2. Ambil Data Product & Color untuk penyusunan SKU
      const product = await Product.findByPk(productId);
      const color = await Color.findByPk(color_id);

      if (!product || !color) {
        return Boom.notFound("Produk atau Warna tidak ditemukan.");
      }

      // 3. Hitung jumlah item yang SUDAH ADA untuk kombinasi Produk + Warna ini
      // Tujuannya agar sequence tidak bentrok. Misal sudah ada item ke-1, batch baru mulai dari ke-2.
      const existingCount = await ProductItem.count({
        where: {
          product_id: productId,
          color_id: color_id,
        },
      });

      // 4. Generate Array Data
      const itemsToCreate = [];
      let currentSequence = existingCount + 1;

      // Bersihkan kode warna hex (hapus #)
      const cleanColorCode = color.code
        ? color.code.replace("#", "")
        : "000000";

      for (let i = 0; i < quantity; i++) {
        // Format SKU: SKU_PRODUK - KODE_WARNA - URUTAN
        // Contoh: TSB-001 - FF0000 - 1
        const itemSku = `${product.sku}-${cleanColorCode}-${currentSequence}`;

        itemsToCreate.push({
          product_id: productId,
          color_id: color_id,
          item_sku: itemSku,
          status: "available",
          is_active: "yes",
          // created_at & updated_at otomatis oleh Sequelize
        });

        currentSequence++;
      }

      // 5. Bulk Create ke Database
      await ProductItem.bulkCreate(itemsToCreate, { transaction });

      await transaction.commit();

      // LOG SUCCESS
      await logActivity(
        request,
        "Inventaris",
        "Create Batch",
        `Generate ${quantity} item untuk produk ${product.name}`,
        "Success"
      );

      return h
        .response({
          message: `Berhasil membuat ${quantity} item barang.`,
          data: itemsToCreate, // Mengembalikan data preview
        })
        .code(201);
    } catch (error) {
      await transaction.rollback();
      console.error("Batch Create Error:", error);

      // Handle Unique Constraint (jika SKU entah kenapa duplikat)
      if (error.name === "SequelizeUniqueConstraintError") {
        return Boom.conflict(
          "Gagal membuat item: Terjadi duplikasi SKU Barang. Coba lagi."
        );
      }
      return Boom.internal(error.message);
    }
  },

  // SOFT DELETE ITEM (Hanya ubah is_active jadi no)
  async deleteItem(request, h) {
    try {
      const { id } = request.params;
      const item = await ProductItem.findByPk(id);

      if (!item) return Boom.notFound("Item tidak ditemukan");

      await item.update({ is_active: "no" });

      // LOG SUCCESS
      await logActivity(
        request,
        "Inventaris",
        "Delete Item",
        `Hapus item stok SKU: ${item.item_sku}`,
        "Success"
      );

      return h
        .response({ message: "Item berhasil dihapus (soft delete)" })
        .code(200);
    } catch (error) {
      return Boom.internal(error.message);
    }
  },
};
