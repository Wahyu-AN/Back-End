// D:\Projek Sofware Project\back end\models\locations.js
import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

// HAPUS IMPORT RELASI DARI SINI
// import UserLocation from "./user_location.js";

const Location = sequelize.define(
  "Location",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    location_type: {
      type: DataTypes.ENUM("outlet", "event", "popup"),
      allowNull: false,
    },
    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    full_address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    open_time: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    close_time: {
      type: DataTypes.TIME,
      allowNull: true,
    },
    operating_days: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: "Setiap Hari",
    },
    is_active: {
      type: DataTypes.ENUM("yes", "no"),
      allowNull: false,
      defaultValue: "yes",
    },
    users_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: "locations",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

// HAPUS DEFINISI RELASI DARI SINI (PINDAHKAN KE associations.js)

export default Location;
