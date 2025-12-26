import Product from "../models/products.js";
import Category from "../models/categories.js";
import Color from "../models/colors.js";
import ProductItem from "../models/product_items.js"; // Import Baru
import Boom from "@hapi/boom";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { sequelize } from "../config/database.js"; // Import Baru untuk fn/col
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

// Setup Path untuk Upload
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.join(__dirname, "../assets/Product");

// Pastikan folder ada
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Helper: Handle File Upload
const handleFileUpload = (file, sku) => {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);

    const filename = `PROD-${sku}-${Date.now()}${path.extname(
      file.hapi.filename
    )}`;
    const filePath = path.join(UPLOAD_DIR, filename);
    const fileStream = fs.createWriteStream(filePath);

    file.pipe(fileStream);

    file.on("end", () => resolve(filename));
    file.on("error", (err) => reject(err));
  });
};

// Helper: Hapus File
const deleteFile = (filename) => {
  if (!filename) return;
  const filePath = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      console.error("Gagal menghapus file lama:", err);
    }
  }
};

// --- HELPER: COMPLETE COLOR HEX MAP ---
const getColorHex = (colorName) => {
  if (!colorName) return "#000000";
  const name = colorName.toLowerCase().trim();
  if (name.startsWith("#")) return name;

  const colorMap = {
    merah: "#FF0000",
    hitam: "#000000",
    putih: "#FFFFFF",
    biru: "#0000FF",
    hijau: "#008000",
    kuning: "#FFFF00",
    abu: "#808080",
    coklat: "#A52A2A",
    pink: "#FFC0CB",
    ungu: "#800080",
    orange: "#FFA500",
    gold: "#FFD700",
    silver: "#C0C0C0",
    navy: "#000080",
    maroon: "#800000",
  };
  return colorMap[name] || "#000000";
};

export const ProductController = {
  // --- NEW: PUBLIC CATALOG (Dengan Stok Real-time) ---
  async getPublicProducts(request, h) {
    try {
      // 1. Ambil Produk yang Aktif
      const products = await Product.findAll({
        where: { is_active: "yes" },
        include: [
          {
            model: Category,
            attributes: ["id", "name"],
            where: { is_active: "yes" }, // Kategori juga harus aktif
          },
          {
            model: Color,
            attributes: ["id", "name", "code"],
            where: { is_active: "yes" }, // Warna harus aktif
            required: false, // Produk tetap tampil meski belum ada warna (nanti di filter)
          },
        ],
        order: [["created_at", "DESC"]],
      });

      // 2. Hitung Stok ProductItem (Status: available, Active: yes)
      // Group by ProductID dan ColorID
      const stockCounts = await ProductItem.findAll({
        where: {
          status: "available",
          is_active: "yes",
        },
        attributes: [
          "product_id",
          "color_id",
          [sequelize.fn("COUNT", sequelize.col("id")), "qty"],
        ],
        group: ["product_id", "color_id"],
      });

      // 3. Mapping Stok ke dalam Struktur Produk
      // Kita buat lookup map biar cepat: "prodId_colorId" => qty
      const stockMap = {};
      stockCounts.forEach((item) => {
        const pId = item.product_id;
        const cId = item.color_id;
        const qty = parseInt(item.getDataValue("qty") || 0);
        stockMap[`${pId}_${cId}`] = qty;
      });

      // 4. Format Data Akhir
      const formattedData = products.map((p) => {
        let totalProductStock = 0;

        // Proses warna & pasang stok ke masing-masing warna
        const processedColors = p.Colors.map((c) => {
          const qty = stockMap[`${p.id}_${c.id}`] || 0;
          totalProductStock += qty;
          return {
            id: c.id,
            name: c.name,
            code: c.code,
            stock: qty,
          };
        });

        return {
          id: p.id,
          name: p.name,
          sku: p.sku,
          description: p.description,
          price: parseFloat(p.price),
          image: p.image,
          tag: p.tag,
          external_link: p.external_link,
          category: p.Category ? p.Category.name : "Uncategorized",
          colors: processedColors,
          totalStock: totalProductStock,
        };
      });

      return h.response(formattedData).code(200);
    } catch (error) {
      console.error("❌ Public Catalog Error:", error);
      return Boom.internal(error.message);
    }
  },

  // GET (Admin List - Logic Lama)
  async getProducts(request, h) {
    try {
      const products = await Product.findAll({
        include: [
          { model: Category, attributes: ["id", "name"] },
          {
            model: Color,
            attributes: ["id", "name", "code", "is_active"],
            required: false,
          },
        ],
        order: [["created_at", "DESC"]],
      });
      return h.response(products).code(200);
    } catch (error) {
      console.error("❌ Get Products Error:", error);
      return Boom.internal(error.message);
    }
  },

  // CREATE (Logic Lama dengan Upload)
  async createProduct(request, h) {
    try {
      // Karena multipart, payload fields mungkin perlu diparsing jika bentuknya JSON string
      const payload = request.payload;

      const sku = payload.sku;
      const name = payload.name;
      const price = payload.price;
      const category_id = payload.category_id;
      const description = payload.description || "";
      const min_stock = payload.min_stock || 0;
      const tag = payload.tag || null;
      const external_link = payload.external_link || null;

      // Handle Colors (dikirim sebagai JSON string dari frontend FormData)
      let colors = [];
      if (payload.colors) {
        try {
          colors = JSON.parse(payload.colors);
        } catch (e) {
          colors = []; // Fallback
        }
      }

      if (!sku || !name || !price || !category_id) {
        return Boom.badRequest(
          "Data tidak lengkap (SKU, Nama, Harga, Kategori wajib diisi)"
        );
      }

      // Handle Image Upload
      let imageFilename = null;
      if (payload.image) {
        imageFilename = await handleFileUpload(payload.image, sku);
      }

      const newProduct = await Product.create({
        sku,
        name,
        description,
        price,
        category_id,
        min_stock,
        tag,
        external_link,
        image: imageFilename, // Simpan nama file
        is_active: "yes",
      });

      if (colors && Array.isArray(colors) && colors.length > 0) {
        const colorData = colors.map((colorName) => ({
          product_id: newProduct.id,
          name: colorName,
          code: getColorHex(colorName),
          is_active: "yes",
        }));
        await Color.bulkCreate(colorData);
      }

      const fullProduct = await Product.findByPk(newProduct.id, {
        include: [Category, Color],
      });

      // LOG SUCCESS
      await logActivity(
        request,
        "Product",
        "Create",
        `Membuat produk: ${name} (${sku})`,
        "Success"
      );

      return h
        .response({ message: "Produk berhasil dibuat", data: fullProduct })
        .code(201);
    } catch (error) {
      console.error("❌ Create Error:", error);
      return Boom.internal(error.message);
    }
  },

  // UPDATE (Logic Lama dengan Ganti Gambar)
  async updateProduct(request, h) {
    try {
      const { id } = request.params;
      const payload = request.payload;

      const product = await Product.findByPk(id);
      if (!product) return Boom.notFound("Product not found");

      // Handle Image Logic
      let newImageFilename = product.image; // Default pakai yang lama

      // Jika ada file baru diupload
      if (payload.image && payload.image.hapi && payload.image.hapi.filename) {
        // 1. Upload file baru
        newImageFilename = await handleFileUpload(
          payload.image,
          payload.sku || product.sku
        );

        // 2. Hapus file lama jika ada
        if (product.image) {
          deleteFile(product.image);
        }
      }

      // Parsing JSON fields dari FormData
      let colors = [];
      if (payload.colors) {
        try {
          colors = JSON.parse(payload.colors);
        } catch (e) {}
      }
      let hardDeleteColorIds = [];
      if (payload.hardDeleteColorIds) {
        try {
          hardDeleteColorIds = JSON.parse(payload.hardDeleteColorIds);
        } catch (e) {}
      }

      // Update Data Produk Utama
      await product.update({
        sku: payload.sku,
        name: payload.name,
        description: payload.description,
        price: payload.price,
        category_id: payload.category_id,
        min_stock: payload.min_stock,
        tag: payload.tag || null,
        external_link: payload.external_link || null,
        image: newImageFilename,
      });

      // 2. HARD DELETE PROCESS COLORS
      if (hardDeleteColorIds.length > 0) {
        await Color.destroy({
          where: { id: hardDeleteColorIds, product_id: id },
        });
      }

      // 3. SYNC WARNA
      if (colors.length > 0) {
        const existingColors = await Color.findAll({
          where: { product_id: id },
        });
        const incomingColorsLower = colors.map((c) => c.toLowerCase().trim());

        for (const colorName of colors) {
          const normalized = colorName.toLowerCase().trim();
          const found = existingColors.find(
            (c) => c.name.toLowerCase().trim() === normalized
          );
          if (found) {
            if (found.is_active === "no")
              await found.update({
                is_active: "yes",
                code: getColorHex(colorName),
              });
          } else {
            await Color.create({
              product_id: id,
              name: colorName,
              code: getColorHex(colorName),
              is_active: "yes",
            });
          }
        }
        for (const dbColor of existingColors) {
          const dbNameNorm = dbColor.name.toLowerCase().trim();
          if (
            !incomingColorsLower.includes(dbNameNorm) &&
            dbColor.is_active === "yes"
          ) {
            await dbColor.update({ is_active: "no" });
          }
        }
      }

      // LOG SUCCESS
      await logActivity(
        request,
        "Product",
        "Update",
        `Update produk ID ${id}`,
        "Success"
      );

      return h.response({ message: "Produk berhasil diperbarui" }).code(200);
    } catch (error) {
      console.error("❌ Update Error:", error);
      return Boom.internal(error.message);
    }
  },

  // DELETE PRODUCT (Logic Lama)
  async deleteProduct(request, h) {
    try {
      const { id } = request.params;
      const product = await Product.findByPk(id);
      if (!product) return Boom.notFound("Product not found");

      if (product.is_active === "yes") {
        // Soft Delete (Archive) - File tetap disimpan
        await product.update({ is_active: "no" });

        // LOG SUCCESS
        await logActivity(
          request,
          "Product",
          "Archive",
          `Arsip produk ID ${id}`,
          "Success"
        );

        return h.response({ message: "Produk berhasil diarsipkan" }).code(200);
      } else {
        // Hard Delete - Hapus File Foto
        if (product.image) {
          deleteFile(product.image);
        }

        await Color.destroy({ where: { product_id: id } });
        await product.destroy();

        // LOG SUCCESS
        await logActivity(
          request,
          "Product",
          "Delete",
          `Hapus permanen produk ID ${id}`,
          "Success"
        );

        return h
          .response({
            message: "Produk dihapus permanen dari database & file storage",
          })
          .code(200);
      }
    } catch (error) {
      return Boom.internal(error.message);
    }
  },

  // RESTORE PRODUCT (Logic Lama)
  async restoreProduct(request, h) {
    try {
      const { id } = request.params;
      const product = await Product.findByPk(id);
      if (!product) return Boom.notFound("Product not found");

      await product.update({ is_active: "yes" });

      // LOG SUCCESS
      await logActivity(
        request,
        "Product",
        "Restore",
        `Memulihkan produk ID ${id}`,
        "Success"
      );

      return h.response({ message: "Produk berhasil dipulihkan" }).code(200);
    } catch (error) {
      return Boom.internal(error.message);
    }
  },
};
