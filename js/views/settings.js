import {
  getState,
  subscribe,
  updateSettings,
  resetState,
} from "../store.js";
import { escapeHtml } from "../utils.js";
import { toast, confirmDialog } from "../ui.js";

export function renderSettings(root) {
  const draw = () => {
    const s = getState().settings;
    const stats = {
      medicines: getState().medicines.length,
      doctors: getState().doctors.length,
      visits: getState().visits.length,
      reminders: getState().reminders.length,
    };

    root.innerHTML = `
      <section class="page-header">
        <div>
          <h1>Impostazioni</h1>
          <p>Preferenze, backup e gestione dei tuoi dati.</p>
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">Avvisi e soglie</h2>
        <div class="card-sub">Personalizza quando ricevere allerte</div>
        <form id="settingsForm" class="grid-2">
          <div class="field">
            <label>Preavviso scadenza farmaci (giorni)</label>
            <input type="number" name="warnDaysExpiry" min="1" max="365" value="${escapeHtml(String(s.warnDaysExpiry ?? 30))}" />
          </div>
          <div class="field">
            <label>Soglia scorta bassa di default (unità)</label>
            <input type="number" name="warnDaysLowStock" min="0" max="100" value="${escapeHtml(String(s.warnDaysLowStock ?? 3))}" />
          </div>
          <div style="grid-column:1/-1;display:flex;justify-content:flex-end">
            <button class="btn" type="submit">Salva impostazioni</button>
          </div>
        </form>
      </section>

      <section class="card" style="margin-top:16px">
        <h2 class="card-title">I tuoi dati</h2>
        <div class="card-sub">Tutti i dati sono salvati solo su questo dispositivo (localStorage).</div>
        <dl class="kv">
          <dt>Medici</dt><dd>${stats.doctors}</dd>
          <dt>Visite</dt><dd>${stats.visits}</dd>
          <dt>Farmaci</dt><dd>${stats.medicines}</dd>
          <dt>Promemoria</dt><dd>${stats.reminders}</dd>
          <dt>Creato il</dt><dd>${escapeHtml(s.createdAt || "—")}</dd>
        </dl>
        <div class="divider"></div>
        <p class="muted" style="margin-top:0">
          Usa "Esporta" nella barra in alto per scaricare un backup JSON, "Importa" per ripristinarlo su un altro dispositivo.
        </p>
      </section>

      <section class="card" style="margin-top:16px">
        <h2 class="card-title">Zona pericolosa</h2>
        <div class="card-sub">Le operazioni qui sotto sono irreversibili.</div>
        <button class="btn danger ghost" id="btnReset">Cancella tutti i dati</button>
      </section>
    `;

    root.querySelector("#settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      updateSettings({
        warnDaysExpiry: Number(f.get("warnDaysExpiry")) || 30,
        warnDaysLowStock: Number(f.get("warnDaysLowStock")) || 3,
      });
      toast("Impostazioni salvate", "ok");
    });
    root.querySelector("#btnReset").addEventListener("click", async () => {
      if (
        await confirmDialog(
          "Vuoi davvero cancellare TUTTI i tuoi dati (profilo, medici, visite, farmaci, promemoria)? L'operazione è irreversibile.",
          { danger: true, confirmText: "Cancella tutto" }
        )
      ) {
        resetState();
        toast("Dati cancellati", "ok");
      }
    });
  };

  draw();
  return subscribe(draw);
}
