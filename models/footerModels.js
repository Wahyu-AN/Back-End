import { sequelize } from "../config/database.js";
import { QueryTypes } from "sequelize";

export const FooterModel = {
  // Ambil semua data footer (untuk admin dashboard)
  async getAll() {
    return await sequelize.query(
      "SELECT * FROM footer_contents ORDER BY id DESC",
      { type: QueryTypes.SELECT }
    );
  },

  // Ambil footer yang sedang 'digunakan' (untuk frontend publik)
  async getActive() {
    const rows = await sequelize.query(
      "SELECT * FROM footer_contents WHERE is_active = 'digunakan' LIMIT 1",
      { type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  async getById(id) {
    const rows = await sequelize.query(
      "SELECT * FROM footer_contents WHERE id = ?",
      { replacements: [id], type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  async create(data) {
    const {
      description,
      address,
      phone,
      email,
      instagram_link,
      facebook_link,
      twitter_link,
      social_handle,
      copyright_text,
      is_active,
    } = data;

    const result = await sequelize.query(
      `INSERT INTO footer_contents 
      (description, address, phone, email, instagram_link, facebook_link, twitter_link, social_handle, copyright_text, is_active) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      {
        replacements: [
          description,
          address,
          phone,
          email,
          instagram_link,
          facebook_link,
          twitter_link,
          social_handle,
          copyright_text,
          is_active,
        ],
        type: QueryTypes.INSERT,
      }
    );
    return result[0];
  },

  async update(id, data) {
    const {
      description,
      address,
      phone,
      email,
      instagram_link,
      facebook_link,
      twitter_link,
      social_handle,
      copyright_text,
      is_active,
    } = data;

    await sequelize.query(
      `UPDATE footer_contents SET
        description = ?, address = ?, phone = ?, email = ?,
        instagram_link = ?, facebook_link = ?, twitter_link = ?, social_handle = ?,
        copyright_text = ?, is_active = ?
      WHERE id = ?`,
      {
        replacements: [
          description,
          address,
          phone,
          email,
          instagram_link,
          facebook_link,
          twitter_link,
          social_handle,
          copyright_text,
          is_active,
          id,
        ],
        type: QueryTypes.UPDATE,
      }
    );
  },

  async delete(id) {
    await sequelize.query(
      "DELETE FROM footer_contents WHERE id = ? AND is_active = 'tidak_digunakan'",
      { replacements: [id], type: QueryTypes.DELETE }
    );
  },

  // Set semua jadi tidak aktif kecuali ID tertentu (untuk logika Single Active Footer)
  async deactivateAllExcept(id = null) {
    if (id) {
      await sequelize.query(
        "UPDATE footer_contents SET is_active='tidak_digunakan' WHERE id != ?",
        { replacements: [id], type: QueryTypes.UPDATE }
      );
    } else {
      await sequelize.query(
        "UPDATE footer_contents SET is_active='tidak_digunakan'",
        { type: QueryTypes.UPDATE }
      );
    }
  },
};
