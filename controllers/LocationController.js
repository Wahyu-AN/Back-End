import Location from "../models/locations.js";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

// --- HELPER: SANITASI INPUT ---
// Mengubah string kosong "" menjadi null agar database tidak error
// (Tetap kita pakai ini agar data rapi)
const sanitizePayload = (payload) => {
  const data = { ...payload };

  const toFloatOrNull = (val) => (!val || val === "" ? null : parseFloat(val));
  const toStrOrNull = (val) => (!val || val === "" ? null : val);

  data.latitude = toFloatOrNull(data.latitude);
  data.longitude = toFloatOrNull(data.longitude);
  data.open_time = toStrOrNull(data.open_time);
  data.close_time = toStrOrNull(data.close_time);

  return data;
};

export const LocationController = {
  // =========================================
  // 1. CREATE LOCATION
  // =========================================
  async create(request, h) {
    try {
      // BERUBAH: Mengikuti gaya categoriesController
      // Kita ambil user dari request.user yang disiapkan middleware
      const user = request.user;

      // Debugging agar Anda tenang
      console.log("[DEBUG LOCATION] User:", user ? user.role : "No User");

      // Cek Role: Harus SAMA PERSIS dengan ENUM database "Super_Admin"
      if (!user || user.role !== "Super_Admin") {
        return h
          .response({ error: "Akses ditolak. Khusus Super_Admin." })
          .code(403);
      }

      // Sanitasi Payload
      const cleanData = sanitizePayload(request.payload);

      // Simpan ke DB
      const newLocation = await Location.create({
        name: cleanData.name,
        location_type: cleanData.location_type,
        latitude: cleanData.latitude,
        longitude: cleanData.longitude,
        full_address: cleanData.full_address,
        open_time: cleanData.open_time,
        close_time: cleanData.close_time,
        operating_days: cleanData.operating_days,
        is_active: "yes", // Default aktif
        users_id: user.id, // ID pembuat diambil dari token
      });

      // LOG SUCCESS
      await logActivity(
        request,
        "Location",
        "Create",
        `Membuat lokasi: ${cleanData.name}`,
        "Success"
      );

      return h
        .response({
          message: "Lokasi berhasil dibuat",
          data: newLocation,
        })
        .code(201);
    } catch (error) {
      console.error("[ERROR CREATE LOCATION]", error);
      return h
        .response({ error: error.message || "Internal Server Error" })
        .code(500);
    }
  },

  // =========================================
  // 2. GET ALL LOCATIONS (PUBLIC / SAFE)
  // =========================================
  async getAll(request, h) {
    try {
      // Tidak perlu cek user.role di sini agar bisa diakses public (jika perlu)
      const { show_all } = request.query;
      const whereCondition = {};

      // Jika show_all tidak true, hanya tampilkan yang aktif
      if (show_all !== "true") {
        whereCondition.is_active = "yes";
      }

      const locations = await Location.findAll({
        where: whereCondition,
        order: [["created_at", "DESC"]],
      });

      return h.response(locations).code(200);
    } catch (error) {
      console.error("[ERROR GET ALL]", error);
      return h.response({ error: error.message }).code(500);
    }
  },

  // =========================================
  // 3. UPDATE LOCATION
  // =========================================
  async update(request, h) {
    try {
      const user = request.user;

      // Cek Role
      if (!user || user.role !== "Super_Admin") {
        return h
          .response({ error: "Akses ditolak. Khusus Super_Admin." })
          .code(403);
      }

      const { id } = request.params;
      const location = await Location.findByPk(id);

      if (!location) {
        return h.response({ error: "Lokasi tidak ditemukan" }).code(404);
      }

      const cleanData = sanitizePayload(request.payload);
      await location.update(cleanData);

      // LOG SUCCESS
      await logActivity(
        request,
        "Location",
        "Update",
        `Update lokasi ID ${id}`,
        "Success"
      );

      return h
        .response({
          message: "Lokasi berhasil diperbarui",
          data: location,
        })
        .code(200);
    } catch (error) {
      console.error("[ERROR UPDATE]", error);
      return h.response({ error: error.message }).code(500);
    }
  },

  // =========================================
  // 4. SOFT DELETE (Arsip)
  // =========================================
  async softDelete(request, h) {
    try {
      const user = request.user;

      if (!user || user.role !== "Super_Admin") {
        return h
          .response({ error: "Akses ditolak. Khusus Super_Admin." })
          .code(403);
      }

      const { id } = request.params;
      const location = await Location.findByPk(id);

      if (!location) {
        return h.response({ error: "Lokasi tidak ditemukan" }).code(404);
      }

      await location.update({ is_active: "no" });

      // LOG SUCCESS
      await logActivity(
        request,
        "Location",
        "Deactivate",
        `Nonaktifkan lokasi ID ${id}`,
        "Success"
      );

      return h.response({ message: "Lokasi dinonaktifkan" }).code(200);
    } catch (error) {
      console.error("[ERROR SOFT DELETE]", error);
      return h.response({ error: error.message }).code(500);
    }
  },

  // =========================================
  // 5. RESTORE (Pulihkan)
  // =========================================
  async restore(request, h) {
    try {
      const user = request.user;

      if (!user || user.role !== "Super_Admin") {
        return h
          .response({ error: "Akses ditolak. Khusus Super_Admin." })
          .code(403);
      }

      const { id } = request.params;
      const location = await Location.findByPk(id);

      if (!location) {
        return h.response({ error: "Lokasi tidak ditemukan" }).code(404);
      }

      await location.update({ is_active: "yes" });

      // LOG SUCCESS
      await logActivity(
        request,
        "Location",
        "Restore",
        `Memulihkan lokasi ID ${id}`,
        "Success"
      );

      return h.response({ message: "Lokasi dipulihkan" }).code(200);
    } catch (error) {
      console.error("[ERROR RESTORE]", error);
      return h.response({ error: error.message }).code(500);
    }
  },

  // =========================================
  // 6. PERMANENT DELETE
  // =========================================
  async permanentDelete(request, h) {
    try {
      const user = request.user;

      if (!user || user.role !== "Super_Admin") {
        return h
          .response({ error: "Akses ditolak. Khusus Super_Admin." })
          .code(403);
      }

      const { id } = request.params;
      const location = await Location.findByPk(id);

      if (!location) {
        return h.response({ error: "Lokasi tidak ditemukan" }).code(404);
      }

      await location.destroy();

      // LOG SUCCESS
      await logActivity(
        request,
        "Location",
        "Delete",
        `Hapus permanen lokasi ID ${id}`,
        "Success"
      );

      return h.response({ message: "Lokasi dihapus permanen" }).code(200);
    } catch (error) {
      console.error("[ERROR PERMANENT DELETE]", error);
      return h.response({ error: error.message }).code(500);
    }
  },
};
