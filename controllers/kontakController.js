import fs from "fs";
import path from "path";
import Boom from "@hapi/boom";
import { KontakModel } from "../models/kontakModels.js";
import { fileURLToPath } from "url";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Tentukan Folder Penyimpanan
const FOLDER_NAME = "Kontak";
// Path fisik di server: D:\Projek...\assets\Kontak
const UPLOAD_DIR = path.join(__dirname, "..", "assets", FOLDER_NAME);

// Buat folder jika belum ada
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// 2. Fungsi Helper: Hapus File Fisik
const deleteFile = (dbPath) => {
  if (!dbPath) return;

  // DB mungkin menyimpan "/assets/Kontak/file.png" ATAU cuma "file.png"
  // Kita ambil nama filenya saja untuk keamanan
  const fileName = path.basename(dbPath);
  const fullPath = path.join(UPLOAD_DIR, fileName);

  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
      console.log(`[Kontak] Deleted old image: ${fullPath}`);
    } catch (err) {
      console.error(`[Kontak] Failed to delete image: ${fullPath}`, err);
    }
  } else {
    console.log(`[Kontak] File not found to delete: ${fullPath}`);
  }
};

// 3. Fungsi Helper: Simpan File Baru
const saveFile = (file) => {
  if (!file || !file.hapi || !file.hapi.filename) return null;

  const filename = file.hapi.filename;
  const ext = path.extname(filename).toLowerCase();

  // Validasi ekstensi sederhana
  if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
    throw new Error("Invalid image format");
  }

  // Generate nama unik
  const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
  const uploadPath = path.join(UPLOAD_DIR, uniqueName);
  const fileStream = fs.createWriteStream(uploadPath);

  return new Promise((resolve, reject) => {
    file.pipe(fileStream);
    file.on("error", (err) => reject(err));
    file.on("end", () => {
      // KITA SIMPAN PATH RELATIF WEB AGAR MUDAH DI FRONTEND
      // Contoh: /assets/Kontak/123123-123.png
      resolve(`/assets/${FOLDER_NAME}/${uniqueName}`);
    });
  });
};

export const KontakController = {
  async getAll(request, h) {
    const data = await KontakModel.getAll();
    return h.response({ success: true, data }).code(200);
  },

  async getActive(request, h) {
    const data = await KontakModel.getActive();
    return h.response({ success: true, data }).code(200);
  },

  async getById(request, h) {
    const data = await KontakModel.getById(request.params.id);
    if (!data) return Boom.notFound("Data not found");
    return h.response({ success: true, data }).code(200);
  },

  async create(request, h) {
    try {
      const payload = request.payload;

      // Handle Image Upload
      let imagePath = null;
      if (payload.cta_image_path && payload.cta_image_path.hapi) {
        imagePath = await saveFile(payload.cta_image_path);
      }

      const data = {
        cta_title: payload.cta_title,
        cta_description: payload.cta_description,
        cta_button_text: payload.cta_button_text,
        cta_link: payload.cta_link,
        cta_image_path: imagePath, // Path web (/assets/...) atau null

        gallery_title: payload.gallery_title,
        gallery_subtitle: payload.gallery_subtitle,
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

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Create Kontak",
        `Membuat konten Kontak baru`,
        "Success"
      );

      return h
        .response({
          success: true,
          message: "Created successfully",
          id: insertId,
        })
        .code(201);
    } catch (err) {
      console.error(err);
      return Boom.badImplementation(err.message);
    }
  },

  async update(request, h) {
    try {
      const id = request.params.id;
      const payload = request.payload;

      // 1. Ambil data lama dari DB
      const oldData = await KontakModel.getById(id);
      if (!oldData) return Boom.notFound("Data not found");

      let finalImagePath = oldData.cta_image_path; // Default: Pakai gambar lama

      // 2. Cek apakah ada file baru yang diupload
      if (payload.cta_image_path && payload.cta_image_path.hapi) {
        // A. Hapus file lama jika ada
        if (oldData.cta_image_path) {
          deleteFile(oldData.cta_image_path);
        }
        // B. Simpan file baru
        finalImagePath = await saveFile(payload.cta_image_path);
      }
      // Jika payload.cta_image_path dikirim tapi bukan file (misal string "null" atau undefined dari form),
      // kita tetap pertahankan finalImagePath = oldData.cta_image_path di atas.

      const data = {
        cta_title: payload.cta_title,
        cta_description: payload.cta_description,
        cta_button_text: payload.cta_button_text,
        cta_link: payload.cta_link,
        cta_image_path: finalImagePath, // Path baru atau Path lama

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

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Update Kontak",
        `Update konten Kontak ID ${id}`,
        "Success"
      );

      return h
        .response({ success: true, message: "Updated successfully" })
        .code(200);
    } catch (err) {
      console.error(err);
      return Boom.badImplementation(err.message);
    }
  },

  async remove(request, h) {
    try {
      const id = request.params.id;
      const item = await KontakModel.getById(id);

      if (!item) return Boom.notFound("Data not found");
      if (item.is_active === "digunakan") {
        return Boom.badRequest(
          "Cannot delete active content. Please switch active content first."
        );
      }

      // Hapus File Fisik
      if (item.cta_image_path) {
        deleteFile(item.cta_image_path);
      }

      // Hapus Data DB
      await KontakModel.delete(id);

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Delete Kontak",
        `Hapus konten Kontak ID ${id}`,
        "Success"
      );

      return h
        .response({ success: true, message: "Deleted successfully" })
        .code(200);
    } catch (err) {
      console.error(err);
      return Boom.badImplementation(err.message);
    }
  },
};
