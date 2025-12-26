import Category from "../models/categories.js";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

// ==============================
// CREATE (Wajib Login & Super_Admin)
// ==============================
export const createCategory = async (request, h) => {
  try {
    // request.user DIJAMIN ADA karena route ini diproteksi middleware
    const user = request.user;

    // Cek Role (Sesuai request: hanya Super_Admin)
    if (user.role !== "Super_Admin") {
      return h
        .response({ error: "Akses ditolak. Khusus Super_Admin." })
        .code(403);
    }

    const { name, description } = request.payload;

    if (!name) {
      return h.response({ error: "Nama kategori wajib diisi" }).code(400);
    }

    // Simpan ke DB
    // Field 'users_id' disesuaikan dengan models/categories.js Anda
    const newCategory = await Category.create({
      users_id: user.id,
      name,
      description,
      is_active: "yes", // Default aktif
    });

    // LOG SUCCESS
    await logActivity(
      request,
      "Category",
      "Create",
      `Membuat kategori: ${name}`,
      "Success"
    );

    return h
      .response({
        message: "Kategori berhasil dibuat",
        data: newCategory,
      })
      .code(201);
  } catch (error) {
    console.error("Create Category Error:", error);
    return h.response({ error: error.message }).code(500);
  }
};

// ==============================
// READ ALL (SAFE / PUBLIC)
// ==============================
export const getAllCategories = async (request, h) => {
  try {
    // JANGAN akses request.user di sini agar tidak crash jika diakses tanpa login
    // Urutkan berdasarkan created_at terbaru
    const categories = await Category.findAll({
      order: [["created_at", "DESC"]],
    });

    return h.response(categories).code(200);
  } catch (error) {
    console.error("Get All Categories Error:", error);
    return h.response({ error: error.message }).code(500);
  }
};

// ==============================
// READ BY ID
// ==============================
export const getCategoryById = async (request, h) => {
  try {
    const { id } = request.params;
    const category = await Category.findByPk(id);

    if (!category) {
      return h.response({ error: "Kategori tidak ditemukan" }).code(404);
    }

    return h.response(category).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// ==============================
// UPDATE (Super_Admin Only)
// ==============================
export const updateCategory = async (request, h) => {
  try {
    const user = request.user;

    if (user.role !== "Super_Admin") {
      return h
        .response({ error: "Akses ditolak. Khusus Super_Admin." })
        .code(403);
    }

    const { id } = request.params;
    const { name, description } = request.payload;

    const category = await Category.findByPk(id);

    if (!category) {
      return h.response({ error: "Kategori tidak ditemukan" }).code(404);
    }

    await category.update({ name, description });

    // LOG SUCCESS
    await logActivity(
      request,
      "Category",
      "Update",
      `Update kategori ID ${id}`,
      "Success"
    );

    return h.response({ message: "Kategori berhasil diperbarui" }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};
// ==============================
// RESTORE (PULIHKAN) - BARU (Tambahkan ini)
// ==============================
export const restoreCategory = async (request, h) => {
  try {
    const user = request.user;
    if (user.role !== "Super_Admin") {
      return h
        .response({ error: "Akses ditolak. Khusus Super_Admin." })
        .code(403);
    }

    const { id } = request.params;
    const category = await Category.findByPk(id);

    if (!category)
      return h.response({ error: "Kategori tidak ditemukan" }).code(404);

    // Set status kembali ke yes
    await category.update({ is_active: "yes" });

    // LOG SUCCESS
    await logActivity(
      request,
      "Category",
      "Restore",
      `Memulihkan kategori ID ${id}`,
      "Success"
    );

    return h.response({ message: "Kategori berhasil dipulihkan" }).code(200);
  } catch (error) {
    return h.response({ error: error.message }).code(500);
  }
};

// ==============================
// DELETE / ARCHIVE (Super_Admin Only)
// ==============================
export const deleteCategory = async (request, h) => {
  try {
    const user = request.user;
    if (user.role !== "Super_Admin") {
      return h
        .response({ error: "Akses ditolak. Khusus Super_Admin." })
        .code(403);
    }

    const { id } = request.params;
    const category = await Category.findByPk(id);

    if (!category)
      return h.response({ error: "Kategori tidak ditemukan" }).code(404);

    // Soft Delete jika masih aktif
    if (category.is_active === "yes") {
      await category.update({ is_active: "no" });
      await logActivity(
        request,
        "Category",
        "Archive",
        `Arsip kategori ID ${id}`,
        "Success"
      );
      return h
        .response({ message: "Kategori berhasil diarsipkan (Soft Delete)" })
        .code(200);
    }
    // Hard Delete jika sudah nonaktif
    else {
      await category.destroy();
      await logActivity(
        request,
        "Category",
        "Delete",
        `Hapus permanen kategori ID ${id}`,
        "Success"
      );
      return h
        .response({ message: "Kategori berhasil dihapus permanen" })
        .code(200);
    }
  } catch (error) {
    console.error("Delete Error:", error);
    return h.response({ error: error.message }).code(500);
  }
};
