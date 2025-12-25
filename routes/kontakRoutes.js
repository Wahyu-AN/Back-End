import { KontakController } from "../controllers/kontakController.js";

const kontakRoutes = [
  { method: "GET", path: "/kontak", handler: KontakController.getAll },
  {
    method: "GET",
    path: "/kontak/active",
    handler: KontakController.getActive,
  },
  { method: "GET", path: "/kontak/{id}", handler: KontakController.getById },

  {
    method: "POST",
    path: "/kontak",
    handler: KontakController.create,
    options: {
      payload: {
        output: "stream",
        parse: true,
        allow: "multipart/form-data",
        multipart: true,
        maxBytes: 10 * 1024 * 1024, // 10MB
      },
    },
  },

  {
    method: "PUT",
    path: "/kontak/{id}",
    handler: KontakController.update,
    options: {
      payload: {
        output: "stream",
        parse: true,
        allow: "multipart/form-data",
        multipart: true,
        maxBytes: 10 * 1024 * 1024,
      },
    },
  },

  { method: "DELETE", path: "/kontak/{id}", handler: KontakController.remove },
];

export default kontakRoutes;
