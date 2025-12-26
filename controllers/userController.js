import User from "../models/user.js";
import { decrypt } from "../utils/cryptoUtils.js";

/**
 * Mengambil data user berdasarkan ID
 * (Hanya bisa diakses oleh user itu sendiri atau Super_Admin
 * berkat middleware 'restrictToOwner')
 * * Note: Controller ini hanya Read-Only (GET), jadi tidak perlu dicatat di Audit Log
 * untuk menghindari log spam.
 */
export const getUserById = async (request, h) => {
  try {
    // Ambil 'id' dari parameter URL, contoh: /users/123
    const { id } = request.params;

    const user = await User.findByPk(id); // Cari berdasarkan Primary Key

    if (!user) {
      return h.response({ error: "User tidak ditemukan" }).code(404);
    }

    // Dekripsi data sebelum dikirim ke frontend
    // Ini aman karena rute ini sudah dilindungi oleh 'protectRoute'
    return h.response({
      id: user.id,
      nama_user: decrypt(user.nama_user || ""),
      email: decrypt(user.email),
      nohp: decrypt(user.nohp || ""),
      kelamin: user.kelamin || "",
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
    });
  } catch (error) {
    console.error("Get user by ID error:", error);
    return h.response({ error: error.message }).code(500);
  }
};
