export async function api(path, body, method = body ? "POST" : "GET") {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 401 && path !== "login")
    window.dispatchEvent(new Event("signedout"));
  const result = await response.json().catch(() => null);
  if (!response.ok) throw Error(result?.error || "Request failed. Try again.");
  return result;
}
export const date = (value) =>
  new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export function download(rows, keys) {
  const line = (values) =>
    values
      .map((value) => {
        let s = String(value ?? "");
        if (/^\s*[=+@-]/.test(s)) s = "'" + s;
        return '"' + s.replaceAll('"', '""') + '"';
      })
      .join(",");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        [line(keys), ...rows.map((row) => line(keys.map((k) => row[k])))].join(
          "\r\n",
        ),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "gatebook-report.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
