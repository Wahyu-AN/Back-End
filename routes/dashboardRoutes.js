import { DashboardController } from "../controllers/DashboardController.js";
import { protectRoute } from "../middlewares/authMiddleware.js";

export const dashboardRoutes = [
  {
    method: "GET",
    path: "/api/dashboard",
    options: {
      pre: [{ method: protectRoute }], // Wajib login
    },
    handler: DashboardController.getDashboardStats,
  },
];
