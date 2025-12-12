import { LocationController } from "../controllers/LocationController.js";
import { protectRoute } from "../middlewares/authMiddleware.js";
// PERBAIKAN: Menghapus 'adminOnly' karena tidak ada di authMiddleware Anda
// Pengecekan role Super_Admin sekarang dilakukan di Controller

const locationRoutes = [
  // GET ALL (Bisa diakses publik atau butuh login tergantung kebutuhan, disini saya open)
  // Jika butuh login, tambahkan options: { pre: [{ method: protectRoute }] }
  {
    method: "GET",
    path: "/api/locations",
    handler: LocationController.getAll,
  },

  // CREATE (Super Admin Only - logic check di Controller)
  {
    method: "POST",
    path: "/api/locations",
    options: {
      pre: [{ method: protectRoute }],
    },
    handler: LocationController.create,
  },

  // UPDATE
  {
    method: "PUT",
    path: "/api/locations/{id}",
    options: { pre: [{ method: protectRoute }] },
    handler: LocationController.update,
  },

  // SOFT DELETE
  {
    method: "DELETE",
    path: "/api/locations/{id}",
    options: { pre: [{ method: protectRoute }] },
    handler: LocationController.softDelete,
  },

  // RESTORE
  {
    method: "PUT",
    path: "/api/locations/{id}/restore",
    options: { pre: [{ method: protectRoute }] },
    handler: LocationController.restore,
  },

  // PERMANENT DELETE
  {
    method: "DELETE",
    path: "/api/locations/{id}/permanent",
    options: { pre: [{ method: protectRoute }] },
    handler: LocationController.permanentDelete,
  },
];

export default locationRoutes;
