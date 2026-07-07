import {
  getState,
  subscribe,
  upsertMedicine,
  deleteMedicine,
  adjustStock,
} from "../store.js";
import { escapeHtml, formatDateIT, expiryStatus } from "../utils.js";
import { openModal, closeModal, toast, confirmDialog } from "../ui.js";
import { go } from "../router.js";

const FORMS = [
  "Compresse",
  "Capsule",
  "Sciroppo",
  "Gocce",
  "Bustine",
  "Iniezione",
  "Crema",
  "Spray",
  "Collirio",
  "Cerotti",
  "Supposte",
  "Altro",
];

export function renderCabinet(root) {
  let query = "";
  let sort = "name";

  const draw = () => {
    const s = getState();
    let meds = [...s.medicines];
    if (query) {
      const q = query.toLowerCase();
      meds = meds.filter((m) =>
        [m.name, m.activeIngredient, m.notes, m.form]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    const warnDays = s.settings.warnDaysExpiry || 30;
    meds.forEach((m) => (m._st = expiryStatus(m.expiry, warnDays)));
    if (sort === "name")
      meds.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    if (sort === "expiry")
      meds.sort((a, b) => (a.expiry || "9999").localeCompare(b.expiry || "9999"));
    if (sort === "stock")
      meds.sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0));

    root.innerHTML = `
      <section class="page-header">
        <div>
          <h1>Armadietto medicinali</h1>
          <p>Scorte, dosaggi, scadenze e riordini rapidi.</p>
        </div>
        <div>
          <button class="btn" id="addMed">+ Aggiungi farmaco</button>
        </div>
      </section>

      <div class="list-toolbar">
        <input class="search" placeholder="Cerca farmaco, principio attivo…" value="${escapeHtml(query)}" id="searchM" />
        <select class="select-inline" id="sortM">
          <option value="name" ${sort === "name" ? "selected" : ""}>Ordina: nome</option>
          <option value="expiry" ${sort === "expiry" ? "selected" : ""}>Ordina: scadenza</option>
          <option value="stock" ${sort === "stock" ? "selected" : ""}>Ordina: scorta</option>
        </select>
      </div>

      ${
        meds.length
          ? `<div class="row-list">
              ${meds
                .map((m) => {
                  const lowStock =
                    m.reorderThreshold !== "" &&
                    m.reorderThreshold != null &&
                    Number(m.stock || 0) <= Number(m.reorderThreshold || 0);
                  return `
                <div class="row">
                  <div class="row-main">
                    <div class="row-title">${escapeHtml(m.name)} ${
                    m.dosage ? `<span class="muted" style="font-weight:400">— ${escapeHtml(m.dosage)}</span>` : ""
                  }</div>
                    <div class="row-sub">
                      ${m.activeIngredient ? `<span>${escapeHtml(m.activeIngredient)}</span>` : ""}
                      ${m.form ? `<span>·  ${escapeHtml(m.form)}</span>` : ""}
                      <span>·  Scorta:
                        <button class="link-btn" data-dec="${m.id}" title="-1">−</button>
                        <strong>${escapeHtml(String(m.stock ?? 0))}</strong> ${escapeHtml(m.unit || "")}
                        <button class="link-btn" data-inc="${m.id}" title="+1">+</button>
                      </span>
                      ${m.expiry ? `<span class="badge ${m._st.cls}">${m._st.label}</span>` : ""}
                      ${lowStock ? `<span class="badge warn">Scorta bassa</span>` : ""}
                    </div>
                  </div>
                  <div class="row-actions">
                    <button class="btn ghost sm" data-buy="${m.id}">Ricompra</button>
                    <button class="btn ghost sm" data-edit="${m.id}">Modifica</button>
                    <button class="btn ghost sm danger" data-del="${m.id}">Elimina</button>
                  </div>
                </div>`;
                })
                .join("")}
            </div>`
          : `<div class="empty">
              <div class="empty-title">Armadietto vuoto</div>
              <p>Aggiungi i farmaci che tieni in casa per gestire scadenze e scorte.</p>
              <button class="btn subtle" id="emptyAdd">+ Aggiungi farmaco</button>
            </div>`
      }
    `;

    root.querySelector("#searchM").addEventListener("input", (e) => {
      query = e.target.value;
      draw();
    });
    root.querySelector("#sortM").addEventListener("change", (e) => {
      sort = e.target.value;
      draw();
    });
    root.querySelector("#addMed")?.addEventListener("click", () => openForm());
    root.querySelector("#emptyAdd")?.addEventListener("click", () => openForm());

    root.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () =>
        openForm(getState().medicines.find((x) => x.id === b.dataset.edit))
      )
    );
    root.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (
          await confirmDialog("Eliminare questo farmaco dall'armadietto?", {
            danger: true,
            confirmText: "Elimina",
          })
        ) {
          deleteMedicine(b.dataset.del);
          toast("Farmaco eliminato", "ok");
        }
      })
    );
    root.querySelectorAll("[data-inc]").forEach((b) =>
      b.addEventListener("click", () => adjustStock(b.dataset.inc, +1))
    );
    root.querySelectorAll("[data-dec]").forEach((b) =>
      b.addEventListener("click", () => adjustStock(b.dataset.dec, -1))
    );
    root.querySelectorAll("[data-buy]").forEach((b) =>
      b.addEventListener("click", () => {
        const m = getState().medicines.find((x) => x.id === b.dataset.buy);
        if (m) sessionStorage.setItem("salus.pharmaQuery", m.name);
        go("farmacia");
      })
    );
  };

  draw();
  return subscribe(draw);
}

function openForm(m = null) {
  const isEdit = !!m;
  const val = m || {
    name: "",
    activeIngredient: "",
    form: "Compresse",
    dosage: "",
    stock: 1,
    unit: "cp",
    expiry: "",
    reorderThreshold: "",
    notes: "",
  };

  const body = document.createElement("form");
  body.innerHTML = `
    <div class="grid-2">
      <div class="field">
        <label>Nome commerciale</label>
        <input name="name" required value="${escapeHtml(val.name)}" placeholder="Es. Tachipirina" />
      </div>
      <div class="field">
        <label>Principio attivo</label>
        <input name="activeIngredient" value="${escapeHtml(val.activeIngredient)}" placeholder="Es. Paracetamolo" />
      </div>
    </div>
    <div class="grid-3">
      <div class="field">
        <label>Forma</label>
        <select name="form">
          ${FORMS.map(
            (f) => `<option ${f === val.form ? "selected" : ""}>${escapeHtml(f)}</option>`
          ).join("")}
        </select>
      </div>
      <div class="field">
        <label>Dosaggio</label>
        <input name="dosage" value="${escapeHtml(val.dosage)}" placeholder="Es. 500 mg" />
      </div>
      <div class="field">
        <label>Data di scadenza</label>
        <input name="expiry" type="date" value="${escapeHtml(val.expiry)}" />
      </div>
    </div>
    <div class="grid-3">
      <div class="field">
        <label>Scorta attuale</label>
        <input name="stock" type="number" min="0" step="1" value="${escapeHtml(String(val.stock ?? 0))}" />
      </div>
      <div class="field">
        <label>Unità</label>
        <input name="unit" value="${escapeHtml(val.unit)}" placeholder="cp / ml / bustine…" />
      </div>
      <div class="field">
        <label>Soglia riordino</label>
        <input name="reorderThreshold" type="number" min="0" step="1" value="${escapeHtml(String(val.reorderThreshold ?? ""))}" placeholder="Avvisa sotto questo valore" />
      </div>
    </div>
    <div class="field">
      <label>Note</label>
      <textarea name="notes" placeholder="Es. da assumere a stomaco pieno">${escapeHtml(val.notes)}</textarea>
    </div>
  `;
  const footer = document.createElement("div");
  footer.innerHTML = `
    <button class="btn ghost" type="button" data-cancel>Annulla</button>
    <button class="btn" type="button" data-save>${isEdit ? "Salva" : "Aggiungi"}</button>
  `;
  openModal({
    title: isEdit ? "Modifica farmaco" : "Nuovo farmaco",
    body,
    footer,
  });
  footer.querySelector("[data-cancel]").addEventListener("click", closeModal);
  footer.querySelector("[data-save]").addEventListener("click", () => {
    const f = new FormData(body);
    if (!f.get("name").trim()) return toast("Il nome è obbligatorio", "danger");
    upsertMedicine({
      id: m?.id,
      name: f.get("name").trim(),
      activeIngredient: f.get("activeIngredient").trim(),
      form: f.get("form"),
      dosage: f.get("dosage").trim(),
      stock: Number(f.get("stock") || 0),
      unit: f.get("unit").trim(),
      expiry: f.get("expiry"),
      reorderThreshold: f.get("reorderThreshold") === "" ? "" : Number(f.get("reorderThreshold")),
      notes: f.get("notes"),
    });
    closeModal();
    toast(isEdit ? "Farmaco aggiornato" : "Farmaco aggiunto", "ok");
  });
}
