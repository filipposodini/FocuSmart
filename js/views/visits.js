import {
  getState,
  subscribe,
  upsertVisit,
  deleteVisit,
} from "../store.js";
import {
  escapeHtml,
  formatDateIT,
  today,
  readFileAsDataURL,
} from "../utils.js";
import { openModal, closeModal, toast, confirmDialog } from "../ui.js";

export function renderVisits(root) {
  let query = "";
  let mode = "tutte"; // 'tutte' | 'future' | 'passate'

  const draw = () => {
    const s = getState();
    const now = new Date().toISOString().slice(0, 10);
    let visits = [...s.visits].sort((a, b) =>
      (b.date || "").localeCompare(a.date || "")
    );
    if (mode === "future") visits = visits.filter((v) => (v.date || "") >= now);
    if (mode === "passate") visits = visits.filter((v) => (v.date || "") < now);
    if (query) {
      const q = query.toLowerCase();
      visits = visits.filter((v) =>
        [v.reason, v.diagnosis, v.doctorName, v.specialty, v.notes]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    root.innerHTML = `
      <section class="page-header">
        <div>
          <h1>Visite mediche</h1>
          <p>Storico visite, diagnosi, prescrizioni e referti allegati.</p>
        </div>
        <div>
          <button class="btn" id="addVisit">+ Nuova visita</button>
        </div>
      </section>

      <div class="list-toolbar">
        <input class="search" placeholder="Cerca per motivo, diagnosi, medico…" value="${escapeHtml(query)}" id="searchV" />
        <select class="select-inline" id="modeV">
          <option value="tutte" ${mode === "tutte" ? "selected" : ""}>Tutte</option>
          <option value="future" ${mode === "future" ? "selected" : ""}>Future / oggi</option>
          <option value="passate" ${mode === "passate" ? "selected" : ""}>Passate</option>
        </select>
      </div>

      ${
        visits.length
          ? `<div class="row-list">
              ${visits
                .map((v) => renderRow(v))
                .join("")}
            </div>`
          : `<div class="empty">
              <div class="empty-title">Nessuna visita</div>
              <p>Aggiungi la tua prima visita medica per iniziare a costruire il tuo storico.</p>
              <button class="btn subtle" id="emptyAdd">+ Nuova visita</button>
            </div>`
      }
    `;

    root.querySelector("#searchV").addEventListener("input", (e) => {
      query = e.target.value;
      draw();
    });
    root.querySelector("#modeV").addEventListener("change", (e) => {
      mode = e.target.value;
      draw();
    });
    root.querySelector("#addVisit")?.addEventListener("click", () => openForm());
    root.querySelector("#emptyAdd")?.addEventListener("click", () => openForm());

    root.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () =>
        openForm(getState().visits.find((x) => x.id === b.dataset.edit))
      )
    );
    root.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (
          await confirmDialog("Eliminare questa visita e i relativi allegati?", {
            danger: true,
            confirmText: "Elimina",
          })
        ) {
          deleteVisit(b.dataset.del);
          toast("Visita eliminata", "ok");
        }
      })
    );
    root.querySelectorAll("[data-details]").forEach((b) =>
      b.addEventListener("click", () =>
        openDetails(getState().visits.find((x) => x.id === b.dataset.details))
      )
    );
  };

  const autoOpen = sessionStorage.getItem("salus.autoNewVisit");
  if (autoOpen) {
    sessionStorage.removeItem("salus.autoNewVisit");
    setTimeout(() => openForm(), 40);
  }

  draw();
  return subscribe(draw);
}

function renderRow(v) {
  const isFuture = v.date && v.date >= new Date().toISOString().slice(0, 10);
  return `
    <div class="row">
      <div class="row-main">
        <div class="row-title">${escapeHtml(v.reason || v.specialty || "Visita")}</div>
        <div class="row-sub">
          <span>${formatDateIT(v.date)}</span>
          ${v.doctorName ? `<span>·  ${escapeHtml(v.doctorName)}</span>` : ""}
          ${v.specialty ? `<span class="badge accent">${escapeHtml(v.specialty)}</span>` : ""}
          ${v.attachments?.length ? `<span class="badge info">${v.attachments.length} allegat${v.attachments.length === 1 ? "o" : "i"}</span>` : ""}
          ${isFuture ? `<span class="badge ok">In programma</span>` : ""}
        </div>
      </div>
      <div class="row-actions">
        <button class="btn ghost sm" data-details="${v.id}">Dettagli</button>
        <button class="btn ghost sm" data-edit="${v.id}">Modifica</button>
        <button class="btn ghost sm danger" data-del="${v.id}">Elimina</button>
      </div>
    </div>
  `;
}

function openDetails(v) {
  if (!v) return;
  const body = document.createElement("div");
  body.innerHTML = `
    <dl class="kv">
      <dt>Data</dt><dd>${formatDateIT(v.date)}</dd>
      <dt>Medico</dt><dd>${escapeHtml(v.doctorName || "—")}</dd>
      <dt>Specialità</dt><dd>${escapeHtml(v.specialty || "—")}</dd>
      <dt>Motivo</dt><dd>${escapeHtml(v.reason || "—")}</dd>
      <dt>Diagnosi</dt><dd>${escapeHtml(v.diagnosis || "—")}</dd>
      <dt>Prescrizioni</dt><dd>${escapeHtml(v.prescriptions || "—")}</dd>
      <dt>Note</dt><dd>${escapeHtml(v.notes || "—")}</dd>
    </dl>
    ${
      v.attachments?.length
        ? `<h3 class="section-title">Allegati (${v.attachments.length})</h3>
           <div class="row-list">${v.attachments
             .map(
               (a) => `
              <div class="row">
                <div class="row-main">
                  <div class="row-title">${escapeHtml(a.name)}</div>
                  <div class="row-sub">${a.size ? Math.round(a.size / 1024) + " KB" : ""}</div>
                </div>
                <div class="row-actions">
                  <a class="btn ghost sm" href="${a.dataUrl}" download="${escapeHtml(a.name)}">Scarica</a>
                </div>
              </div>`
             )
             .join("")}</div>`
        : ""
    }
  `;
  openModal({ title: "Dettagli visita", body });
}

function openForm(v = null) {
  const isEdit = !!v;
  const doctors = getState().doctors;
  const val = v || {
    date: today(),
    doctorId: "",
    doctorName: "",
    specialty: "",
    reason: "",
    diagnosis: "",
    prescriptions: "",
    notes: "",
    attachments: [],
  };
  let attachments = [...(val.attachments || [])];

  const body = document.createElement("form");
  body.id = "vForm";
  body.innerHTML = `
    <div class="grid-2">
      <div class="field">
        <label>Data</label>
        <input name="date" type="date" value="${escapeHtml(val.date)}" required />
      </div>
      <div class="field">
        <label>Medico</label>
        <select name="doctorId">
          <option value="">— Seleziona / manuale —</option>
          ${doctors
            .map(
              (d) =>
                `<option value="${d.id}" ${val.doctorId === d.id ? "selected" : ""}>${escapeHtml(d.name)}${d.specialty ? " · " + escapeHtml(d.specialty) : ""}</option>`
            )
            .join("")}
        </select>
      </div>
    </div>
    <div class="grid-2">
      <div class="field">
        <label>Nome medico (se non in rubrica)</label>
        <input name="doctorName" value="${escapeHtml(val.doctorName)}" />
      </div>
      <div class="field">
        <label>Specialità</label>
        <input name="specialty" value="${escapeHtml(val.specialty)}" />
      </div>
    </div>
    <div class="field">
      <label>Motivo della visita</label>
      <input name="reason" placeholder="Es. controllo annuale" value="${escapeHtml(val.reason)}" />
    </div>
    <div class="field">
      <label>Diagnosi</label>
      <textarea name="diagnosis">${escapeHtml(val.diagnosis)}</textarea>
    </div>
    <div class="field">
      <label>Prescrizioni</label>
      <textarea name="prescriptions" placeholder="Farmaci prescritti, dosaggi, durata…">${escapeHtml(val.prescriptions)}</textarea>
    </div>
    <div class="field">
      <label>Note</label>
      <textarea name="notes">${escapeHtml(val.notes)}</textarea>
    </div>
    <div class="field">
      <label>Allegati (referti, ricette)</label>
      <input type="file" id="attFile" multiple accept="image/*,application/pdf" />
      <div class="chips" id="attList" style="margin-top:8px"></div>
    </div>
  `;

  const footer = document.createElement("div");
  footer.innerHTML = `
    <button class="btn ghost" type="button" data-cancel>Annulla</button>
    <button class="btn" type="button" data-save>${isEdit ? "Salva" : "Aggiungi"}</button>
  `;

  openModal({ title: isEdit ? "Modifica visita" : "Nuova visita", body, footer });

  const drawAttachments = () => {
    const list = body.querySelector("#attList");
    list.innerHTML = attachments.length
      ? attachments
          .map(
            (a, i) =>
              `<span class="chip">${escapeHtml(a.name)}<button type="button" data-rma="${i}">×</button></span>`
          )
          .join("")
      : `<span class="muted">Nessun allegato</span>`;
    list.querySelectorAll("[data-rma]").forEach((b) =>
      b.addEventListener("click", () => {
        attachments.splice(Number(b.dataset.rma), 1);
        drawAttachments();
      })
    );
  };
  drawAttachments();

  body.querySelector("#attFile").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      if (f.size > 5 * 1024 * 1024) {
        toast(`"${f.name}" supera 5 MB, escluso`, "danger");
        continue;
      }
      const dataUrl = await readFileAsDataURL(f);
      attachments.push({ name: f.name, size: f.size, type: f.type, dataUrl });
    }
    e.target.value = "";
    drawAttachments();
  });

  // Auto-fill doctor name/specialty from picker
  body.querySelector('[name="doctorId"]').addEventListener("change", (e) => {
    const d = doctors.find((x) => x.id === e.target.value);
    if (d) {
      body.querySelector('[name="doctorName"]').value = d.name || "";
      body.querySelector('[name="specialty"]').value = d.specialty || "";
    }
  });

  footer.querySelector("[data-cancel]").addEventListener("click", closeModal);
  footer.querySelector("[data-save]").addEventListener("click", () => {
    const f = new FormData(body);
    if (!f.get("date")) return toast("La data è obbligatoria", "danger");
    upsertVisit({
      id: v?.id,
      date: f.get("date"),
      doctorId: f.get("doctorId"),
      doctorName: f.get("doctorName").trim(),
      specialty: f.get("specialty").trim(),
      reason: f.get("reason").trim(),
      diagnosis: f.get("diagnosis"),
      prescriptions: f.get("prescriptions"),
      notes: f.get("notes"),
      attachments,
    });
    closeModal();
    toast(isEdit ? "Visita aggiornata" : "Visita aggiunta", "ok");
  });
}
