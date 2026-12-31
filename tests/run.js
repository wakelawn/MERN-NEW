import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient, ObjectId } from "mongodb";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createApp } from "../api/app.js";
import { seed } from "../seed.js";

process.env.DISABLE_DELIVERY = "1";
const mongo = await MongoMemoryServer.create({ binary: { version: "7.0.24" } });
const client = new MongoClient(mongo.getUri());
const db = client.db("test");
let browser, server;
try {
  await seed(db);
  server = (await createApp(db, randomBytes(32).toString("hex"))).listen(
    0,
    "127.0.0.1",
  );
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  const password = "GatebookDemo42!";
  function session() {
    let cookie = "";
    return async (path, body, status = 200, method = body ? "POST" : "GET") => {
      const r = await fetch(url + "/api/" + path, {
        method,
        headers: { cookie, "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (r.headers.has("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      assert.equal(r.status, status, path);
      if (r.headers.get("content-type")?.includes("pdf"))
        return Buffer.from(await r.arrayBuffer());
      return r.json();
    };
  }
  const [admin, security, host, visitor, guest] = Array.from(
    { length: 5 },
    session,
  );
  await admin("visits", null, 401);
  for (const [role, call] of Object.entries({ admin, security, host, visitor }))
    await call("login", { email: role + "@example.test", password });
  await visitor("staff", null, 403);
  await host("logs", null, 403);
  await admin(
    "staff",
    { name: "Test Host", email: "extra@example.test", password, role: "host" },
    201,
  );
  const other = session();
  await other("login", { email: "extra@example.test", password });
  const profile = await db.collection("Visitors").findOne();
  const email = "new@example.test";
  await guest(
    "register",
    {
      name: "Test visitor",
      photo: profile.photo,
      password,
      email,
      role: "admin",
    },
    201,
  );
  await guest("login", { email, password });
  assert.equal((await guest("me")).role, "visitor");
  const info = {
    location: "Atrium",
    purpose: "Review",
    start: new Date(Date.now() - 5000),
    end: new Date(Date.now() + 3600000),
  };
  const appointment = await guest(
    "visits",
    { ...info, host: (await host("me"))._id },
    201,
  );
  const key = appointment._id;
  await other("visits/" + key, { status: "Approved" }, 409, "PATCH");
  await security("passes/" + key, {}, 409);
  await host("visits/" + key, { status: "Approved" }, 200, "PATCH");
  await security("passes/" + key, {}, 201);
  await security("passes/" + key, {}, 409);
  await visitor("passes/" + key, null, 404);
  const { code, qr } = await guest("passes/" + key);
  assert(qr.startsWith("data:image/png"));
  const pdf = await guest("passes/" + key + "?pdf=1");
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
  await guest("scan", { code, action: "In" }, 403);
  await security("verify", { code: "bad" }, 404);
  const results = await Promise.allSettled(
    [1, 2].map(() => security("scan", { code, action: "In" })),
  );
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(results.find((x) => x.status === "rejected").reason.actual, 409);
  await security("scan", { code, action: "Out" });
  await security("scan", { code, action: "In" }, 409);
  assert.equal((await admin("logs")).filter((l) => l.pass === key).length, 2);
  const future = await host(
    "visits",
    { ...info, email, start: new Date(Date.now() + 600000) },
    201,
  );
  await admin("passes/" + future._id, {}, 201);
  await security(
    "scan",
    { code: (await guest("passes/" + future._id)).code, action: "In" },
    409,
  );
  assert((await guest("notifications")).length);
  await admin(
    "staff/" + (await other("me"))._id,
    { active: false },
    200,
    "PATCH",
  );
  await other("me", null, 401);
  console.log(
    "Registration, roles, approval, invitation, badge, timing, duplicate scans, logs and inbox passed",
  );
  if (process.env.BROWSER_TEST) {
    // Keep screenshots limited to the demo records.
    const testIds = [appointment._id, future._id].map(
      (value) => new ObjectId(value),
    );
    await db.collection("Appointments").deleteMany({ _id: { $in: testIds } });
    await db.collection("CheckLogs").deleteMany({ pass: { $in: testIds } });
    browser = await chromium.launch({ channel: "chrome" });
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    page.setDefaultTimeout(6000);
    page.on("pageerror", (err) => console.error(err.message));
    const shot = async (name) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: "screenshots/" + name + ".png",
        fullPage: name !== "badge",
      });
    };
    await page.goto(url);
    await page.getByLabel("Email").fill("admin@example.test");
    await page.getByLabel("Password").fill(password);
    await page.getByText("Sign in", { exact: true }).click();
    await page.getByText("Visitor register").waitFor();
    await shot("overview");
    await page.getByText("Reports", { exact: true }).click();
    await page.getByText("Scan history").waitFor();
    await shot("reports");
    await page.getByText("Overview", { exact: true }).first().click();
    await page.getByText("View pass", { exact: true }).first().click();
    await page.getByText("Download PDF").waitFor();
    await shot("badge");
    const badge = await page.locator("code").textContent();
    // Use the displayed badge as a virtual camera feed for the real ZXing decoder.
    await page.evaluate(async () => {
      const img = document.querySelector('img[alt="Pass QR code"]');
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 300;
      const ctx = canvas.getContext("2d");
      navigator.mediaDevices.getUserMedia = async () => {
        const stream = canvas.captureStream(15);
        const timer = setInterval(() => ctx.drawImage(img, 0, 0, 300, 300), 80);
        setTimeout(() => clearInterval(timer), 5000);
        return stream;
      };
    });
    await page.getByLabel("Close").click();
    await page.getByText("Scan pass", { exact: true }).first().click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByText("Start camera").click();
    await page.waitForFunction(
      (expected) => document.querySelector("form input")?.value === expected,
      badge,
      { timeout: 8000 },
    );
    await page.getByText("Verify pass").click();
    await page.getByAltText("Registered visitor").waitFor();
    await shot("verification");
    assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
    console.log("Browser pages and mobile verification passed");
    await page.getByText("Check in", { exact: true }).click();
    await page.getByRole("status").waitFor();
    console.log("Virtual camera QR and check-in passed");
  }
} finally {
  await browser?.close();
  server?.close();
  await client.close();
  await mongo.stop();
}
