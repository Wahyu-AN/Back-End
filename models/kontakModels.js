import { sequelize } from "../config/database.js";
import { QueryTypes } from "sequelize";

export const KontakModel = {
  async getAll() {
    return await sequelize.query(
      "SELECT * FROM kontak_contents ORDER BY id DESC",
      { type: QueryTypes.SELECT }
    );
  },

  async getActive() {
    const rows = await sequelize.query(
      "SELECT * FROM kontak_contents WHERE is_active = 'digunakan' LIMIT 1",
      { type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  async getById(id) {
    const rows = await sequelize.query(
      "SELECT * FROM kontak_contents WHERE id = ?",
      { replacements: [id], type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  async create(data) {
    // Pastikan urutan replacements sesuai dengan Query
    const {
      cta_title,
      cta_description,
      cta_button_text,
      cta_link,
      cta_image_path,
      gallery_title,
      gallery_subtitle,
      gallery_1_link,
      gallery_2_link,
      gallery_3_link,
      gallery_4_link,
      is_active,
    } = data;

    const result = await sequelize.query(
      `INSERT INTO kontak_contents 
      (
        cta_title, cta_description, cta_button_text, cta_link, cta_image_path,
        gallery_title, gallery_subtitle,
        gallery_1_link, gallery_2_link, gallery_3_link, gallery_4_link,
        is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      {
        replacements: [
          cta_title,
          cta_description,
          cta_button_text,
          cta_link,
          cta_image_path,
          gallery_title,
          gallery_subtitle,
          gallery_1_link,
          gallery_2_link,
          gallery_3_link,
          gallery_4_link,
          is_active,
        ],
        type: QueryTypes.INSERT,
      }
    );
    return result[0];
  },

  async update(id, data) {
    const {
      cta_title,
      cta_description,
      cta_button_text,
      cta_link,
      cta_image_path,
      gallery_title,
      gallery_subtitle,
      gallery_1_link,
      gallery_2_link,
      gallery_3_link,
      gallery_4_link,
      is_active,
    } = data;

    await sequelize.query(
      `UPDATE kontak_contents SET
        cta_title = ?, cta_description = ?, cta_button_text = ?, cta_link = ?, cta_image_path = ?,
        gallery_title = ?, gallery_subtitle = ?,
        gallery_1_link = ?, gallery_2_link = ?, gallery_3_link = ?, gallery_4_link = ?,
        is_active = ?
      WHERE id = ?`,
      {
        replacements: [
          cta_title,
          cta_description,
          cta_button_text,
          cta_link,
          cta_image_path,
          gallery_title,
          gallery_subtitle,
          gallery_1_link,
          gallery_2_link,
          gallery_3_link,
          gallery_4_link,
          is_active,
          id,
        ],
        type: QueryTypes.UPDATE,
      }
    );
  },

  async delete(id) {
    await sequelize.query("DELETE FROM kontak_contents WHERE id = ?", {
      replacements: [id],
      type: QueryTypes.DELETE,
    });
  },

  async deactivateAllExcept(id = null) {
    if (id) {
      await sequelize.query(
        "UPDATE kontak_contents SET is_active='tidak_digunakan' WHERE id != ?",
        { replacements: [id], type: QueryTypes.UPDATE }
      );
    } else {
      await sequelize.query(
        "UPDATE kontak_contents SET is_active='tidak_digunakan'",
        { type: QueryTypes.UPDATE }
      );
    }
  },
};
