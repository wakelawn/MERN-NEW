import { MongoClient } from "mongodb";
import { createUser } from "./api/auth.js";

const client = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/gatebook",
);
try {
  const db = client.db();
  if (await db.collection("Users").findOne({ role: "admin" })) {
    throw Error("An administrator already exists.");
  }
  await createUser(
    db,
    {
      name: process.env.ADMIN_NAME,
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    },
    "admin",
  );
  console.log(
    "Administrator created. Remove the bootstrap credentials from .env.",
  );
} finally {
  await client.close();
}
