import AuditLog from "../models/audit_log.js";
import { decrypt } from "./cryptoUtils.js";

/**
 * Mencatat aktivitas ke database audit_logs
 * @param {Object} request - Objek request Hapi (untuk ambil IP & User)
 * @param {String} module - Nama Modul (contoh: "Auth", "Produk")
 * @param {String} action - Jenis Aksi (contoh: "Login", "Create", "Delete")
 * @param {String} details - Keterangan detail
 * @param {String} status - "Success" | "Failed"
 */
export const logActivity = async (
  request,
  module,
  action,
  details,
  status = "Success"
) => {
  try {
    const user =
      request.auth && request.auth.credentials
        ? request.auth.credentials
        : null;
    const ip = request.info ? request.info.remoteAddress : "0.0.0.0";

    // Jika user belum login (misal saat login failed), user akan null
    // Kita coba ambil nama dari request payload jika ada (untuk kasus login)
    let userName = user ? user.nama_user : "Guest/System";
    let userId = user ? user.id : null;
    let userRole = user ? user.role : "Unknown";

    // Khusus kasus Login Failed, kita bisa ambil email dari payload sebagai identifier
    if (!user && request.payload && request.payload.email) {
      userName = `Attempt: ${request.payload.email}`;
    }

    await AuditLog.create({
      user_id: userId,
      user_name: userName,
      role: userRole,
      module: module,
      action: action,
      details: details,
      ip_address: ip,
      status: status,
    });
  } catch (error) {
    // Jangan sampai error logging menghentikan aplikasi utama
    console.error("❌ Gagal mencatat Audit Log:", error.message);
  }
};
