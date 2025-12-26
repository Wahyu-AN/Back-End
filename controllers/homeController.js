import fs from "fs";
import Path from "path";
import { HomeModel } from "../models/homeModels.js";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

// Ganti folder upload dari 'Header' menjadi 'Home'
const UPLOAD_FOLDER = "Home";
const UPLOAD_DIR = Path.join(Path.resolve(), "assets", UPLOAD_FOLDER);

// Helper sederhana untuk memformat output ke frontend
// Ini agar Database simpan nama file saja, tapi Frontend tetap dapat path lengkap
const formatResponse = (item) => {
  if (!item) return null;
  // Jika background_path tidak mengandung '/assets/', kita tambahkan manual
  // Ini menjaga kompatibilitas jika ada data lama yang masih pakai path lengkap
  if (item.background_path && !item.background_path.startsWith("/assets/")) {
    return {
      ...item,
      background_path: `/assets/${UPLOAD_FOLDER}/${item.background_path}`,
    };
  }
  return item;
};

export const HomeController = {
  // Get All
  async getAll(request, h) {
    const rawData = await HomeModel.getAll();
    // Format path sebelum dikirim ke frontend
    const data = rawData.map((item) => formatResponse(item));

    return h.response({
      success: true,
      data,
    });
  },

  // Get Active
  async getActive(request, h) {
    const rawData = await HomeModel.getActive();
    // Format path sebelum dikirim ke frontend
    const data = formatResponse(rawData);

    return h.response({
      success: true,
      data,
    });
  },

  // Get By ID
  async getById(request, h) {
    const id = request.params.id;
    const rawData = await HomeModel.getById(id);
    // Format path sebelum dikirim ke frontend
    const data = formatResponse(rawData);

    return h.response({
      success: true,
      data,
    });
  },

  // Create
  async create(request, h) {
    const data = request.payload || {};

    const fileStream = data.background || data.background_path;
    if (
      fileStream &&
      typeof fileStream === "object" &&
      fileStream.hapi &&
      fileStream.hapi.filename
    ) {
      // Pastikan direktori ada
      await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });

      const filename = `${Date.now()}_${fileStream.hapi.filename}`;
      const destPath = Path.join(UPLOAD_DIR, filename);

      // Proses penulisan file
      await new Promise((resolve, reject) => {
        const writeStream = fs.createWriteStream(destPath);
        fileStream.pipe(writeStream);
        writeStream.on("finish", resolve);
        writeStream.on("error", reject);
        fileStream.on("error", reject);
      });

      // --- PERBAIKAN DI SINI ---
      // Simpan HANYA nama file ke database, bukan path lengkap
      data.background_path = filename;
    }

    if (data.is_active === "digunakan") {
      await HomeModel.deactivateAllExcept(null);
    }

    const id = await HomeModel.create(data);

    // LOG SUCCESS
    await logActivity(
      request,
      "CMS",
      "Create Home Content",
      `Membuat konten Home baru`,
      "Success"
    );

    return h
      .response({
        success: true,
        message: "Berhasil ditambahkan",
        id,
      })
      .code(201);
  },

  // Update
  async update(request, h) {
    const id = request.params.id;
    const data = request.payload || {};

    // Ambil existing untuk mempertahankan background_path jika tidak ada file baru
    const existing = await HomeModel.getById(id);

    const fileStream = data.background || data.background_path;
    if (
      fileStream &&
      typeof fileStream === "object" &&
      fileStream.hapi &&
      fileStream.hapi.filename
    ) {
      // Pastikan direktori ada
      await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });

      const filename = `${Date.now()}_${fileStream.hapi.filename}`;
      const destPath = Path.join(UPLOAD_DIR, filename);

      // Proses penulisan file
      await new Promise((resolve, reject) => {
        const writeStream = fs.createWriteStream(destPath);
        fileStream.pipe(writeStream);
        writeStream.on("finish", resolve);
        writeStream.on("error", reject);
        fileStream.on("error", reject);
      });

      // --- PERBAIKAN DI SINI ---
      // Simpan HANYA nama file ke database
      data.background_path = filename;
    } else {
      // jika tidak ada file baru, pertahankan data lama
      data.background_path = existing ? existing.background_path : null;
    }

    if (data.is_active === "digunakan") {
      await HomeModel.deactivateAllExcept(id);
    }

    await HomeModel.update(id, data);

    // LOG SUCCESS
    await logActivity(
      request,
      "CMS",
      "Update Home Content",
      `Update konten Home ID ${id}`,
      "Success"
    );

    return h
      .response({
        success: true,
        message: "Berhasil diperbarui",
      })
      .code(200);
  },

  // Delete
  async delete(request, h) {
    const id = request.params.id;

    const existing = await HomeModel.getById(id);

    if (existing.is_active === "digunakan") {
      return h
        .response({
          success: false,
          message: "Tidak dapat menghapus data yang sedang digunakan",
        })
        .code(400);
    }

    await HomeModel.delete(id);

    // Optional: Hapus file fisik jika diperlukan (bisa ditambahkan nanti)

    // LOG SUCCESS
    await logActivity(
      request,
      "CMS",
      "Delete Home Content",
      `Hapus konten Home ID ${id}`,
      "Success"
    );

    return h
      .response({
        success: true,
        message: "Berhasil dihapus",
      })
      .code(200);
  },
};
