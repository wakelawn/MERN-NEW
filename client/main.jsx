import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import {
  PanelsTopLeft,
  ScanLine,
  Bell,
  Users,
  History,
  LogOut,
  DoorOpen,
  CalendarDays,
  Clock3,
  Download,
  Plus,
  Search,
  RefreshCw,
  ArrowUpRight,
  TicketCheck,
  X,
} from "lucide-react";
import { api, date, download } from "./api";
import Scanner from "./Scanner";
import "@fontsource-variable/dm-sans";
import "./style.css";

const brand = (
  <strong className="brand">
    <DoorOpen />
    Gatebook
  </strong>
);
const fields = (e) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};
function Credentials({ name }) {
  return (
    <>
      {name && (
        <label>
          Full name
          <input name="name" maxLength={60} required />
        </label>
      )}
      <label>
        Email
        <input type="email" name="email" required />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={10}
          maxLength={128}
          placeholder="At least 10 characters"
        />
      </label>
    </>
  );
}
function Login({ run, busy, onLogin, error }) {
  const [register, change] = useState(false);
  return (
    <div className="login">
      <section>
        {brand}
        <h1>{register ? "Visitor registration" : "Welcome back"}</h1>
        <form
          onSubmit={(e) => {
            const data = fields(e);
            run(async () => {
              if (register) {
                const file = data.photo;
                if (file.size > 2800000)
                  throw Error("Choose a photo below 2.8 MB.");
                data.photo = await new Promise((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(reader.result);
                  reader.onerror = () => reject(Error("Invalid photo"));
                  reader.readAsDataURL(file);
                });
                await api("register", data);
              }
              await api("login", {
                email: data.email,
                password: data.password,
              });
              onLogin(await api("me"));
            });
          }}
        >
          <Credentials name={register} />
          {register && (
            <>
              <label>
                Mobile for SMS (optional)
                <input type="tel" name="phone" placeholder="+14155550123" />
              </label>
              <label>
                Visitor photo
                <input
                  name="photo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  required
                />
              </label>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {register ? "Create visitor account" : "Sign in"}
            <ArrowUpRight />
          </button>
        </form>
        <button className="link" onClick={() => change(!register)}>
          {register ? "Back to sign in" : "Register as a visitor"}
        </button>
      </section>
    </div>
  );
}
function Appointment({ host, hosts, save, busy }) {
  return (
    <form
      onSubmit={(e) => {
        const data = fields(e);
        data.start = new Date(data.start).toISOString();
        data.end = new Date(data.end).toISOString();
        save(data);
      }}
    >
      {host ? (
        <label>
          Registered visitor email
          <input type="email" name="email" required />
        </label>
      ) : (
        <label>
          Host
          <select required name="host">
            {hosts.map((h) => (
              <option key={h._id} value={h._id}>
                {h.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Location
        <input
          required
          name="location"
          maxLength={60}
          placeholder="North Lobby"
        />
      </label>
      <label>
        Purpose
        <input required name="purpose" maxLength={120} />
      </label>
      {["start", "end"].map((key) => (
        <label key={key}>
          {key === "start" ? "Arrival" : "Departure"}
          <input required type="datetime-local" name={key} />
        </label>
      ))}
      <button className="primary" disabled={busy}>
        {host ? "Send invitation" : "Request approval"}
      </button>
    </form>
  );
}
function Badge({ pass }) {
  return (
    <div className="badge">
      <img className="photo" src={pass.photo} alt="Visitor" />
      <h2>{pass.visitorName}</h2>
      <p>
        {pass.hostName} · {pass.location}
      </p>
      <p>
        {date(pass.start)} – {date(pass.end)}
      </p>
      <img width="205" src={pass.qr} alt="Pass QR code" />
      <code>{pass.code}</code>
      <a className="primary" href={"/api/passes/" + pass._id + "?pdf=1"}>
        <Download />
        Download PDF
      </a>
    </div>
  );
}
function Register({ rows, logs = false, role, run, busy, open }) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState(""),
    [location, setLocation] = useState("");
  const desk = ["admin", "security"].includes(role);
  const keys = logs
    ? ["visitorName", "hostName", "location", "at", "action", "operator"]
    : [
        "visitorName",
        "hostName",
        "location",
        "purpose",
        "start",
        "end",
        "status",
      ];
  const matches = rows
    .map((v) =>
      !logs &&
      new Date(v.end) <= new Date() &&
      ["Pending", "Approved", "Issued"].includes(v.status)
        ? { ...v, status: "Expired" }
        : v,
    )
    .filter(
      (v) =>
        (!filter || filter === (logs ? v.action : v.status)) &&
        (!location || location === v.location) &&
        keys.some((k) => v[k]?.toLowerCase().includes(search.toLowerCase())),
    );
  return (
    <div className="panel register">
      <div className="bar">
        <h2>
          {logs ? "Scan history" : "Visitor register"}{" "}
          <small>{matches.length}</small>
        </h2>
        {desk && (
          <button onClick={() => download(matches, keys)}>
            <Download />
            Export CSV
          </button>
        )}
      </div>
      <div className="filters">
        <label className="search">
          <Search />
          <input
            aria-label="Search"
            placeholder="Search visitors, hosts…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <select aria-label="Status" onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          {(logs
            ? ["In", "Out"]
            : [
                "Pending",
                "Approved",
                "Issued",
                "Inside",
                "Exited",
                "Declined",
                "Expired",
              ]
          ).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Location"
          onChange={(e) => setLocation(e.target.value)}
        >
          <option value="">All locations</option>
          {[...new Set(rows.map((v) => v.location))].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Visitor",
                "Host",
                "Location",
                logs ? "Time" : "Arrival",
                "Status",
                logs ? "Officer" : "Actions",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matches.map((v) => {
              const status = logs ? v.action : v.status;
              return (
                <tr key={v._id}>
                  <td>
                    <div className="person">
                      <i>
                        {v.visitorName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </i>
                      <div>
                        <b>{v.visitorName}</b>
                        {!logs && <small>{v.purpose}</small>}
                      </div>
                    </div>
                  </td>
                  <td>{v.hostName}</td>
                  <td>{v.location}</td>
                  <td>
                    {date(v.at || v.start)}
                    {!logs && <small>Until {date(v.end)}</small>}
                  </td>
                  <td>
                    <span className={"pill " + status}>{status}</span>
                  </td>
                  <td>
                    {logs ? (
                      v.operator
                    ) : (
                      <div className="actions">
                        {status === "Pending" &&
                          ["admin", "host"].includes(role) &&
                          ["Approved", "Declined"].map((decision) => (
                            <button
                              disabled={busy}
                              key={decision}
                              onClick={() =>
                                run(() =>
                                  api(
                                    "visits/" + v._id,
                                    { status: decision },
                                    "PATCH",
                                  ),
                                )
                              }
                            >
                              {decision === "Approved" ? "Approve" : "Decline"}
                            </button>
                          ))}
                        {desk && status === "Approved" && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              run(() => api("passes/" + v._id, {}))
                            }
                          >
                            Issue pass
                          </button>
                        )}
                        {role !== "host" &&
                          ["Issued", "Inside"].includes(status) && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                run(async () =>
                                  open(await api("passes/" + v._id)),
                                )
                              }
                            >
                              View pass
                            </button>
                          )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!matches.length && <p className="empty">No matching visits</p>}
    </div>
  );
}
function App() {
  const [user, setUser] = useState(),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [modal, open] = useState(null);
  const role = user?.role,
    desk = ["security", "admin"].includes(role);
  async function load() {
    const [visits, logs, staff, hosts, notifications] = await Promise.all(
      [
        "visits",
        desk ? "logs" : null,
        role === "admin" ? "staff" : null,
        role === "visitor" ? "hosts" : null,
        "notifications",
      ].map((path) => (path ? api(path) : [])),
    );
    setData({ visits, logs, staff, hosts, notifications });
  }
  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
      if (user) await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    function reset() {
      setUser(null);
      setData(null);
      open(null);
      setError("");
    }
    window.addEventListener("signedout", reset);
    api("me")
      .then(setUser)
      .catch(() => setUser(null));
    return () => window.removeEventListener("signedout", reset);
  }, []);
  useEffect(() => {
    if (user) run(async () => {});
  }, [user]);
  if (user === undefined) return <p>Loading…</p>;
  if (!user) return <Login {...{ run, busy, error }} onLogin={setUser} />;
  if (!data)
    return (
      <p>
        {error || "Loading visits…"}
        {error && <button onClick={() => run(load)}>Retry</button>}
      </p>
    );
  const { visits, logs, staff, hosts, notifications } = data;
  const routes = [
    ["/", "Overview", PanelsTopLeft],
    ...(desk
      ? [
          ["/scan", "Scan pass", ScanLine],
          ["/reports", "Reports", History],
        ]
      : []),
    ...(role === "admin" ? [["/staff", "Staff", Users]] : []),
    ["/inbox", "Inbox", Bell],
  ];
  const close = () => {
    open(null);
    setError("");
  };
  const stats = [
    ["Total visits", visits.length, CalendarDays],
    [
      "Pending",
      visits.filter(
        (v) => v.status === "Pending" && new Date(v.end) > new Date(),
      ).length,
      Clock3,
    ],
    ["On site", visits.filter((v) => v.status === "Inside").length, Users],
    [
      "Checked out",
      visits.filter((v) => v.status === "Exited").length,
      TicketCheck,
    ],
  ];
  return (
    <div className="layout">
      <aside>
        {brand}
        <nav>
          {routes.map(([path, title, Icon]) => (
            <NavLink key={path} to={path}>
              <Icon />
              {title}
            </NavLink>
          ))}
        </nav>
        <footer>
          <b>{user.name}</b>
          <small>{role}</small>
          <button
            onClick={async () => {
              await api("logout", {});
              window.location.assign("/");
            }}
          >
            {" "}
            <LogOut />
            Sign out
          </button>
        </footer>
      </aside>
      <main>
        <header>
          <span>Visitor management</span>
          <button
            aria-label="Refresh"
            onClick={() => run(async () => {})}
            disabled={busy}
          >
            <RefreshCw />
          </button>
        </header>
        {error && !modal && <p role="alert">{error}</p>}
        <Routes>
          <Route
            path="/"
            element={
              <>
                <div className="bar title">
                  <div>
                    <p>
                      {new Date().toLocaleDateString("en-GB", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })}
                    </p>
                    <h1>Overview</h1>
                  </div>
                  {desk ? (
                    <NavLink className="primary" to="/scan">
                      <ScanLine />
                      Scan pass
                    </NavLink>
                  ) : (
                    <button className="primary" onClick={() => open("visit")}>
                      <Plus />
                      {role === "host" ? "Invite visitor" : "New visit"}
                    </button>
                  )}
                </div>
                <div className="stats">
                  {stats.map(([label, n, Icon]) => (
                    <article key={label}>
                      <Icon />
                      <p>{label}</p>
                      <strong>{n}</strong>
                    </article>
                  ))}
                </div>
                <Register rows={visits} {...{ role, open, busy, run }} />
              </>
            }
          />
          {desk && (
            <>
              <Route path="/scan" element={<Scanner {...{ busy, run }} />} />
              <Route
                path="/reports"
                element={
                  <>
                    <h1>Reports</h1>
                    <Register logs rows={logs} {...{ role, open, busy, run }} />
                  </>
                }
              />
            </>
          )}
          {role === "admin" && (
            <Route
              path="/staff"
              element={
                <>
                  <div className="bar">
                    <h1>Staff</h1>
                    <button className="primary" onClick={() => open("staff")}>
                      Add staff
                    </button>
                  </div>
                  <div className="panel">
                    {staff.map((s) => (
                      <div className="bar row" key={s._id}>
                        <div>
                          <b>
                            {s.name} · {s.role}
                          </b>
                          <small>{s.email}</small>
                        </div>
                        {s.role !== "admin" && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              run(() =>
                                api(
                                  "staff/" + s._id,
                                  { active: !s.active },
                                  "PATCH",
                                ),
                              )
                            }
                          >
                            {s.active ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              }
            />
          )}
          <Route
            path="/inbox"
            element={
              <>
                <h1>Inbox</h1>
                <div className="panel">
                  {notifications.length
                    ? notifications.map((n) => (
                        <div key={n._id} className="row">
                          {n.text}
                          <small>{date(n.at)}</small>
                        </div>
                      ))
                    : "No notifications yet."}
                </div>
              </>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {modal && (
        <div className="overlay">
          <section role="dialog" aria-modal="true">
            <div className="bar">
              <h2>
                {modal === "staff"
                  ? "Add staff"
                  : modal === "visit"
                    ? "New appointment"
                    : "Visitor pass"}
              </h2>
              <button aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
            {modal === "visit" ? (
              <Appointment
                host={role === "host"}
                hosts={hosts}
                busy={busy}
                save={(data) =>
                  run(async () => {
                    await api("visits", data);
                    close();
                  })
                }
              />
            ) : modal === "staff" ? (
              <form
                onSubmit={(e) => {
                  const data = fields(e);
                  run(async () => {
                    await api("staff", data);
                    close();
                  });
                }}
              >
                <Credentials name />
                <label>
                  Role
                  <select name="role">
                    <option>host</option>
                    <option>security</option>
                  </select>
                </label>
                <button disabled={busy} className="primary">
                  Create account
                </button>
              </form>
            ) : (
              <Badge pass={modal} />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
