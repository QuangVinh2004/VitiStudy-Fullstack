import express from "express";
import cors from "cors";
import { env } from "./src/config/env.js";
import apiRoutes from "./src/routes/index.js";
import {
  errorHandler,
  notFoundHandler,
} from "./src/middlewares/error.middleware.js";

const app = express();

const corsOptions =
  env.clientUrls.length > 0
    ? {
        origin: env.clientUrls,
        credentials: true,
      }
    : undefined;

app.use(cors(corsOptions));
app.use(express.json());

app.get("/", (req, res) => res.send("E-learning API with PostgreSQL"));
app.use("/api", apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
