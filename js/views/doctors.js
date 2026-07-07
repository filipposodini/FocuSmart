import { getState, subscribe, upsertDoctor, deleteDoctor } from "../store.js";
import { escapeHtml } from "../utils.js";
import { openModal, closeModal, toast, confirmDialog } from "../ui.js";

const SPECIALTIES = [
  "Medicina generale",
  "Pediatria",
  "Cardiologia",
  "Dermatologia",
  "Ginecologia",
  "Oculistica",
  "Odontoiatria",
  "Ortopedia",
  "Otorinolaringoiatria",
  "Neurologia",
  "Psichiatria",
  "Psicologia",
  "Endocrinologia",
  "Gastroenterologia",
  "Pneumologia",
  "Urologia",
  "Reumatologia",
  "Fisioterapia",
  "Altro",
];

export function renderDoctors(root) {
  let filter = "tutti";
  let query = "";

  const draw = () => {
    const doctors = [...getState().doctors].sort((a, b) =>
      (a.name || "").localeCompare(b.name || "")
    );
    const filtered = doctors.filter((d) => {
      if (filter !== "tutti" && d.kind !== filter) return false;
      if (query) {
        const q = query.toLowerCase();
        return (
          (d.name || "").toLowerCase().includes(q) ||
          (d.specialty || "").toLowerCase().includes(q) ||
          (d.address || "").toLowerCase().includes(q)
        );
      }
      return true;
    });

    root.innerHTML = `
      <section class="page-header">
        <div>
          <h1>Medici & specialisti</h1>
          <p>Il tuo medico di base, gli specialisti e tutti i contatti importanti.</p>
        </div>
        <div>
          <button class="btn" id="addDoctor">+ Aggiungi medico</button>
        </div>
      </section>

      <div class="list-toolbar">
        <input class="search" placeholder="Cerca per nome, specialità, indirizzo…" value="${escapeHtml(query)}" id="searchDoc" />
        <select class="select-inline" id="filterKind">
          <option value="tutti" ${filter === "tutti" ? "selected" : ""}>Tutti</option>
          <option value="medico-base" ${filter === "medico-base" ? "selected" : ""}>Medico di base</option>
          <option value="specialista" ${filter === "specialista" ? "selected" : ""}>Specialisti</option>
        </select>
      </div>

      ${
        filtered.length
          ? `<div class="row-list">
              ${filtered
                .map(
                  (d) => `
                <div class="row">
                  <div class="row-main">
                    <div class="row-title">${escapeHtml(d.name || "—")}</div>
                    <div class="row-sub">
                      <span class="badge ${d.kind === "medico-base" ? "accent" : "info"}">${
                    d.kind === "medico-base" ? "Medico di base" : "Specialista"
                  }</span>
                      ${d.specialty ? `<span>${escapeHtml(d.specialty)}</span>` : ""}
                      ${d.phone ? `<span>·  ${escapeHtml(d.phone)}</span>` : ""}
                      ${d.address ? `<span>·  ${escapeHtml(d.address)}</span>` : ""}
                    </div>
                  </div>
                  <div class="row-actions">
                    ${d.phone ? `<a class="btn ghost sm" href="tel:${encodeURIComponent(d.phone)}">Chiama</a>` : ""}
                    ${d.email ? `<a class="btn ghost sm" href="mailto:${encodeURIComponent(d.email)}">Email</a>` : ""}
                    <button class="btn ghost sm" data-edit="${d.id}">Modifica</button>
                    <button class="btn ghost sm danger" data-del="${d.id}">Elimina</button>
                  </div>
                </div>`
                )
                .join("")}
            </div>`
          : `<div class="empty">
              <div class="empty-title">${
                doctors.length ? "Nessun risultato" : "Nessun medico in rubrica"
              }</div>
              <p>${
                doctors.length
                  ? "Modifica la ricerca o il filtro."
                  : "Aggiungi il tuo medico di base o uno specialista per iniziare."
              }</p>
              <button class="btn subtle" id="emptyAdd">+ Aggiungi medico</button>
            </div>`
      }
    `;

    root.querySelector("#searchDoc").addEventListener("input", (e) => {
      query = e.target.value;
      draw();
    });
    root.querySelector("#filterKind").addEventListener("change", (e) => {
      filter = e.target.value;
      draw();
    });
    root.querySelector("#addDoctor")?.addEventListener("click", () => openForm());
    root.querySelector("#emptyAdd")?.addEventListener("click", () => openForm());
    root.querySelectorAll("[data-edit]").forEach((b) =>
      b.addEventListener("click", () =>
        openForm(getState().doctors.find((x) => x.id === b.dataset.edit))
      )
    );
    root.querySelectorAll("[data-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (
          await confirmDialog("Rimuovere questo medico dalla rubrica?", {
            danger: true,
            confirmText: "Elimina",
          })
        ) {
          deleteDoctor(b.dataset.del);
          toast("Medico eliminato", "ok");
        }
      })
    );
  };

  draw();
  return subscribe(draw);
}

function openForm(doc = null) {
  const isEdit = !!doc;
  const d = doc || {
    kind: "medico-base",
    name: "",
    specialty: "",
    phone: "",
    email: "",
    address: "",
    notes: "",
  };

  const body = document.createElement("form");
  body.id = "doctorForm";
  body.innerHTML = `
    <div class="field">
      <label>Tipologia</label>
      <select name="kind">
        <option value="medico-base" ${d.kind === "medico-base" ? "selected" : ""}>Medico di base</option>
        <option value="specialista" ${d.kind === "specialista" ? "selected" : ""}>Specialista</option>
      </select>
    </div>
    <div class="field">
      <label>Nome del medico</label>
      <input name="name" required value="${escapeHtml(d.name)}" placeholder="Dr. Mario Rossi" />
    </div>
    <div class="field">
      <label>Specialità</label>
      <input name="specialty" list="specialty-list" value="${escapeHtml(d.specialty)}" />
      <datalist id="specialty-list">
        ${SPECIALTIES.map((s) => `<option value="${escapeHtml(s)}"></option>`).join("")}
      </datalist>
    </div>
    <div class="grid-2">
      <div class="field">
        <label>Telefono</label>
        <input name="phone" type="tel" value="${escapeHtml(d.phone)}" />
      </div>
      <div class="field">
        <label>Email</label>
        <input name="email" type="email" value="${escapeHtml(d.email)}" />
      </div>
    </div>
    <div class="field">
      <label>Indirizzo dello studio</label>
      <input name="address" value="${escapeHtml(d.address)}" />
    </div>
    <div class="field">
      <label>Note</label>
      <textarea name="notes" placeholder="Orari, matricola, note aggiuntive…">${escapeHtml(d.notes)}</textarea>
    </div>
  `;

  const footer = document.createElement("div");
  footer.innerHTML = `
    <button class="btn ghost" type="button" data-cancel>Annulla</button>
    <button class="btn" type="button" data-save>${isEdit ? "Salva" : "Aggiungi"}</button>
  `;

  const { close } = openModal({
    title: isEdit ? "Modifica medico" : "Nuovo medico",
    body,
    footer,
  });
  footer.querySelector("[data-cancel]").addEventListener("click", close);
  footer.querySelector("[data-save]").addEventListener("click", () => {
    const f = new FormData(body);
    const name = f.get("name").trim();
    if (!name) return toast("Il nome è obbligatorio", "danger");
    upsertDoctor({
      id: doc?.id,
      kind: f.get("kind"),
      name,
      specialty: f.get("specialty").trim(),
      phone: f.get("phone").trim(),
      email: f.get("email").trim(),
      address: f.get("address").trim(),
      notes: f.get("notes"),
    });
    closeModal();
    toast(isEdit ? "Medico aggiornato" : "Medico aggiunto", "ok");
  });
}
