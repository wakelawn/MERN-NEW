import { MongoClient } from "mongodb";
import { randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { createUser } from "./api/auth.js";

export async function seed(db) {
  if (await db.collection("Users").countDocuments())
    throw Error("Seed requires an empty database.");
  const users = [];
  for (const [i, name] of [
    "Asha Rao",
    "Neil Das",
    "Mira Patel",
    "Sam Lee",
    "Tara Singh",
    "Ari Roy",
    "Dev Kumar",
    "Zoe Chen",
    "Ravi Shah",
    "Ana Silva",
    "Kai Park",
    "Lila Verma",
  ].entries()) {
    const role = ["admin", "security", "host"][i] || "visitor";
    const email = (i <= 3 ? role : "guest" + i) + "@example.test";
    const png = await sharp(
      Buffer.from(
        `<svg width="240" height="240"><rect width="240" height="240" fill="#d6efdf"/><text x="120" y="144" text-anchor="middle" font-size="80" fill="#16463b">${name[0]}</text></svg>`,
      ),
    )
      .png()
      .toBuffer();
    users.push(
      await createUser(
        db,
        {
          name,
          email,
          password: "GatebookDemo42!",
          photo: "data:image/png;base64," + png.toString("base64"),
        },
        role,
      ),
    );
  }
  for (const [i, visitor] of users.slice(3).entries()) {
    const now = Date.now() - i * 300000;
    const status = [
      "Issued",
      "Pending",
      "Approved",
      "Inside",
      "Exited",
      "Pending",
      "Inside",
      "Approved",
      "Exited",
    ][i];
    const visit = {
      host: users[2]._id,
      hostName: users[2].name,
      visitor: visitor._id,
      visitorName: visitor.name,
      location: ["North Lobby", "Studio B", "West Wing"][i % 3],
      purpose: ["Project review", "Interview", "Site tour", "Design workshop"][
        i % 4
      ],
      start: new Date(now - 3600000),
      end: new Date(now + 14400000),
      status: status === "Pending" ? status : "Approved",
    };
    await db.collection("Appointments").insertOne(visit);
    if (["Approved", "Pending"].includes(status)) continue;
    await db
      .collection("Passes")
      .insertOne({
        ...visit,
        status,
        issuedBy: users[1]._id,
        issuedAt: visit.start,
        code: randomBytes(24).toString("base64url"),
      });
    for (const action of status === "Inside"
      ? ["In"]
      : status === "Exited"
        ? ["In", "Out"]
        : []) {
      await db
        .collection("CheckLogs")
        .insertOne({
          pass: visit._id,
          action,
          at: new Date(now - (action === "In" ? 900000 : 0)),
          operator: users[1].name,
          operatorId: users[1]._id,
          visitorName: visitor.name,
          hostName: visit.hostName,
          location: visit.location,
        });
    }
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const client = new MongoClient(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/gatebook",
  );
  try {
    await seed(client.db());
    console.log("Demo users and visits created.");
  } finally {
    await client.close();
  }
}
