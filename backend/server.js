import app from "./app.js";
import { connectDB } from "./src/config/db.js";
import { env } from "./src/config/env.js";

connectDB();

app.listen(env.port, () => {
  console.log(`🚀 Server running on http://localhost:${env.port}`);
});
