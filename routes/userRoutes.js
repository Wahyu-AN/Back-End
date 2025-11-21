// Impor middleware (ini sepertinya sudah Anda miliki)
import {
  protectRoute,
  restrictToOwner,
} from "../middlewares/authMiddleware.js";

// (WAJIB DITAMBAHKAN) Impor controller yang baru dibuat
import { getUserById } from "../controllers/userController.js";

const userRoutes = [
  {
    method: "GET",
    path: "/api/users/{id}", // Saya tambahkan /api/ agar konsisten
    options: {
      pre: [{ method: protectRoute }, { method: restrictToOwner }],
    },
    handler: getUserById, // <-- Sekarang 'getUserById' sudah valid
  },

  // ... (Tambahkan rute user lainnya di sini jika ada) ...
];

export default userRoutes;
