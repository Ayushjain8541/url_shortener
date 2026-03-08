const express = require("express");
const cors = require("cors");

const env = require("./config/env");
const healthRoutes = require("./routes/health");
const urlRoutes = require("./routes/urls");
const redirectRoutes = require("./routes/redirect");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(
  cors({
    origin: env.frontendOrigin,
  })
);
//console.log("healthRoutes = ", healthRoutes);
app.use(express.json());

app.use("/api/v1", healthRoutes);
app.use("/api/v1/urls", urlRoutes);
app.use("/", redirectRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;