import {
  getState,
  subscribe,
  upsertReminder,
  deleteReminder,
} from "../store.js";
import { escapeHtml, formatDateIT, expiryStatus, daysUntil } from "../utils.js";
import { openModal, closeModal, toast, confirmDialog } from "../ui.js";

export function renderReminders(root) {
  const draw = () => {
    const s = getState();
    const warn = s.settings.warnDaysExpiry || 30;
    const today = new Date().toISOString().slice(0, 10);

    // Derived expiries from medicines
    const medExpiries = (s.medicines || [])
      .filter((m) => m.expiry)
      .map((m) => ({
        kind: "farmaco",
        title: `${m.name} in scadenza`,
        when: m.expiry,
        notes: `Scorta: ${m.stock ?? 0} ${m.unit || ""}`,
        source: "medicine",
        sourceId: m.id,
      }));

    const visitReminders = (s.visits || [])
      .filter((v) => v.date && v.date >= today)
      .map((v) => ({
        kind: "visita",
        title: v.reason || v.specialty || "Visita medica",
        when: v.date,
        notes: v.doctorName ? `Con ${v.doctorName}` : "",
        source: "visit",
        sourceId: v.id,
      }));

    const manual = (s.reminders || []).map((r) => ({
      ...r,
      source: "manual",
      sourceId: r.id,
    }));

    const all = [...manual, ...medExpiries, ...visitReminders]
      .filter((r) => r.when)
      .sort((a, b) => a.when.localeCompare(b.when));

    const upcoming = all.filter((r) => daysUntil(r.when) >= 0);
    const past = all.filter((r) => daysUntil(r.when) < 0);

    root.innerHTML = `
      <section class="page-header">
        <div>
          <h1>Scadenze & promemoria</h1>
          <p>Visite in programma, richiami, scadenze farmaci e i tuoi promemoria personali.</p>
        </div>
        <div>
          <button class="btn" id="addRem">+ Nuovo promemoria</button>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">In arrivo</h2>
            <div class="card-sub">Ordinati per data</div>
          </div>
        </div>
        ${
          upcoming.length
            ? `<div class="row-list">${upcoming.map(renderRow).join("")}</div>`
            : `<div class="empty">Nessuna scadenza o promemoria in arrivo.</div>`
        }
      </section>

      ${
        past.length
          ? `<section class="card" style="margin-top:16px">
        <div class="card-header">
          <div>
            <h2 class="card-title">Passati / scaduti</h2>
            <div class="card-sub">${past.length} element${past.length === 1 ? "o" : "i"}</div>
          </div>
        </div>
        <div class="row-list">${past.map(renderRow).join("")}</div>
      </section>`
          : ""
      }
    `;

    root.querySelector("#addRem").addEventListener("click", () => openForm());
    root.querySelectorAll("[data-edit-rem]").forEach((b) =>
      b.addEventListener("click", () =>
        openForm(getState().reminders.find((x) => x.id === b.dataset.editRem))
      )
    );
    root.querySelectorAll("[data-del-rem]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (
          await confirmDialog("Eliminare questo promemoria?", {
            danger: true,
            confirmText: "Elimina",
          })
        ) {
          deleteReminder(b.dataset.delRem);
          toast("Promemoria eliminato", "ok");
        }
      })
    );
  };

  function renderRow(r) {
    const st = expiryStatus(r.when);
    return `
      <div class="row">
        <div class="row-main">
          <div class="row-title">${escapeHtml(r.title)}</div>
          <div class="row-sub">
            <span>${formatDateIT(r.when)}</span>
            <span class="badge ${st.cls}">${st.label}</span>
            <span class="badge info">${escapeHtml(r.kind || "promemoria")}</span>
            ${r.notes ? `<span>·  ${escapeHtml(r.notes)}</span>` : ""}
            ${r.source !== "manual" ? `<span class="muted">·  automatico</span>` : ""}
          </div>
        </div>
        <div class="row-actions">
          ${
            r.source === "manual"
              ? `<button class="btn ghost sm" data-edit-rem="${r.id}">Modifica</button>
                 <button class="btn ghost sm danger" data-del-rem="${r.id}">Elimina</button>`
              : ""
          }
        </div>
      </div>
    `;
  }

  draw();
  return subscribe(draw);
}

function openForm(r = null) {
  const isEdit = !!r;
  const val = r || {
    kind: "controllo",
    title: "",
    when: new Date().toISOString().slice(0, 10),
    notes: "",
  };
  const body = document.createElement("form");
  body.innerHTML = `
    <div class="grid-2">
      <div class="field">
        <label>Tipo</label>
        <select name="kind">
          ${["visita", "farmaco", "controllo", "esame", "richiamo", "altro"]
            .map(
              (k) =>
                `<option ${k === val.kind ? "selected" : ""} value="${k}">${k[0].toUpperCase() + k.slice(1)}</option>`
            )
            .join("")}
        </select>
      </div>
      <div class="field">
        <label>Data</label>
        <input name="when" type="date" required value="${escapeHtml(val.when)}" />
      </div>
    </div>
    <div class="field">
      <label>Titolo</label>
      <input name="title" required value="${escapeHtml(val.title)}" placeholder="Es. Analisi del sangue" />
    </div>
    <div class="field">
      <label>Note</label>
      <textarea name="notes">${escapeHtml(val.notes)}</textarea>
    </div>
  `;
  const footer = document.createElement("div");
  footer.innerHTML = `
    <button class="btn ghost" type="button" data-cancel>Annulla</button>
    <button class="btn" type="button" data-save>${isEdit ? "Salva" : "Aggiungi"}</button>
  `;
  openModal({
    title: isEdit ? "Modifica promemoria" : "Nuovo promemoria",
    body,
    footer,
  });
  footer.querySelector("[data-cancel]").addEventListener("click", closeModal);
  footer.querySelector("[data-save]").addEventListener("click", () => {
    const f = new FormData(body);
    if (!f.get("title").trim() || !f.get("when"))
      return toast("Titolo e data obbligatori", "danger");
    upsertReminder({
      id: r?.id,
      kind: f.get("kind"),
      title: f.get("title").trim(),
      when: f.get("when"),
      notes: f.get("notes"),
    });
    closeModal();
    toast(isEdit ? "Promemoria aggiornato" : "Promemoria aggiunto", "ok");
  });
}
