import { randomBytes } from "node:crypto";
import QRCode from "qrcode";
import PDFDocument from "pdfkit";
import { allow, ensure, id, field } from "./auth.js";
import { notify } from "./notify.js";

export function badges(router, db, scope) {
  const passes = db.collection("Passes"),
    logs = db.collection("CheckLogs"),
    visits = db.collection("Appointments");
  const desk = allow("admin", "security");
  router.post("/passes/:id", desk, async (req, res) => {
    const visit = await visits.findOne({
      _id: id(req.params.id),
      status: "Approved",
      end: { $gt: new Date() },
    });
    ensure(visit, "An active approval is required.", 409);
    // Reuse the appointment key so concurrent issue requests cannot create two badges.
    const pass = {
      ...visit,
      status: "Issued",
      code: randomBytes(24).toString("base64url"),
      issuedBy: req.user._id,
      issuedAt: new Date(),
    };
    await passes.insertOne(pass);
    notify(
      db,
      pass.visitor,
      "Your digital pass for " + pass.location + " is ready in Gatebook.",
    ).catch(() => console.error("Notification failed"));
    res.status(201).json({ id: pass._id });
  });
  router.get(
    "/passes/:id",
    allow("admin", "visitor", "security"),
    async (req, res) => {
      const pass = await passes.findOne({
        _id: id(req.params.id),
        ...scope(req.user),
      });
      ensure(pass, "Pass not found.", 404);
      const { photo } = await db
        .collection("Visitors")
        .findOne({ _id: pass.visitor });
      const qr = await QRCode.toDataURL(pass.code, { width: 300 });
      if (req.query.pdf !== "1") return res.json({ ...pass, qr, photo });
      res.attachment("gatebook-pass.pdf");
      const doc = new PDFDocument({ size: [360, 570], margin: 24 });
      doc.pipe(res);
      doc
        .rect(0, 0, 360, 55)
        .fill("#123c36")
        .fillColor("white")
        .fontSize(18)
        .text("Gatebook     /     VISITOR", 24, 18);
      doc.image(photo, 136, 70, { width: 88 });
      doc
        .fillColor("#123c36")
        .fontSize(17)
        .text(pass.visitorName, 24, 170, {
          align: "center",
          height: 42,
          ellipsis: true,
        });
      doc
        .fontSize(11)
        .text(pass.hostName + "  /  " + pass.location, 24, 214, {
          align: "center",
          height: 32,
          ellipsis: true,
        });
      doc.image(qr, 70, 247, { width: 220 });
      doc
        .fontSize(10)
        .text(
          "From " +
            pass.start.toISOString() +
            "\nUntil " +
            pass.end.toISOString(),
          24,
          480,
          { align: "center" },
        );
      doc.text(pass.code, 24, 525, { align: "center" });
      doc.end();
    },
  );
  router.post("/verify", desk, async (req, res) => {
    const pass = await passes.findOne({ code: field(req.body.code) });
    ensure(pass, "Unknown pass.", 404);
    const { photo } = await db
      .collection("Visitors")
      .findOne({ _id: pass.visitor });
    res.json({ ...pass, photo });
  });
  router.post("/scan", desk, async (req, res) => {
    const { action } = req.body;
    ensure(["In", "Out"].includes(action), "Choose check-in or check-out.");
    const at = new Date(),
      entering = action === "In";
    // Compare and change state in one write. Late departures must remain possible.
    const condition = entering
      ? { status: "Issued", start: { $lte: at }, end: { $gt: at } }
      : { status: "Inside" };
    const log = {
      action,
      at,
      operator: req.user.name,
      operatorId: req.user._id,
    };
    const pass = await passes.findOneAndUpdate(
      { code: field(req.body.code), ...condition },
      {
        $set: { status: entering ? "Inside" : "Exited" },
        $push: { history: log },
      },
      { returnDocument: "after" },
    );
    ensure(pass, "Pass outside its time window or already scanned.", 409);
    await logs.insertOne({
      ...log,
      pass: pass._id,
      visitorName: pass.visitorName,
      hostName: pass.hostName,
      location: pass.location,
    });
    res.json({ status: pass.status });
  });
  router.get("/logs", desk, async (req, res) =>
    res.json(await logs.find().sort({ at: -1 }).toArray()),
  );
}
