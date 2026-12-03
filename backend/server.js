import { server } from "./app.js";
const port = Number(process.env.PORT || 3000);
server.listen(port, "0.0.0.0", () => {
  console.log(`Commonplace running at http://localhost:${port}`);
});
