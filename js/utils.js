export const uid = () =>
  "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);

export const escapeHtml = (s = "") =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const clone = (o) => JSON.parse(JSON.stringify(o));

export const today = () => new Date().toISOString().slice(0, 10);

export function formatDateIT(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  return d.toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTimeIT(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  return d.toLocaleString("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysUntil(iso) {
  if (!iso) return null;
  const target = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""));
  if (isNaN(target)) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.round((target - now) / (1000 * 60 * 60 * 24));
  return diff;
}

export function expiryStatus(iso, warnDays = 30) {
  const d = daysUntil(iso);
  if (d === null) return { label: "—", cls: "" };
  if (d < 0)
    return {
      label: `Scaduto da ${Math.abs(d)} g`,
      cls: "danger",
      urgency: 3,
      days: d,
    };
  if (d === 0)
    return { label: "Scade oggi", cls: "danger", urgency: 3, days: d };
  if (d <= 7)
    return {
      label: `Scade in ${d} g`,
      cls: "danger",
      urgency: 2,
      days: d,
    };
  if (d <= warnDays)
    return {
      label: `Scade in ${d} g`,
      cls: "warn",
      urgency: 1,
      days: d,
    };
  return { label: `Scade in ${d} g`, cls: "ok", urgency: 0, days: d };
}

export function debounce(fn, ms = 200) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function download(filename, text, mime = "application/json") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
