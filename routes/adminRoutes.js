import {
  getAllAdmins,
  createAdmin,
  updateAdmin,
  softDeleteAdmin,
  restoreAdmin,
  hardDeleteAdmin,
  getAvailableLocations,
} from "../controllers/adminController.js";

export const adminRoutes = [
  // Read
  { method: "GET", path: "/api/admins", handler: getAllAdmins },
  {
    method: "GET",
    path: "/api/admin-locations",
    handler: getAvailableLocations,
  },

  // Create
  { method: "POST", path: "/api/admins", handler: createAdmin },

  // Update Info (No Status)
  { method: "PUT", path: "/api/admins/{id}", handler: updateAdmin },

  // Status Actions
  { method: "DELETE", path: "/api/admins/{id}", handler: softDeleteAdmin }, // Soft Delete
  { method: "PUT", path: "/api/admins/{id}/restore", handler: restoreAdmin }, // Restore
  {
    method: "DELETE",
    path: "/api/admins/{id}/permanent",
    handler: hardDeleteAdmin,
  }, // Hard Delete
];
