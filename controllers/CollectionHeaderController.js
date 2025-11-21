import { CollectionHeaderModel } from "../models/CollectionHeader.js";
import Boom from "@hapi/boom";

export const CollectionHeaderController = {
  // Public View (Header Aktif)
  async getActiveHeader(request, h) {
    try {
      const header = await CollectionHeaderModel.getActive();
      return h.response(header || {}).code(200);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },

  // Admin View (Semua Header)
  async getHeaders(request, h) {
    try {
      const headers = await CollectionHeaderModel.getAll();
      return h.response(headers).code(200);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },

  async createHeader(request, h) {
    try {
      const { title, subtitle, status } = request.payload;

      // Jika status 'digunakan', matikan yang lain
      if (status === "digunakan") {
        await CollectionHeaderModel.deactivateAllExcept(null);
      }

      await CollectionHeaderModel.create({ title, subtitle, status });
      return h.response({ msg: "Header created successfully" }).code(201);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },

  async updateHeader(request, h) {
    try {
      const { id } = request.params;
      const { title, subtitle, status } = request.payload;

      // Jika update status menjadi 'digunakan', matikan yang lain
      if (status === "digunakan") {
        await CollectionHeaderModel.deactivateAllExcept(id);
      }

      await CollectionHeaderModel.update(id, { title, subtitle, status });
      return h.response({ msg: "Header updated successfully" }).code(200);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },

  async deleteHeader(request, h) {
    try {
      const { id } = request.params;
      const header = await CollectionHeaderModel.getById(id);

      if (!header) return Boom.notFound("Data not found");

      if (header.status === "digunakan") {
        return Boom.badRequest(
          "Tidak bisa menghapus data yang sedang DIGUNAKAN"
        );
      }

      await CollectionHeaderModel.delete(id);
      return h.response({ msg: "Header deleted" }).code(200);
    } catch (error) {
      console.error(error);
      return Boom.internal(error.message);
    }
  },
};
