import { getState, subscribe } from "../store.js";
import { escapeHtml, expiryStatus } from "../utils.js";

const PHARMACIES = [
  {
    name: "Farmacia Loreto Gallo",
    desc: "Grande farmacia italiana online, spedizioni rapide.",
    url: (q) => `https://www.farmacialoretogallo.it/ricerca?controller=search&s=${encodeURIComponent(q)}`,
    home: "https://www.farmacialoretogallo.it",
  },
  {
    name: "Farmae",
    desc: "Farmacia online con ampio catalogo e sconti.",
    url: (q) => `https://www.farmae.it/catalogsearch/result/?q=${encodeURIComponent(q)}`,
    home: "https://www.farmae.it",
  },
  {
    name: "eFarma",
    desc: "Farmaci da banco, integratori, cosmetici.",
    url: (q) => `https://www.efarma.com/search?text=${encodeURIComponent(q)}`,
    home: "https://www.efarma.com",
  },
  {
    name: "TopFarmacia",
    desc: "Prezzi competitivi e brand storici.",
    url: (q) => `https://www.topfarmacia.it/it/ricerca?controller=search&s=${encodeURIComponent(q)}`,
    home: "https://www.topfarmacia.it",
  },
  {
    name: "Amica Farmacia",
    desc: "Farmacia e parafarmacia online.",
    url: (q) => `https://www.amicafarmacia.com/catalogsearch/result/?q=${encodeURIComponent(q)}`,
    home: "https://www.amicafarmacia.com",
  },
  {
    name: "DocPeter",
    desc: "Farmacia online tedesca con vendita in Italia.",
    url: (q) => `https://www.docpeter.com/it/search?sSearch=${encodeURIComponent(q)}`,
    home: "https://www.docpeter.com/it",
  },
  {
    name: "Redcare (ex Shop Apotheke)",
    desc: "Grande farmacia europea, catalogo esteso.",
    url: (q) => `https://www.redcare.it/search?query=${encodeURIComponent(q)}`,
    home: "https://www.redcare.it",
  },
];

export function renderPharmacy(root) {
  let query = sessionStorage.getItem("salus.pharmaQuery") || "";
  sessionStorage.removeItem("salus.pharmaQuery");

  const draw = () => {
    const s = getState();
    const meds = s.medicines || [];
    const warn = s.settings.warnDaysExpiry || 30;

    const needsRebuy = meds
      .map((m) => ({ m, st: expiryStatus(m.expiry, warn) }))
      .filter(({ m, st }) => {
        const low =
          m.reorderThreshold !== "" &&
          m.reorderThreshold != null &&
          Number(m.stock || 0) <= Number(m.reorderThreshold || 0);
        return low || (st.urgency ?? 0) >= 2;
      })
      .sort((a, b) => (a.st.days ?? 0) - (b.st.days ?? 0));

    root.innerHTML = `
      <section class="page-header">
        <div>
          <h1>Farmacia online</h1>
          <p>Cerca un farmaco nelle principali farmacie online italiane.</p>
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">Cerca un farmaco</h2>
        <div class="card-sub">Inserisci il nome commerciale o il principio attivo</div>
        <form id="pharmaForm" style="display:flex;gap:8px;flex-wrap:wrap">
          <input class="search" id="pharmaQuery" placeholder="Es. Tachipirina 500mg" value="${escapeHtml(query)}" list="med-suggest" style="flex:1;min-width:220px" />
          <datalist id="med-suggest">
            ${meds
              .map((m) => `<option value="${escapeHtml(m.name)}"></option>`)
              .join("")}
          </datalist>
          <button class="btn" type="submit">Cerca ovunque</button>
        </form>
        <p class="muted" style="margin-top:10px;font-size:13px">
          Le ricerche aprono le farmacie online in una nuova scheda. Verifica sempre prezzi, disponibilità e la necessità di ricetta medica.
        </p>
      </section>

      ${
        needsRebuy.length
          ? `<section class="card" style="margin-top:16px">
        <h2 class="card-title">Da riacquistare</h2>
        <div class="card-sub">Farmaci sotto soglia o in scadenza a breve</div>
        <div class="row-list">
          ${needsRebuy
            .map(
              ({ m, st }) => `
            <div class="row">
              <div class="row-main">
                <div class="row-title">${escapeHtml(m.name)} ${
                m.dosage ? `<span class="muted" style="font-weight:400">— ${escapeHtml(m.dosage)}</span>` : ""
              }</div>
                <div class="row-sub">
                  <span>Scorta: ${escapeHtml(String(m.stock ?? 0))} ${escapeHtml(m.unit || "")}</span>
                  ${m.expiry ? `<span class="badge ${st.cls}">${st.label}</span>` : ""}
                </div>
              </div>
              <div class="row-actions">
                <button class="btn subtle sm" data-fill="${escapeHtml(m.name)}">Cerca questo</button>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </section>`
          : ""
      }

      <h3 class="section-title">Farmacie online</h3>
      <div class="pharma-grid" id="pharmaGrid">
        ${PHARMACIES.map(
          (p, i) => `
          <div class="pharma-card">
            <div class="name">${escapeHtml(p.name)}</div>
            <div class="desc">${escapeHtml(p.desc)}</div>
            <div class="actions">
              <button class="btn subtle sm" data-search="${i}">Cerca qui</button>
              <a class="btn ghost sm" href="${p.home}" target="_blank" rel="noopener noreferrer">Apri sito</a>
            </div>
          </div>`
        ).join("")}
      </div>
    `;

    const input = root.querySelector("#pharmaQuery");
    root.querySelector("#pharmaForm").addEventListener("submit", (e) => {
      e.preventDefault();
      query = input.value.trim();
      if (!query) return;
      // Open the top 3 pharmacies with the query
      PHARMACIES.slice(0, 3).forEach((p) => {
        window.open(p.url(query), "_blank", "noopener");
      });
    });

    root.querySelectorAll("[data-search]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const p = PHARMACIES[Number(btn.dataset.search)];
        const q = input.value.trim();
        if (!q) {
          window.open(p.home, "_blank", "noopener");
          return;
        }
        window.open(p.url(q), "_blank", "noopener");
      })
    );
    root.querySelectorAll("[data-fill]").forEach((btn) =>
      btn.addEventListener("click", () => {
        input.value = btn.dataset.fill;
        query = btn.dataset.fill;
        input.focus();
      })
    );
  };

  draw();
  return subscribe(draw);
}
