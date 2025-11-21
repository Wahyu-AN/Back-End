// back end/models/tentangModels.js
import { sequelize } from "../config/database.js";
import { QueryTypes } from "sequelize";

export const TentangModel = {
  async getAll() {
    return await sequelize.query(
      "SELECT * FROM tentang_contents ORDER BY id DESC",
      { type: QueryTypes.SELECT }
    );
  },

  async getActive() {
    const rows = await sequelize.query(
      "SELECT * FROM tentang_contents WHERE is_active = 'digunakan' LIMIT 1",
      { type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  async getById(id) {
    const rows = await sequelize.query(
      "SELECT * FROM tentang_contents WHERE id = ?",
      { replacements: [id], type: QueryTypes.SELECT }
    );
    return rows[0] || null;
  },

  async create(data) {
    const {
      title,
      paragraph_1,
      paragraph_2,
      paragraph_3,
      features_title,
      features_subtitle,
      feature_1_title,
      feature_1_text,
      feature_2_title,
      feature_2_text,
      feature_3_title,
      feature_3_text,
      image_path,
      cta_title,
      cta_text,
      is_active,
    } = data;

    const result = await sequelize.query(
      `INSERT INTO tentang_contents
(title, paragraph_1, paragraph_2, paragraph_3,
 features_title, features_subtitle,
 feature_1_title, feature_1_text,
 feature_2_title, feature_2_text,
 feature_3_title, feature_3_text,
 image_path, cta_title, cta_text, is_active)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      {
        replacements: [
          title,
          paragraph_1,
          paragraph_2,
          paragraph_3,
          features_title,
          features_subtitle,
          feature_1_title,
          feature_1_text,
          feature_2_title,
          feature_2_text,
          feature_3_title,
          feature_3_text,
          image_path,
          cta_title,
          cta_text,
          is_active,
        ],
        type: QueryTypes.INSERT,
      }
    );

    return result[0]; // insertId
  },

  async update(id, data) {
    const {
      title,
      paragraph_1,
      paragraph_2,
      paragraph_3,
      features_title,
      features_subtitle,
      feature_1_title,
      feature_1_text,
      feature_2_title,
      feature_2_text,
      feature_3_title,
      feature_3_text,
      image_path,
      cta_title,
      cta_text,
      is_active,
    } = data;

    await sequelize.query(
      `UPDATE tentang_contents SET
        title = ?, paragraph_1 = ?, paragraph_2 = ?, paragraph_3 = ?,
        features_title = ?, features_subtitle = ?,
        feature_1_title = ?, feature_1_text = ?,
        feature_2_title = ?, feature_2_text = ?,
        feature_3_title = ?, feature_3_text = ?,
        image_path = ?,cta_title = ?, cta_text = ?, is_active = ?
      WHERE id = ?`,
      {
        replacements: [
          title,
          paragraph_1,
          paragraph_2,
          paragraph_3,
          features_title,
          features_subtitle,
          feature_1_title,
          feature_1_text,
          feature_2_title,
          feature_2_text,
          feature_3_title,
          feature_3_text,
          image_path,
          cta_title,
          cta_text,
          is_active,
          id,
        ],
        type: QueryTypes.UPDATE,
      }
    );
  },

  async delete(id) {
    await sequelize.query(
      "DELETE FROM tentang_contents WHERE id = ? AND is_active = 'tidak_digunakan'",
      { replacements: [id], type: QueryTypes.DELETE }
    );
  },

  async deactivateAllExcept(id = null) {
    if (id) {
      await sequelize.query(
        "UPDATE tentang_contents SET is_active='tidak_digunakan' WHERE id != ?",
        { replacements: [id], type: QueryTypes.UPDATE }
      );
    } else {
      await sequelize.query(
        "UPDATE tentang_contents SET is_active='tidak_digunakan'",
        { type: QueryTypes.UPDATE }
      );
    }
  },
};
