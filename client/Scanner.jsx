import React, { useState, useRef, useEffect } from "react";
import { api, date } from "./api";
import { ScanLine } from "lucide-react";

export default function Scanner({ run, busy }) {
  const [code, setCode] = useState(""),
    [pass, setPass] = useState(null),
    [message, setMessage] = useState("");
  const video = useRef(),
    [camera, setCamera] = useState(false);
  useEffect(() => {
    if (!camera) return;
    let stopped = false,
      controls;
    import("@zxing/browser")
      .then(async ({ BrowserQRCodeReader }) => {
        if (stopped) return;
        controls = await new BrowserQRCodeReader().decodeFromVideoDevice(
          undefined,
          video.current,
          (result, err, c) => {
            if (result && !stopped) {
              c.stop();
              setCode(result.getText());
              setPass(null);
              setCamera(false);
            }
          },
        );
        if (stopped) controls.stop();
      })
      .catch(() => {
        if (!stopped) {
          setMessage("Camera unavailable. Enter the badge code instead.");
          setCamera(false);
        }
      });
    return () => {
      stopped = true;
      controls?.stop();
    };
  }, [camera]);
  return (
    <div className="panel narrow">
      <h2>Verify visitor</h2>
      <p>
        Scan the badge or paste its code. Match the visitor to their photo
        before recording entry or exit.
      </p>
      <button
        onClick={() => {
          setCamera(!camera);
          setMessage("");
          setPass(null);
        }}
      >
        <ScanLine />
        {camera ? "Stop camera" : "Start camera"}
      </button>
      {camera && <video ref={video} muted playsInline />}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setCamera(false);
          setMessage("");
          run(async () => setPass(await api("verify", { code })));
        }}
      >
        <label>
          Badge code
          <input
            required
            disabled={busy}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setPass(null);
            }}
          />
        </label>
        <button className="primary" disabled={busy}>
          Verify pass
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      {pass && (
        <div className="badge">
          <img className="photo" src={pass.photo} alt="Registered visitor" />
          <h2>{pass.visitorName}</h2>
          <p>
            {pass.hostName} · {pass.location}
          </p>
          <p>
            {date(pass.start)} – {date(pass.end)}
          </p>
          <b>{pass.status}</b>
          {["Issued", "Inside"].includes(pass.status) && (
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const result = await api("scan", {
                    code: pass.code,
                    action: pass.status === "Issued" ? "In" : "Out",
                  });
                  setMessage(pass.visitorName + " · " + result.status);
                  setPass(null);
                  setCode("");
                })
              }
            >
              {pass.status === "Issued" ? "Check in" : "Check out"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
