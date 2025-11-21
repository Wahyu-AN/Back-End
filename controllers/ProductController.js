import { ProductModel } from "../models/Product.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Boom from "@hapi/boom";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Folder Upload
const UPLOAD_DIR = path.join(__dirname, "..", "assets", "Product");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const ProductController = {
  async getProducts(request, h) {
    try {
      const products = await ProductModel.getAll();
      return h.response(products).code(200);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },

  async createProduct(request, h) {
    try {
      const { tag, title, price, external_link, image } = request.payload;

      let fileName = "";

      // Handle Image Upload
      if (image && image.hapi) {
        const originalName = image.hapi.filename;
        const ext = path.extname(originalName);
        fileName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;

        const filePath = path.join(UPLOAD_DIR, fileName);
        const fileStream = fs.createWriteStream(filePath);

        await new Promise((resolve, reject) => {
          image.pipe(fileStream);
          image.on("end", resolve);
          image.on("error", reject);
        });
      }

      await ProductModel.create({
        tag,
        tag_color: "blue", // Default color
        title,
        price,
        external_link,
        image_url: fileName,
      });

      return h.response({ msg: "Product Created Successfully" }).code(201);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },

  async deleteProduct(request, h) {
    try {
      const { id } = request.params;
      const product = await ProductModel.getById(id);

      if (!product) return Boom.notFound("Product not found");

      // Hapus file gambar fisik
      if (product.image_url) {
        const filePath = path.join(UPLOAD_DIR, product.image_url);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }

      await ProductModel.delete(id);
      return h.response({ msg: "Product Deleted" }).code(200);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },
};
