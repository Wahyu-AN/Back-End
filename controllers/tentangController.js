// controllers/tentangController.js
import fs from "fs";
import path from "path";
import Boom from "@hapi/boom";
import { TentangModel } from "../models/tentangModels.js";
import { fileURLToPath } from "url";

// ===============================
// FIX __dirname (ES Module)
// ===============================
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===============================
// Folder Upload
// ===============================
const FOLDER_NAME = "TentangKami";
const UPLOAD_DIR = path.join(__dirname, "..", "assets", FOLDER_NAME);

// Jika folder belum ada → buat
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ===============================
// HELPER: Format Response
// Agar DB bersih (cuma nama file), tapi Frontend terima path lengkap
// ===============================
const formatResponse = (item) => {
  if (!item) return null;
  // Jika ada image_path tapi belum ada '/assets/', tambahkan manual
  if (item.image_path && !item.image_path.startsWith("/assets/")) {
    return {
      ...item,
      image_path: `/assets/${FOLDER_NAME}/${item.image_path}`,
    };
  }
  return item;
};

export const TentangController = {
  // ===============================
  // GET semua data
  // ===============================
  async getAll(request, h) {
    const rows = await TentangModel.getAll();
    // Format path sebelum dikirim
    const data = rows.map((item) => formatResponse(item));
    return h.response({ success: true, data }).code(200);
  },

  // ===============================
  // GET data aktif
  // ===============================
  async getActive(request, h) {
    const rawItem = await TentangModel.getActive();
    const item = formatResponse(rawItem);
    return h.response({ success: true, data: item }).code(200);
  },

  // ===============================
  // GET by ID
  // ===============================
  async getById(request, h) {
    const id = request.params.id;
    const rawItem = await TentangModel.getById(id);

    if (!rawItem)
      return h.response({ success: false, message: "Not found" }).code(404);

    const item = formatResponse(rawItem);
    return h.response({ success: true, data: item }).code(200);
  },

  // ===============================
  // CREATE
  // ===============================
  async create(request, h) {
    try {
      const payload = request.payload || {};

      // LOGIC PEMBERSIHAN PATH
      // Jika payload mengirim path lengkap "/assets/TentangKami/abc.png",
      // kita ambil "abc.png" nya saja.
      let cleanImagePath = payload.image_path || null;
      if (
        cleanImagePath &&
        cleanImagePath.includes(`/assets/${FOLDER_NAME}/`)
      ) {
        cleanImagePath = path.basename(cleanImagePath);
      }

      const data = {
        title: payload.title,
        paragraph_1: payload.paragraph_1,
        paragraph_2: payload.paragraph_2,
        paragraph_3: payload.paragraph_3,
        features_title: payload.features_title,
        features_subtitle: payload.features_subtitle,
        feature_1_title: payload.feature_1_title,
        feature_1_text: payload.feature_1_text,
        feature_2_title: payload.feature_2_title,
        feature_2_text: payload.feature_2_text,
        feature_3_title: payload.feature_3_title,
        feature_3_text: payload.feature_3_text,
        image_path: cleanImagePath, // Simpan nama file saja
        cta_title: payload.cta_title,
        cta_text: payload.cta_text,
        is_active: payload.is_active || "tidak_digunakan",
      };

      // Jika ditandai aktif, matikan yang lain
      if (data.is_active === "digunakan") {
        await TentangModel.deactivateAllExcept(null);
      }

      const insertId = await TentangModel.create(data);
      return h.response({ success: true, id: insertId }).code(201);
    } catch (err) {
      console.error(err);
      throw Boom.internal(err.message);
    }
  },

  // ===============================
  // UPDATE
  // ===============================
  async update(request, h) {
    try {
      const id = request.params.id;
      const payload = request.payload || {};

      // LOGIC PEMBERSIHAN PATH
      let cleanImagePath = payload.image_path;
      if (
        cleanImagePath &&
        cleanImagePath.includes(`/assets/${FOLDER_NAME}/`)
      ) {
        cleanImagePath = path.basename(cleanImagePath);
      }

      const data = {
        title: payload.title,
        paragraph_1: payload.paragraph_1,
        paragraph_2: payload.paragraph_2,
        paragraph_3: payload.paragraph_3,
        features_title: payload.features_title,
        features_subtitle: payload.features_subtitle,
        feature_1_title: payload.feature_1_title,
        feature_1_text: payload.feature_1_text,
        feature_2_title: payload.feature_2_title,
        feature_2_text: payload.feature_2_text,
        feature_3_title: payload.feature_3_title,
        feature_3_text: payload.feature_3_text,
        image_path: cleanImagePath, // Simpan nama file saja
        cta_title: payload.cta_title,
        cta_text: payload.cta_text,
        is_active: payload.is_active,
      };

      // Jika ditandai aktif → nonaktifkan yang lain
      if (data.is_active === "digunakan") {
        await TentangModel.deactivateAllExcept(id);
      }

      await TentangModel.update(id, data);
      return h.response({ success: true, message: "Updated" }).code(200);
    } catch (err) {
      console.error(err);
      throw Boom.internal(err.message);
    }
  },

  // ===============================
  // DELETE
  // ===============================
  async remove(request, h) {
    try {
      const id = request.params.id;
      const item = await TentangModel.getById(id);

      if (!item)
        return h.response({ success: false, message: "Not found" }).code(404);

      if (item.is_active === "digunakan") {
        return h
          .response({
            success: false,
            message: "Tidak dapat menghapus data yang sedang digunakan",
          })
          .code(400);
      }

      // Jika ada image → hapus file
      // Karena di DB sekarang cuma "nama.png", kita harus gabung dengan UPLOAD_DIR
      if (item.image_path) {
        // Cek apakah path masih format lama (full path) atau format baru (nama file saja)
        let filename = item.image_path;
        if (filename.includes("/")) {
          filename = path.basename(filename);
        }

        const imageFile = path.join(UPLOAD_DIR, filename);
        if (fs.existsSync(imageFile)) {
          fs.unlinkSync(imageFile);
        }
      }

      await TentangModel.delete(id);
      return h.response({ success: true, message: "Deleted" }).code(200);
    } catch (err) {
      console.error(err);
      throw Boom.internal(err.message);
    }
  },

  // ===============================
  // UPLOAD GAMBAR
  // ===============================
  async uploadImage(request, h) {
    try {
      const data = request.payload;
      const file = data.file;

      if (!file || !file.hapi) return Boom.badRequest("File required");

      const filename = file.hapi.filename;
      const ext = path.extname(filename).toLowerCase();

      // Validasi ekstensi gambar
      const allowed = [".jpg", ".jpeg", ".png", ".webp"];
      if (!allowed.includes(ext)) {
        return Boom.badRequest("Only JPG, PNG, or WEBP allowed");
      }

      const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;

      const dest = path.join(UPLOAD_DIR, safeName);

      // Simpan file
      const fileStream = fs.createWriteStream(dest);

      await new Promise((resolve, reject) => {
        file.pipe(fileStream);
        file.on("end", resolve);
        file.on("error", reject);
      });

      // Path public yang dikirim ke frontend (PREVIEW)
      // Biarkan ini return path lengkap supaya Frontend bisa langsung menampilkan preview
      // Nanti saat CREATE/UPDATE dipanggil, controller akan membersihkannya.
      const publicPath = `/assets/${FOLDER_NAME}/${safeName}`;

      return h.response({ success: true, path: publicPath }).code(201);
    } catch (err) {
      console.error(err);
      throw Boom.internal(err.message);
    }
  },
};
