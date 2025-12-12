import fs from "fs";
import path from "path";
import Boom from "@hapi/boom";
import { KontakModel } from "../models/kontakModels.js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Folder Upload (Hanya untuk CTA Image)
const FOLDER_NAME = "Kontak";
const UPLOAD_DIR = path.join(__dirname, "..", "assets", FOLDER_NAME);

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Helper: Bersihkan Path (Hanya nama file)
const cleanPath = (fullPath) => {
  if (fullPath && fullPath.includes(`/assets/${FOLDER_NAME}/`)) {
    return path.basename(fullPath);
  }
  return fullPath;
};

// Helper: Format Response (Hanya untuk cta_image_path)
const formatResponse = (item) => {
  if (!item) return null;
  const formatted = { ...item };

  // Hanya CTA Image yang berupa file lokal
  if (
    formatted.cta_image_path &&
    !formatted.cta_image_path.startsWith("/assets/")
  ) {
    formatted.cta_image_path = `/assets/${FOLDER_NAME}/${formatted.cta_image_path}`;
  }

  return formatted;
};

export const KontakController = {
  async getAll(request, h) {
    const rows = await KontakModel.getAll();
    const data = rows.map((item) => formatResponse(item));
    return h.response({ success: true, data }).code(200);
  },

  async getActive(request, h) {
    const rawItem = await KontakModel.getActive();
    const data = formatResponse(rawItem);
    return h.response({ success: true, data }).code(200);
  },

  async getById(request, h) {
    const id = request.params.id;
    const rawItem = await KontakModel.getById(id);
    if (!rawItem)
      return h.response({ success: false, message: "Not found" }).code(404);
    const data = formatResponse(rawItem);
    return h.response({ success: true, data }).code(200);
  },

  async create(request, h) {
    try {
      const payload = request.payload || {};

      const data = {
        cta_title: payload.cta_title,
        cta_description: payload.cta_description,
        cta_button_text: payload.cta_button_text,
        cta_link: payload.cta_link,
        cta_image_path: cleanPath(payload.cta_image_path), // File Upload

        gallery_title: payload.gallery_title,
        gallery_subtitle: payload.gallery_subtitle,

        // Link Instagram (String biasa)
        gallery_1_link: payload.gallery_1_link,
        gallery_2_link: payload.gallery_2_link,
        gallery_3_link: payload.gallery_3_link,
        gallery_4_link: payload.gallery_4_link,

        is_active: payload.is_active || "tidak_digunakan",
      };

      if (data.is_active === "digunakan") {
        await KontakModel.deactivateAllExcept(null);
      }

      const insertId = await KontakModel.create(data);
      return h.response({ success: true, id: insertId }).code(201);
    } catch (err) {
      console.error(err);
      throw Boom.internal(err.message);
    }
  },

  async update(request, h) {
    try {
      const id = request.params.id;
      const payload = request.payload || {};

      const data = {
        cta_title: payload.cta_title,
        cta_description: payload.cta_description,
        cta_button_text: payload.cta_button_text,
        cta_link: payload.cta_link,
        cta_image_path: cleanPath(payload.cta_image_path),

        gallery_title: payload.gallery_title,
        gallery_subtitle: payload.gallery_subtitle,

        gallery_1_link: payload.gallery_1_link,
        gallery_2_link: payload.gallery_2_link,
        gallery_3_link: payload.gallery_3_link,
        gallery_4_link: payload.gallery_4_link,

        is_active: payload.is_active,
      };

      if (data.is_active === "digunakan") {
        await KontakModel.deactivateAllExcept(id);
      }

      await KontakModel.update(id, data);
      return h.response({ success: true, message: "Updated" }).code(200);
    } catch (err) {
      console.error(err);
      throw Boom.internal(err.message);
    }
  },

  async remove(request, h) {
    try {
      const id = request.params.id;
      const item = await KontakModel.getById(id);

      if (!item)
        return h.response({ success: false, message: "Not found" }).code(404);
      if (item.is_active === "digunakan") {
        return h
          .response({ success: false, message: "Sedang digunakan" })
          .code(400);
      }

      // Hapus file fisik (Hanya CTA Image)
      if (item.cta_image_path) {
        let filename = item.cta_image_path;
        if (filename.includes("/")) filename = path.basename(filename);
        const filePath = path.join(UPLOAD_DIR, filename);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }

      await KontakModel.delete(id);
      return h.response({ success: true, message: "Deleted" }).code(200);
    } catch (err) {
      console.error(err);
      throw Boom.internal(err.message);
    }
  },

  async uploadImage(request, h) {
    try {
      const data = request.payload;
      const file = data.file;
      if (!file || !file.hapi) return Boom.badRequest("File required");

      const filename = file.hapi.filename;
      const ext = path.extname(filename).toLowerCase();
      if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext))
        return Boom.badRequest("Invalid image");

      const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
      const dest = path.join(UPLOAD_DIR, safeName);
      const fileStream = fs.createWriteStream(dest);

      await new Promise((resolve, reject) => {
        file.pipe(fileStream);
        file.on("end", resolve);
        file.on("error", reject);
      });

      return h
        .response({ success: true, path: `/assets/${FOLDER_NAME}/${safeName}` })
        .code(201);
    } catch (err) {
      console.error(err);
      throw Boom.internal(err.message);
    }
  },
};
