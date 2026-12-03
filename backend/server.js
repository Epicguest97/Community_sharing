import { server } from "./app.js";
import { initializeDatabase } from "./database.js";
const port = Number(process.env.PORT || 3000);
await initializeDatabase();
server.listen(port, "0.0.0.0", () =>
  console.log(`Commonplace running at http://localhost:${port}`),
);
