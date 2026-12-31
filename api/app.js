import express from "express";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import { auth, allow, ensure, email, field, id } from "./auth.js";
import { notify } from "./notify.js";
import { badges } from "./badges.js";

export function scope(user) {
  if (user.role === "host") return { host: user._id };
  if (user.role === "visitor") return { visitor: user._id };
  return {};
}
export async function createApp(db, secret) {
  const app = express(),
    r = express.Router();
  const users = db.collection("Users"),
    visits = db.collection("Appointments"),
    inbox = db.collection("Notifications");
  await users.createIndex({ email: 1 }, { unique: true });
  await db.collection("Passes").createIndex({ code: 1 }, { unique: true });
  await db
    .collection("CheckLogs")
    .createIndex({ pass: 1, action: 1 }, { unique: true });
  app.disable("x-powered-by");
  app.use("/api", r);
  r.use(cookieParser(), express.json({ limit: "4mb" }), (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (["POST", "PATCH"].includes(req.method))
      ensure(
        req.is("application/json") && req.body && !Array.isArray(req.body),
        "Send a JSON object.",
      );
    next();
  });
  auth(r, db, secret);
  r.get("/notifications", async (req, res) =>
    res.json(
      await inbox
        .find({ recipient: req.user._id })
        .sort({ at: -1 })
        .limit(50)
        .toArray(),
    ),
  );
  r.get("/visits", async (req, res) => {
    const rows = await visits
      .aggregate([
        { $match: scope(req.user) },
        { $sort: { start: -1 } },
        {
          $lookup: {
            from: "Passes",
            localField: "_id",
            foreignField: "_id",
            as: "badge",
          },
        },
        {
          $set: {
            status: { $ifNull: [{ $first: "$badge.status" }, "$status"] },
          },
        },
        { $unset: "badge" },
      ])
      .toArray();
    res.json(rows);
  });
  r.post("/visits", allow("host", "visitor"), async (req, res) => {
    const invite = req.user.role === "host";
    const visitor = invite
      ? await users.findOne({
          email: email(req.body.email),
          role: "visitor",
          active: true,
        })
      : req.user;
    const host = invite
      ? req.user
      : await users.findOne({
          _id: id(req.body.host),
          role: "host",
          active: true,
        });
    ensure(visitor && host, "Registered visitor or host not found.", 404);
    const start = new Date(req.body.start),
      end = new Date(req.body.end);
    ensure(
      typeof req.body.start === "string" &&
        typeof req.body.end === "string" &&
        end > new Date() &&
        end > start &&
        end - start <= 86400000,
      "Choose a visit of up to 24 hours ending in the future.",
    );
    const visit = {
      visitor: visitor._id,
      visitorName: visitor.name,
      host: host._id,
      hostName: host.name,
      start,
      end,
      purpose: field(req.body.purpose, 120),
      location: field(req.body.location, 60),
      status: invite ? "Approved" : "Pending",
    };
    await visits.insertOne(visit);
    const message = invite
      ? "Invitation from " + host.name
      : "Visit request from " + visitor.name;
    notify(
      db,
      invite ? visitor._id : host._id,
      message + " at " + visit.location + " on " + start.toISOString(),
    ).catch(() => console.error("Notification failed"));
    res.status(201).json(visit);
  });
  r.patch("/visits/:id", allow("host", "admin"), async (req, res) => {
    const { status } = req.body;
    ensure(["Approved", "Declined"].includes(status), "Invalid decision.");
    const visit = await visits.findOneAndUpdate(
      {
        _id: id(req.params.id),
        ...scope(req.user),
        status: "Pending",
        end: { $gt: new Date() },
      },
      { $set: { status, decidedBy: req.user._id } },
      { returnDocument: "after" },
    );
    ensure(visit, "Request unavailable or already decided.", 409);
    notify(
      db,
      visit.visitor,
      "Visit to " + visit.hostName + ": " + status,
    ).catch(() => console.error("Notification failed"));
    res.json(visit);
  });
  badges(r, db, scope);
  r.use((req, res) => res.status(404).json({ error: "Not found." }));
  const root = fileURLToPath(new URL("../dist/", import.meta.url));
  app.use(express.static(root));
  app.get("/{*path}", (req, res) => res.sendFile(root + "index.html"));
  app.use((err, req, res, next) => {
    if (err.code === 11000)
      return res
        .status(409)
        .json({ error: "This account or pass already exists." });
    if (err.public) return res.status(err.status).json({ error: err.message });
    if (err.status === 413)
      return res.status(413).json({ error: "Upload a photo below 2.8 MB." });
    if (err.status === 400)
      return res.status(400).json({ error: "Malformed request." });
    console.error(err.name);
    res.status(500).json({ error: "Unable to process request." });
  });
  return app;
}
