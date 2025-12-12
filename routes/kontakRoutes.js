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
        parse: true,
        output: "data",
        multipart: true,
        maxBytes: 10 * 1024 * 1024,
      },
    },
  },

  {
    method: "PUT",
    path: "/kontak/{id}",
    handler: KontakController.update,
    options: {
      payload: {
        parse: true,
        output: "data",
        multipart: true,
        maxBytes: 10 * 1024 * 1024,
      },
    },
  },

  { method: "DELETE", path: "/kontak/{id}", handler: KontakController.remove },

  // Upload Image (Generic for Contact section)
  {
    method: "POST",
    path: "/kontak/upload-image",
    handler: KontakController.uploadImage,
    options: {
      payload: {
        parse: true,
        output: "stream",
        multipart: true,
        maxBytes: 10 * 1024 * 1024,
      },
    },
  },
];

export default kontakRoutes;
