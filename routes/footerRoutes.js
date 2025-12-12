import { FooterController } from "../controllers/footerController.js";

const footerRoutes = [
  { method: "GET", path: "/footer", handler: FooterController.getAll },
  {
    method: "GET",
    path: "/footer/active",
    handler: FooterController.getActive,
  },
  { method: "GET", path: "/footer/{id}", handler: FooterController.getById },

  {
    method: "POST",
    path: "/footer",
    handler: FooterController.create,
    options: {
      payload: { parse: true, output: "data" }, // Tidak butuh multipart karena hanya teks
    },
  },

  {
    method: "PUT",
    path: "/footer/{id}",
    handler: FooterController.update,
    options: {
      payload: { parse: true, output: "data" },
    },
  },

  { method: "DELETE", path: "/footer/{id}", handler: FooterController.remove },
];

export default footerRoutes;
