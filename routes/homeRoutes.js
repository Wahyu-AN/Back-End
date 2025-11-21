import { HomeController } from "../controllers/homeController.js";

const homeRoutes = [
  { method: "GET", path: "/home", handler: HomeController.getAll },
  { method: "GET", path: "/home/active", handler: HomeController.getActive },
  { method: "GET", path: "/home/{id}", handler: HomeController.getById },

  // POST - terima multipart/form-data (file upload)
  {
    method: "POST",
    path: "/home",
    handler: HomeController.create,
    options: {
      payload: {
        allow: "multipart/form-data",
        multipart: true,
        output: "stream",
        parse: true,
        maxBytes: 10 * 1024 * 1024, // 10MB, sesuaikan jika perlu
      },
    },
  },

  // PUT - terima multipart/form-data (file upload)
  {
    method: "PUT",
    path: "/home/{id}",
    handler: HomeController.update,
    options: {
      payload: {
        allow: "multipart/form-data",
        multipart: true,
        output: "stream",
        parse: true,
        maxBytes: 10 * 1024 * 1024,
      },
    },
  },

  { method: "DELETE", path: "/home/{id}", handler: HomeController.delete },
];

export default homeRoutes;
