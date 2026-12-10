import express from "express";
import "dotenv/config";
import { Sequelize } from "sequelize";
import AccountRoutes from './src/routes/account.route.js';
import AuthRoutes from "./src/routes/auth.routes.js";
import MenuRoutes from "./src/routes/menu.route.js";
import defineAccountModel from "./src/models/accounts.models.js";
import defineRoleModel from "./src/models/roles.models.js";
import rateLimiter from "./src/middleware/validateLimiter.js";




const app = express();
const port = process.env.PORT || 3000;

const requiredVariables = ["DB_NAME", "DB_USER", "DB_PASSWORD", "DB_HOST"];
const missingVariables = requiredVariables.filter((name) => !process.env[name]);

if (missingVariables.length > 0) {
  throw new Error(`Faltan variables de entorno: ${missingVariables.join(", ")}`);
}

const dbPort = Number(process.env.DB_PORT || 5432);
if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
  throw new Error("DB_PORT debe ser un puerto válido.");
}

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: dbPort,
    dialect: "postgres",
    logging: false,
  },
);

const models = {
  Role: defineRoleModel(sequelize),
  Account: defineAccountModel(sequelize),
};
app.locals.models = models;

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());
app.use(rateLimiter);
app.use('/accounts', AccountRoutes);
app.use('/auth', AuthRoutes);
app.use("/menu", MenuRoutes);

app.get("/", (req, res) => {
  res.json({ message: "API disponible" });
});

try {
  await sequelize.authenticate();
  app.listen(port, () => {
    console.log(`API escuchando en http://localhost:${port}`);
  });
} catch (error) {
  console.error("No se pudo conectar a la base de datos:", error);
  process.exitCode = 1;
}