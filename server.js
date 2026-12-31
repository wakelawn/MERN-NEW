import { MongoClient } from "mongodb";
import { createApp } from "./api/app.js";
const client = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/gatebook",
);
await client.connect();
const app = await createApp(client.db(), process.env.JWT_SECRET);
const server = app.listen(Number(process.env.PORT || 3000), () =>
  console.log("Gatebook on port", server.address().port),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => server.close(() => client.close()));
