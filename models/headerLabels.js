import { sequelize } from "../config/database.js";
import { QueryTypes } from "sequelize";

const HeaderLabels = {
  async getAll() {
    return await sequelize.query("SELECT * FROM header_labels", {
      type: QueryTypes.SELECT,
    });
  },

  async getByKey(key) {
    const rows = await sequelize.query(
      "SELECT * FROM header_labels WHERE key_name = ? LIMIT 1",
      {
        replacements: [key],
        type: QueryTypes.SELECT,
      }
    );

    return rows[0] || null;
  },

  async updateLabel(key, labelText) {
    return await sequelize.query(
      "UPDATE header_labels SET label_text = ? WHERE key_name = ?",
      {
        replacements: [labelText, key],
        type: QueryTypes.UPDATE,
      }
    );
  },
};

export default HeaderLabels;
