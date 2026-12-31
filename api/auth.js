import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";
import sharp from "sharp";
import { rateLimit } from "express-rate-limit";

const derive = promisify(scrypt);
export function ensure(value, message, status = 400) {
  if (!value) throw Object.assign(new Error(message), { status, public: true });
}
export function field(value, max = 100) {
  ensure(
    typeof value === "string" && value.trim() && value.length <= max,
    "Check required fields and length.",
  );
  return value.trim();
}
export function email(value) {
  const result = field(value, 160).toLowerCase();
  ensure(
    /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(result),
    "Enter a valid email.",
  );
  return result;
}
export function id(value) {
  ensure(
    typeof value === "string" && ObjectId.isValid(value),
    "Invalid identifier.",
  );
  return new ObjectId(value);
}
export const allow =
  (...roles) =>
  (req, res, next) => {
    ensure(roles.includes(req.user.role), "Permission denied.", 403);
    next();
  };
export async function hash(password, salt = randomBytes(16).toString("hex")) {
  ensure(
    typeof password === "string" &&
      password.length >= 10 &&
      password.length <= 128,
    "Password must be 10–128 characters.",
  );
  return salt + ":" + (await derive(password, salt, 64)).toString("hex");
}
export async function createUser(db, body, role) {
  const user = {
    name: field(body.name, 60),
    email: email(body.email),
    role,
    active: true,
    password: await hash(body.password),
  };
  let profile;
  if (role === "visitor") {
    const phone = body.phone?.trim?.() || "";
    ensure(
      !phone || /^\+[1-9]\d{7,14}$/.test(phone),
      "Phone must include country code, e.g. +14155550123.",
    );
    ensure(
      typeof body.photo === "string" &&
        /^data:image\/(png|jpeg|webp);base64,/.test(body.photo),
      "Choose a PNG, JPEG or WebP photo.",
    );
    const image = await sharp(Buffer.from(body.photo.split(",")[1], "base64"), {
      limitInputPixels: 20000000,
    })
      .rotate()
      .resize(240, 240)
      .jpeg()
      .toBuffer()
      .catch(() => null);
    ensure(image, "Photo could not be read.");
    profile = {
      phone,
      photo: "data:image/jpeg;base64," + image.toString("base64"),
    };
  }
  await db.collection("Users").insertOne(user);
  if (profile) {
    try {
      await db.collection("Visitors").insertOne({ _id: user._id, ...profile });
    } catch (error) {
      await db.collection("Users").deleteOne({ _id: user._id });
      throw error;
    }
  }
  return user;
}
export function auth(router, db, secret) {
  ensure(
    secret?.length >= 32,
    "Set JWT_SECRET to at least 32 random characters.",
  );
  const users = db.collection("Users");
  const cookie = {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
  const throttle = rateLimit({
    windowMs: 900000,
    limit: 60,
    message: { error: "Too many attempts. Try later." },
  });
  router.post("/register", throttle, async (req, res) => {
    await createUser(db, req.body, "visitor");
    res.status(201).json({ ok: true });
  });
  router.post("/login", throttle, async (req, res) => {
    const user = await users.findOne({
      email: email(req.body.email),
      active: true,
    });
    const password = await hash(
      req.body.password,
      user?.password.split(":")[0],
    );
    ensure(
      user &&
        timingSafeEqual(Buffer.from(password), Buffer.from(user.password)),
      "Incorrect email or password.",
      401,
    );
    const token = jwt.sign({ sub: String(user._id) }, secret, {
      expiresIn: "8h",
      algorithm: "HS256",
    });
    res
      .cookie("gatebook", token, { ...cookie, maxAge: 28800000 })
      .json({ ok: true });
  });
  router.post("/logout", (req, res) =>
    res.clearCookie("gatebook", cookie).end(),
  );
  router.use(async (req, res, next) => {
    let sub;
    try {
      sub = jwt.verify(req.cookies.gatebook, secret, {
        algorithms: ["HS256"],
      }).sub;
    } catch {}
    ensure(sub, "Sign in to continue.", 401);
    req.user = await users.findOne(
      { _id: id(sub), active: true },
      { projection: { password: 0 } },
    );
    ensure(req.user, "Session expired.", 401);
    next();
  });
  router.get("/me", (req, res) => res.json(req.user));
  router.get("/hosts", async (req, res) =>
    res.json(
      await users
        .find({ role: "host", active: true }, { projection: { name: 1 } })
        .toArray(),
    ),
  );
  router.get("/staff", allow("admin"), async (req, res) =>
    res.json(
      await users
        .find({ role: { $ne: "visitor" } }, { projection: { password: 0 } })
        .toArray(),
    ),
  );
  router.post("/staff", allow("admin"), async (req, res) => {
    ensure(
      ["host", "security"].includes(req.body.role),
      "Select a staff role.",
    );
    await createUser(db, req.body, req.body.role);
    res.status(201).json({ ok: true });
  });
  router.patch("/staff/:id", allow("admin"), async (req, res) => {
    ensure(typeof req.body.active === "boolean", "Choose active or inactive.");
    const result = await users.updateOne(
      { _id: id(req.params.id), role: { $in: ["host", "security"] } },
      { $set: { active: req.body.active } },
    );
    ensure(result.matchedCount, "Staff member not found.", 404);
    res.json({ ok: true });
  });
}
