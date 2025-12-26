import fs from "fs";
import path from "path";
import Boom from "@hapi/boom";
import { TentangModel } from "../models/tentangModels.js";
import { fileURLToPath } from "url";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Setup Folder
const FOLDER_NAME = "TentangKami";
const UPLOAD_DIR = path.join(__dirname, "..", "assets", FOLDER_NAME);

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// 2. Helper: Delete File
const deleteFile = (relativePath) => {
  if (!relativePath) return;
  const fileName = path.basename(relativePath);
  const fullPath = path.join(UPLOAD_DIR, fileName);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
      console.log(`Deleted: ${fullPath}`);
    } catch (e) {
      console.error(`Error deleting file: ${e.message}`);
    }
  }
};

// 3. Helper: Save File
const saveFile = (file) => {
  if (!file || !file.hapi || !file.hapi.filename) return null;

  const filename = file.hapi.filename;
  const ext = path.extname(filename).toLowerCase();
  const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
  const uploadPath = path.join(UPLOAD_DIR, uniqueName);

  const fileStream = fs.createWriteStream(uploadPath);
  return new Promise((resolve, reject) => {
    file.pipe(fileStream);
    file.on("error", reject);
    file.on("end", () => resolve(`/assets/${FOLDER_NAME}/${uniqueName}`));
  });
};

export const TentangController = {
  async getAll(request, h) {
    const data = await TentangModel.getAll();
    return h.response({ success: true, data }).code(200);
  },

  async getActive(request, h) {
    const data = await TentangModel.getActive();
    return h.response({ success: true, data }).code(200);
  },

  async getById(request, h) {
    const data = await TentangModel.getById(request.params.id);
    if (!data) return Boom.notFound();
    return h.response({ success: true, data }).code(200);
  },

  async create(request, h) {
    try {
      const payload = request.payload;

      let imagePath = null;
      // Cek apakah ada file yang diupload
      if (payload.image_path && payload.image_path.hapi) {
        imagePath = await saveFile(payload.image_path);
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
        image_path: imagePath,
        cta_title: payload.cta_title,
        cta_text: payload.cta_text,
        is_active: payload.is_active || "tidak_digunakan",
      };

      if (data.is_active === "digunakan") {
        await TentangModel.deactivateAllExcept(null);
      }

      const insertId = await TentangModel.create(data);

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Create Tentang Kami",
        `Membuat konten Tentang Kami baru`,
        "Success"
      );

      return h.response({ success: true, id: insertId }).code(201);
    } catch (err) {
      console.error(err);
      return Boom.badImplementation(err.message);
    }
  },

  async update(request, h) {
    try {
      const id = request.params.id;
      const payload = request.payload;

      // 1. Ambil data lama dari DB untuk mendapatkan path gambar lama
      const oldData = await TentangModel.getById(id);
      if (!oldData) return Boom.notFound("Data not found");

      let finalImagePath = oldData.image_path;

      // 2. Logic Ganti Foto:
      // Hanya lakukan jika payload.image_path ada DAN memiliki properti .hapi (artinya itu file binary baru)
      if (payload.image_path && payload.image_path.hapi) {
        // Hapus foto lama jika ada
        if (oldData.image_path) {
          deleteFile(oldData.image_path);
        }
        // Simpan foto baru
        finalImagePath = await saveFile(payload.image_path);
      }
      // Jika tidak ada file baru, finalImagePath tetap menggunakan oldData.image_path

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
        image_path: finalImagePath, // Path yang sudah diputuskan (baru atau lama)
        cta_title: payload.cta_title,
        cta_text: payload.cta_text,
        is_active: payload.is_active,
      };

      // Jika user mengaktifkan item ini, matikan item lainnya
      if (data.is_active === "digunakan") {
        await TentangModel.deactivateAllExcept(id);
      }

      await TentangModel.update(id, data);

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Update Tentang Kami",
        `Update konten ID ${id}`,
        "Success"
      );

      return h
        .response({
          success: true,
          message: "Updated successfully",
          image: finalImagePath,
        })
        .code(200);
    } catch (err) {
      console.error("Update Error:", err);
      return Boom.badImplementation(err.message);
    }
  },

  async remove(request, h) {
    try {
      const id = request.params.id;
      const item = await TentangModel.getById(id);

      if (!item) return Boom.notFound();
      if (item.is_active === "digunakan")
        return Boom.badRequest(
          "Tidak bisa menghapus data yang sedang Aktif (Digunakan)."
        );

      // Hapus Foto fisik
      if (item.image_path) {
        deleteFile(item.image_path);
      }

      await TentangModel.delete(id);

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Delete Tentang Kami",
        `Hapus konten ID ${id}`,
        "Success"
      );

      return h.response({ success: true, message: "Deleted" }).code(200);
    } catch (err) {
      console.error(err);
      return Boom.badImplementation(err.message);
    }
  },

  async uploadImage(request, h) {
    const file = request.payload.file;
    if (!file) return Boom.badRequest("No file uploaded");
    const pathUrl = await saveFile(file);
    return { success: true, path: pathUrl };
  },
};
