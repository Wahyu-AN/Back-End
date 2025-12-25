import {
  getHeaderLabels,
  updateHeaderLabel,
} from "../controllers/headerController.js";

export default [
  {
    method: "GET",
    path: "/api/header",
    handler: getHeaderLabels,
  },
  // Route POST (Create) dihapus
  {
    method: "PUT",
    path: "/api/header/{id}",
    handler: updateHeaderLabel,
  },
  // Route DELETE (Hapus) dihapus
];
