import Boom from "@hapi/boom";
import { FooterModel } from "../models/footerModels.js";
import { logActivity } from "../utils/activityLogger.js"; // IMPORT LOGGER

export const FooterController = {
  async getAll(request, h) {
    try {
      const data = await FooterModel.getAll();
      return h.response({ success: true, data }).code(200);
    } catch (err) {
      console.error(err);
      return Boom.internal(err.message);
    }
  },

  async getActive(request, h) {
    try {
      const data = await FooterModel.getActive();
      // Jika belum ada data sama sekali, kembalikan null atau object kosong
      return h.response({ success: true, data }).code(200);
    } catch (err) {
      console.error(err);
      return Boom.internal(err.message);
    }
  },

  async getById(request, h) {
    try {
      const id = request.params.id;
      const data = await FooterModel.getById(id);
      if (!data)
        return h.response({ success: false, message: "Not found" }).code(404);
      return h.response({ success: true, data }).code(200);
    } catch (err) {
      console.error(err);
      return Boom.internal(err.message);
    }
  },

  async create(request, h) {
    try {
      const payload = request.payload || {};

      const data = {
        description: payload.description,
        address: payload.address,
        phone: payload.phone,
        email: payload.email,
        instagram_link: payload.instagram_link,
        facebook_link: payload.facebook_link,
        twitter_link: payload.twitter_link,
        social_handle: payload.social_handle,
        copyright_text: payload.copyright_text,
        is_active: payload.is_active || "tidak_digunakan",
      };

      // Jika yang baru dibuat langsung 'digunakan', matikan yang lain
      if (data.is_active === "digunakan") {
        await FooterModel.deactivateAllExcept(null);
      }

      const insertId = await FooterModel.create(data);

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Create Footer",
        `Membuat konten footer baru`,
        "Success"
      );

      return h.response({ success: true, id: insertId }).code(201);
    } catch (err) {
      console.error(err);
      return Boom.internal(err.message);
    }
  },

  async update(request, h) {
    try {
      const id = request.params.id;
      const payload = request.payload || {};

      const data = {
        description: payload.description,
        address: payload.address,
        phone: payload.phone,
        email: payload.email,
        instagram_link: payload.instagram_link,
        facebook_link: payload.facebook_link,
        twitter_link: payload.twitter_link,
        social_handle: payload.social_handle,
        copyright_text: payload.copyright_text,
        is_active: payload.is_active,
      };

      if (data.is_active === "digunakan") {
        await FooterModel.deactivateAllExcept(id);
      }

      await FooterModel.update(id, data);

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Update Footer",
        `Update footer ID ${id}`,
        "Success"
      );

      return h.response({ success: true, message: "Updated" }).code(200);
    } catch (err) {
      console.error(err);
      return Boom.internal(err.message);
    }
  },

  async remove(request, h) {
    try {
      const id = request.params.id;
      const item = await FooterModel.getById(id);

      if (!item)
        return h.response({ success: false, message: "Not found" }).code(404);
      if (item.is_active === "digunakan") {
        return h
          .response({
            success: false,
            message: "Footer aktif tidak bisa dihapus",
          })
          .code(400);
      }

      await FooterModel.delete(id);

      // LOG SUCCESS
      await logActivity(
        request,
        "CMS",
        "Delete Footer",
        `Hapus footer ID ${id}`,
        "Success"
      );

      return h.response({ success: true, message: "Deleted" }).code(200);
    } catch (err) {
      console.error(err);
      return Boom.internal(err.message);
    }
  },
};
