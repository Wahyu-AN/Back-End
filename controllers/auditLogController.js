import AuditLog from "../models/audit_log.js";
import User from "../models/user.js";
import { Op } from "sequelize";
import Boom from "@hapi/boom";

export const AuditLogController = {
  // GET ALL LOGS (Dengan Filter)
  async getLogs(request, h) {
    try {
      const { startDate, endDate, module, role, status, limit } = request.query;
      const whereCondition = {};

      // Filter Tanggal
      if (startDate && endDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        whereCondition.timestamp = { [Op.between]: [start, end] };
      }

      // Filter Modul
      if (module && module !== "Semua Modul") {
        whereCondition.module = module;
      }

      // Filter Role
      if (role && role !== "Semua Role") {
        whereCondition.role = role;
      }

      // Filter Status
      if (status && status !== "Semua Status") {
        whereCondition.status = status;
      }

      const logs = await AuditLog.findAll({
        where: whereCondition,
        order: [["timestamp", "DESC"]],
        limit: limit ? parseInt(limit) : 500, // Batasi 500 data agar tidak berat
        include: [
          { model: User, attributes: ["id"] }, // Opsional, data user_name sudah disimpan di log
        ],
      });

      // Format Data untuk Frontend
      const formattedLogs = logs.map((log) => ({
        id: `LOG-${log.id}`,
        timestamp: log.timestamp,
        user: log.user_name || "Unknown",
        role: log.role || "-",
        roleBadge: log.role === "Super_Admin",
        modul: log.module,
        action: log.action,
        detail: log.details,
        ip: log.ip_address,
        status: log.status,
      }));

      return h.response(formattedLogs).code(200);
    } catch (error) {
      console.error("Get Audit Logs Error:", error);
      return Boom.internal(error.message);
    }
  },

  // Get Summary Stats
  async getStats(request, h) {
    try {
      const total = await AuditLog.count();
      const success = await AuditLog.count({ where: { status: "Success" } });
      const failed = await AuditLog.count({ where: { status: "Failed" } });

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const today = await AuditLog.count({
        where: {
          timestamp: { [Op.gte]: todayStart },
        },
      });

      return h
        .response({
          total,
          success,
          failed,
          today,
        })
        .code(200);
    } catch (error) {
      return Boom.internal(error.message);
    }
  },

  // --- NEW: DELETE / CLEAN LOGS ---
  async deleteLogs(request, h) {
    try {
      // type: 'all' | 'old_7' | 'old_30' | 'old_90'
      const { type } = request.payload;

      let whereCondition = {};
      let message = "";

      if (type === "all") {
        // Hapus SEMUA (Reset Total)
        await AuditLog.destroy({
          where: {},
          truncate: true, // Reset auto increment jika didukung DB
        });
        message = "Seluruh riwayat audit berhasil dihapus.";
      } else if (type.startsWith("old_")) {
        // Hapus berdasarkan umur (Retention)
        const days = parseInt(type.split("_")[1]);
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        const deletedCount = await AuditLog.destroy({
          where: {
            timestamp: {
              [Op.lt]: cutoffDate, // Less Than (Kurang dari tanggal cutoff)
            },
          },
        });
        message = `Berhasil menghapus ${deletedCount} log yang lebih tua dari ${days} hari.`;
      } else {
        return Boom.badRequest("Tipe penghapusan tidak valid.");
      }

      // Catat siapa yang melakukan penghapusan ini agar tidak hilang jejak
      const currentUser = request.auth.credentials;
      await AuditLog.create({
        user_id: currentUser ? currentUser.id : null,
        user_name: currentUser ? currentUser.nama_user : "System",
        role: currentUser ? currentUser.role : "Super_Admin",
        module: "Audit System",
        action: "Delete",
        details: message,
        status: "Success",
        ip_address: request.info.remoteAddress,
      });

      return h.response({ message }).code(200);
    } catch (error) {
      console.error("Delete Logs Error:", error);
      return Boom.internal(error.message);
    }
  },
};
