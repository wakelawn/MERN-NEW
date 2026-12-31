import nodemailer from "nodemailer";

// The inbox works offline. Delivery failures never roll back an issued pass.
export async function notify(db, recipient, text) {
  const env = process.env;
  const inbox = db.collection("Notifications");
  const { insertedId } = await inbox.insertOne({
    recipient,
    text,
    at: new Date(),
  });
  if (process.env.DISABLE_DELIVERY === "1") return;
  const user = await db.collection("Users").findOne({ _id: recipient });
  const profile = await db.collection("Visitors").findOne({ _id: recipient });
  const jobs = {};
  if (env.SMTP_HOST && env.MAIL_FROM && user) {
    const port = Number(env.SMTP_PORT || 587);
    const mail = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
    });
    jobs.email = mail.sendMail({
      from: env.MAIL_FROM,
      to: user.email,
      subject: "Gatebook visit update",
      text,
    });
  }
  if (profile?.phone && env.TWILIO_SID && env.TWILIO_TOKEN && env.TWILIO_FROM) {
    jobs.sms = fetch(
      "https://api.twilio.com/2010-04-01/Accounts/" +
        encodeURIComponent(env.TWILIO_SID) +
        "/Messages.json",
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(env.TWILIO_SID + ":" + env.TWILIO_TOKEN).toString(
              "base64",
            ),
        },
        body: new URLSearchParams({
          To: profile.phone,
          From: env.TWILIO_FROM,
          Body: text,
        }),
        signal: AbortSignal.timeout(10000),
      },
    ).then((r) => {
      if (!r.ok) throw Error("SMS failed");
    });
  }
  await Promise.all(
    Object.entries(jobs).map(async ([channel, job]) => {
      const status = await job.then(
        () => "accepted",
        () => "failed",
      );
      await inbox.updateOne(
        { _id: insertedId },
        { $set: { [channel]: status } },
      );
    }),
  );
}
