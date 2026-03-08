const dotenv = require("dotenv");

dotenv.config();

const env = {
  port: Number(process.env.PORT || 8080),
  databaseUrl: process.env.DATABASE_URL,
  appBaseUrl: process.env.APP_BASE_URL || "http://localhost:8080",
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:3000"
};

if (!env.databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

module.exports = env;