import { AuditLogController } from "../controllers/auditLogController.js";
import { protectRoute } from "../middlewares/authMiddleware.js";

export const auditLogRoutes = [
  {
    method: "GET",
    path: "/api/audit-logs",
    options: {
      pre: [{ method: protectRoute }], // Wajib Login
    },
    handler: AuditLogController.getLogs,
  },
  {
    method: "GET",
    path: "/api/audit-logs/stats",
    options: {
      pre: [{ method: protectRoute }],
    },
    handler: AuditLogController.getStats,
  },
  // --- NEW ROUTE DELETE ---
  {
    method: "DELETE",
    path: "/api/audit-logs",
    options: {
      pre: [{ method: protectRoute }],
      // Idealnya tambahkan middleware cek role Super_Admin di sini
    },
    handler: AuditLogController.deleteLogs,
  },
];
