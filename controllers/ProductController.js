import Product from "../models/products.js";
import Category from "../models/categories.js";
import Color from "../models/colors.js";
import Boom from "@hapi/boom";

// --- HELPER: COMPLETE COLOR HEX MAP (INDONESIA & ENGLISH) ---
const getColorHex = (colorName) => {
  if (!colorName) return "#000000";

  // Normalisasi input: huruf kecil & hapus spasi
  const name = colorName.toLowerCase().trim();

  // Jika input sudah berupa Hex Code (contoh: #123456), langsung kembalikan
  if (name.startsWith("#")) return name;

  const colorMap = {
    // --- BAHASA INDONESIA (Common & Translations) ---
    merah: "#FF0000",
    "merah tua": "#8B0000", // DarkRed
    "merah hati": "#800000", // Maroon
    marun: "#800000",
    "merah muda": "#FFC0CB", // Pink
    "merah bata": "#B22222", // FireBrick
    jambu: "#FF69B4", // HotPink
    salem: "#FA8072", // Salmon

    kuning: "#FFFF00",
    "kuning muda": "#FFFFE0", // LightYellow
    "kuning kunyit": "#FFD700", // Gold/Turmeric
    emas: "#FFD700",
    oranye: "#FFA500",
    jingga: "#FFA500",

    hijau: "#008000",
    "hijau muda": "#90EE90", // LightGreen
    "hijau tua": "#006400", // DarkGreen
    "hijau lumut": "#556B2F", // DarkOliveGreen
    "hijau botol": "#006400",
    "hijau tosca": "#1abc9c", // Common Flat UI Tosca
    tosca: "#40E0D0", // Turquoise
    toska: "#40E0D0",
    zaitun: "#808000", // Olive
    limau: "#00FF00", // Lime

    biru: "#0000FF",
    "biru muda": "#ADD8E6", // LightBlue
    "biru langit": "#87CEEB", // SkyBlue
    "biru tua": "#00008B", // DarkBlue
    "biru dongker": "#000080", // Navy
    navy: "#000080",
    "biru laut": "#00BFFF", // DeepSkyBlue
    "biru tosca": "#00CED1", // DarkTurquoise
    nila: "#4B0082", // Indigo

    ungu: "#800080",
    "ungu muda": "#EE82EE", // Violet
    lavender: "#E6E6FA",
    fuchsia: "#FF00FF",
    magenta: "#FF00FF",

    hitam: "#000000",
    putih: "#FFFFFF",
    "abu-abu": "#808080",
    abu: "#808080",
    "abu muda": "#D3D3D3", // LightGray
    "abu tua": "#A9A9A9", // DarkGray
    perak: "#C0C0C0", // Silver
    silver: "#C0C0C0",

    coklat: "#A52A2A",
    cokelat: "#A52A2A",
    "coklat muda": "#DEB887", // BurlyWood
    "coklat tua": "#8B4513", // SaddleBrown
    krem: "#F5F5DC", // Beige
    gading: "#FFFFF0", // Ivory
    khaki: "#F0E68C",
    tan: "#D2B48C",

    // --- ENGLISH STANDARD (W3C / CSS COLORS) ---
    // Reds
    indianred: "#CD5C5C",
    lightcoral: "#F08080",
    salmon: "#FA8072",
    darksalmon: "#E9967A",
    lightsalmon: "#FFA07A",
    crimson: "#DC143C",
    red: "#FF0000",
    firebrick: "#B22222",
    darkred: "#8B0000",

    // Pinks
    pink: "#FFC0CB",
    lightpink: "#FFB6C1",
    hotpink: "#FF69B4",
    deeppink: "#FF1493",
    mediumvioletred: "#C71585",
    palevioletred: "#DB7093",

    // Oranges
    coral: "#FF7F50",
    tomato: "#FF6347",
    orangered: "#FF4500",
    darkorange: "#FF8C00",
    orange: "#FFA500",
    gold: "#FFD700",

    // Yellows
    yellow: "#FFFF00",
    lightyellow: "#FFFFE0",
    lemonchiffon: "#FFFACD",
    lightgoldenrodyellow: "#FAFAD2",
    papayawhip: "#FFEFD5",
    moccasin: "#FFE4B5",
    peachpuff: "#FFDAB9",
    palegoldenrod: "#EEE8AA",
    khaki: "#F0E68C",
    darkkhaki: "#BDB76B",

    // Purples
    lavender: "#E6E6FA",
    thistle: "#D8BFD8",
    plum: "#DDA0DD",
    violet: "#EE82EE",
    orchid: "#DA70D6",
    fuchsia: "#FF00FF",
    magenta: "#FF00FF",
    mediumorchid: "#BA55D3",
    mediumpurple: "#9370DB",
    rebeccapurple: "#663399",
    blueviolet: "#8A2BE2",
    darkviolet: "#9400D3",
    darkorchid: "#9932CC",
    darkmagenta: "#8B008B",
    purple: "#800080",
    indigo: "#4B0082",
    slateblue: "#6A5ACD",
    darkslateblue: "#483D8B",

    // Greens
    greenyellow: "#ADFF2F",
    chartreuse: "#7FFF00",
    lawngreen: "#7CFC00",
    lime: "#00FF00",
    limegreen: "#32CD32",
    palegreen: "#98FB98",
    lightgreen: "#90EE90",
    mediumspringgreen: "#00FA9A",
    springgreen: "#00FF7F",
    mediumseagreen: "#3CB371",
    seagreen: "#2E8B57",
    forestgreen: "#228B22",
    green: "#008000",
    darkgreen: "#006400",
    yellowgreen: "#9ACD32",
    olivedrab: "#6B8E23",
    olive: "#808000",
    darkolivegreen: "#556B2F",
    mediumaquamarine: "#66CDAA",
    darkseagreen: "#8FBC8F",
    lightseagreen: "#20B2AA",
    darkcyan: "#008B8B",
    teal: "#008080",

    // Blues / Cyans
    aqua: "#00FFFF",
    cyan: "#00FFFF",
    lightcyan: "#E0FFFF",
    paleturquoise: "#AFEEEE",
    aquamarine: "#7FFFD4",
    turquoise: "#40E0D0",
    mediumturquoise: "#48D1CC",
    darkturquoise: "#00CED1",
    cadetblue: "#5F9EA0",
    steelblue: "#4682B4",
    lightsteelblue: "#B0C4DE",
    powderblue: "#B0E0E6",
    lightblue: "#ADD8E6",
    skyblue: "#87CEEB",
    lightskyblue: "#87CEFA",
    deepskyblue: "#00BFFF",
    dodgerblue: "#1E90FF",
    cornflowerblue: "#6495ED",
    mediumslateblue: "#7B68EE",
    royalblue: "#4169E1",
    blue: "#0000FF",
    mediumblue: "#0000CD",
    darkblue: "#00008B",
    navy: "#000080",
    midnightblue: "#191970",

    // Browns
    cornsilk: "#FFF8DC",
    blanchedalmond: "#FFEBCD",
    bisque: "#FFE4C4",
    navajowhite: "#FFDEAD",
    wheat: "#F5DEB3",
    burlywood: "#DEB887",
    tan: "#D2B48C",
    rosybrown: "#BC8F8F",
    sandybrown: "#F4A460",
    goldenrod: "#DAA520",
    darkgoldenrod: "#B8860B",
    peru: "#CD853F",
    chocolate: "#D2691E",
    saddlebrown: "#8B4513",
    sienna: "#A0522D",
    brown: "#A52A2A",
    maroon: "#800000",

    // Whites / Grays / Blacks
    white: "#FFFFFF",
    snow: "#FFFAFA",
    honeydew: "#F0FFF0",
    mintcream: "#F5FFFA",
    azure: "#F0FFFF",
    aliceblue: "#F0F8FF",
    ghostwhite: "#F8F8FF",
    whitesmoke: "#F5F5F5",
    seashell: "#FFF5EE",
    beige: "#F5F5DC",
    oldlace: "#FDF5E6",
    floralwhite: "#FFFAF0",
    ivory: "#FFFFF0",
    antiquewhite: "#FAEBD7",
    linen: "#FAF0E6",
    lavenderblush: "#FFF0F5",
    mistyrose: "#FFE4E1",
    gainsboro: "#DCDCDC",
    lightgray: "#D3D3D3",
    lightgrey: "#D3D3D3",
    silver: "#C0C0C0",
    darkgray: "#A9A9A9",
    darkgrey: "#A9A9A9",
    gray: "#808080",
    grey: "#808080",
    dimgray: "#696969",
    dimgrey: "#696969",
    lightslategray: "#778899",
    lightslategrey: "#778899",
    slategray: "#708090",
    slategrey: "#708090",
    darkslategray: "#2F4F4F",
    darkslategrey: "#2F4F4F",
    black: "#000000",
  };

  // Cek apakah ada di map
  if (colorMap[name]) return colorMap[name];

  // Default fallback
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
      const { sku, name, description, price, category_id, colors, min_stock } =
        request.payload;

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
        min_stock: min_stock || 0, // Default 0 jika tidak diisi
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

  // UPDATE
  async updateProduct(request, h) {
    try {
      const { id } = request.params;
      const {
        sku,
        name,
        description,
        price,
        category_id,
        colors,
        hardDeleteColorIds,
        min_stock,
      } = request.payload;

      const product = await Product.findByPk(id);
      if (!product) return Boom.notFound("Product not found");

      // Update Data Produk Utama
      await product.update({
        sku,
        name,
        description,
        price,
        category_id,
        min_stock: min_stock !== undefined ? min_stock : product.min_stock, // Update jika ada nilai
      });

      // 2. HARD DELETE PROCESS
      if (
        hardDeleteColorIds &&
        Array.isArray(hardDeleteColorIds) &&
        hardDeleteColorIds.length > 0
      ) {
        await Color.destroy({
          where: { id: hardDeleteColorIds, product_id: id },
        });
      }

      // 3. SYNC WARNA
      if (typeof colors !== "undefined" && Array.isArray(colors)) {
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
