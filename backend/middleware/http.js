export function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}
export function fail(status, message) {
  const e = new Error(message);
  e.status = status;
  throw e;
}
export function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
export async function body(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 20000) fail(413, "Request is too large.");
  }
  try {
    return JSON.parse(raw || "{}");
  } catch {
    fail(400, "Invalid JSON.");
  }
}
