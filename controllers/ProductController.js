import Product from "../models/products.js";
import Category from "../models/categories.js";
import Color from "../models/colors.js";
import Boom from "@hapi/boom";

// Helper Hex Code
const getColorHex = (colorName) => {
  if (!colorName) return "#000000";
  const name = colorName.toLowerCase().trim();
  const colorMap = {
    merah: "#FF0000",
    kuning: "#FFFF00",
    hijau: "#008000",
    biru: "#0000FF",
    hitam: "#000000",
    putih: "#FFFFFF",
    "abu-abu": "#808080",
    coklat: "#A52A2A",
    ungu: "#800080",
    "merah muda": "#FFC0CB",
    pink: "#FFC0CB",
    oranye: "#FFA500",
    orange: "#FFA500",
    emas: "#FFD700",
    gold: "#FFD700",
    silver: "#C0C0C0",
    navy: "#000080",
    maroon: "#800000",
    tosca: "#40E0D0",
    cream: "#FFFDD0",
  };
  if (colorMap[name]) return colorMap[name];
  if (name.startsWith("#")) return name;
  return "#000000";
};

export const ProductController = {
  // GET (Wajib menampilkan semua warna termasuk yang is_active='no' agar bisa diedit)
  async getProducts(request, h) {
    try {
      const products = await Product.findAll({
        include: [
          { model: Category, attributes: ["id", "name"] },
          {
            model: Color,
            attributes: ["id", "name", "code", "is_active"],
            required: false, // Left Join: Ambil produk meski tidak ada warna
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

  // CREATE
  async createProduct(request, h) {
    try {
      const { sku, name, description, price, category_id, colors } =
        request.payload;

      // Validasi
      if (!sku || !name || !price || !category_id) {
        return Boom.badRequest(
          "Data tidak lengkap (SKU, Nama, Harga, Kategori wajib diisi)"
        );
      }

      const newProduct = await Product.create({
        sku,
        name,
        description: description || "",
        price,
        category_id,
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

      return h
        .response({ message: "Produk berhasil dibuat", data: fullProduct })
        .code(201);
    } catch (error) {
      console.error("❌ Create Error:", error);
      return Boom.internal(error.message);
    }
  },

  // UPDATE (LOGIKA INTI SOFT DELETE & HARD DELETE)
  async updateProduct(request, h) {
    try {
      const { id } = request.params;
      const {
        sku,
        name,
        description,
        price,
        category_id,
        colors, // Array string ["Merah", "Biru"] (Warna yang ingin AKTIF)
        hardDeleteColorIds, // Array Integer [1, 5] (ID warna yang ingin DIHAPUS PERMANEN)
      } = request.payload;

      const product = await Product.findByPk(id);
      if (!product) return Boom.notFound("Product not found");

      // 1. Update Data Produk Utama
      await product.update({ sku, name, description, price, category_id });

      // 2. HARD DELETE PROCESS (Hapus permanen warna yang diminta dari Frontend)
      if (
        hardDeleteColorIds &&
        Array.isArray(hardDeleteColorIds) &&
        hardDeleteColorIds.length > 0
      ) {
        await Color.destroy({
          where: {
            id: hardDeleteColorIds,
            product_id: id, // Security: Pastikan hanya menghapus milik produk ini
          },
        });
      }

      // 3. SYNC WARNA (Create, Restore, atau Soft Delete)
      if (typeof colors !== "undefined" && Array.isArray(colors)) {
        // Ambil sisa warna di database setelah proses hard delete
        const existingColors = await Color.findAll({
          where: { product_id: id },
        });

        const incomingColorsLower = colors.map((c) => c.toLowerCase().trim());

        // A. LOOPING UNTUK CREATE ATAU REACTIVATE (RESTORE)
        for (const colorName of colors) {
          const normalized = colorName.toLowerCase().trim();
          const found = existingColors.find(
            (c) => c.name.toLowerCase().trim() === normalized
          );

          if (found) {
            // Jika sudah ada tapi statusnya 'no' (soft deleted), pulihkan (Restore)
            // Ini menangani kasus user memindahkan dari 'Terarsip' kembali ke 'Aktif'
            if (found.is_active === "no") {
              await found.update({
                is_active: "yes",
                code: getColorHex(colorName),
              });
            }
          } else {
            // Jika belum ada sama sekali, buat baru
            await Color.create({
              product_id: id,
              name: colorName,
              code: getColorHex(colorName),
              is_active: "yes",
            });
          }
        }

        // B. LOOPING UNTUK SOFT DELETE (WARNA YANG HILANG DARI LIST ACTIVE)
        for (const dbColor of existingColors) {
          const dbNameNorm = dbColor.name.toLowerCase().trim();

          // Jika warna di DB (yang aktif) TIDAK ADA di list payload baru, maka matikan (Soft Delete)
          if (!incomingColorsLower.includes(dbNameNorm)) {
            if (dbColor.is_active === "yes") {
              await dbColor.update({ is_active: "no" });
            }
          }
        }
      }

      return h.response({ message: "Produk berhasil diperbarui" }).code(200);
    } catch (error) {
      console.error("❌ Update Error:", error);
      return Boom.internal(error.message);
    }
  },

  // DELETE PRODUCT
  async deleteProduct(request, h) {
    try {
      const { id } = request.params;
      const product = await Product.findByPk(id);
      if (!product) return Boom.notFound("Product not found");

      if (product.is_active === "yes") {
        await product.update({ is_active: "no" });
        return h.response({ message: "Produk berhasil diarsipkan" }).code(200);
      } else {
        await Color.destroy({ where: { product_id: id } });
        await product.destroy();
        return h
          .response({ message: "Produk dihapus permanen dari database" })
          .code(200);
      }
    } catch (error) {
      return Boom.internal(error.message);
    }
  },

  // RESTORE PRODUCT
  async restoreProduct(request, h) {
    try {
      const { id } = request.params;
      const product = await Product.findByPk(id);
      if (!product) return Boom.notFound("Product not found");

      await product.update({ is_active: "yes" });

      return h.response({ message: "Produk berhasil dipulihkan" }).code(200);
    } catch (error) {
      return Boom.internal(error.message);
    }
  },
};
