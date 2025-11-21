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
  {
    method: "PUT",
    path: "/api/header/{key}",
    handler: updateHeaderLabel,
  },
];
