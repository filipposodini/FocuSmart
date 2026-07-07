import { registerRoute, setNotFound, startRouter } from "./router.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderProfile } from "./views/profile.js";
import { renderDoctors } from "./views/doctors.js";
import { renderVisits } from "./views/visits.js";
import { renderCabinet } from "./views/cabinet.js";
import { renderReminders } from "./views/reminders.js";
import { renderPharmacy } from "./views/pharmacy.js";
import { renderSettings } from "./views/settings.js";
import {
  getState,
  replaceState,
} from "./store.js";
import { toast, confirmDialog } from "./ui.js";
import { download, readFileAsText } from "./utils.js";

registerRoute("dashboard", renderDashboard);
registerRoute("profilo", renderProfile);
registerRoute("medici", renderDoctors);
registerRoute("visite", renderVisits);
registerRoute("armadietto", renderCabinet);
registerRoute("scadenze", renderReminders);
registerRoute("farmacia", renderPharmacy);
registerRoute("impostazioni", renderSettings);
setNotFound((root) => {
  root.innerHTML = `
    <div class="empty">
      <div class="empty-title">Pagina non trovata</div>
      <p>Il collegamento richiesto non esiste.</p>
      <a class="btn subtle" href="#/dashboard">Torna alla dashboard</a>
    </div>`;
});

// Mobile menu toggle
const sidebar = document.querySelector(".sidebar");
const menuBtn = document.getElementById("menuBtn");
const backdrop = document.createElement("div");
backdrop.className = "backdrop";
document.body.appendChild(backdrop);
menuBtn?.addEventListener("click", () => {
  sidebar.classList.toggle("open");
  backdrop.classList.toggle("open");
});
backdrop.addEventListener("click", () => {
  sidebar.classList.remove("open");
  backdrop.classList.remove("open");
});

// Export
document.getElementById("btnExport").addEventListener("click", () => {
  const data = getState();
  const filename = `salus-backup-${new Date().toISOString().slice(0, 10)}.json`;
  download(filename, JSON.stringify(data, null, 2));
  toast("Backup scaricato", "ok");
});

// Import
const fileInput = document.getElementById("fileImport");
document.getElementById("btnImport").addEventListener("click", () => {
  fileInput.click();
});
fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  fileInput.value = "";
  if (!file) return;
  try {
    const text = await readFileAsText(file);
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object")
      throw new Error("File non valido");
    if (
      await confirmDialog(
        "Importare questo backup? I dati attuali verranno sostituiti.",
        { danger: true, confirmText: "Sostituisci" }
      )
    ) {
      replaceState(parsed);
      toast("Backup importato", "ok");
    }
  } catch (e) {
    console.error(e);
    toast("Errore nell'importazione: " + e.message, "danger");
  }
});

startRouter();
