import { getState, subscribe } from "../store.js";
import { escapeHtml, formatDateIT, expiryStatus } from "../utils.js";
import { go } from "../router.js";

export function renderDashboard(root) {
  const draw = () => {
    const s = getState();
    const name =
      [s.profile.firstName, s.profile.lastName].filter(Boolean).join(" ") ||
      "Benvenuto";

    const upcomingVisits = [...s.visits]
      .filter((v) => v.date && new Date(v.date) >= startOfToday())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);

    const meds = s.medicines || [];
    const expiring = meds
      .map((m) => ({ m, st: expiryStatus(m.expiry, s.settings.warnDaysExpiry) }))
      .filter((x) => x.st.urgency >= 1)
      .sort((a, b) => (a.st.days ?? 0) - (b.st.days ?? 0));

    const lowStock = meds.filter(
      (m) =>
        m.reorderThreshold !== "" &&
        m.reorderThreshold != null &&
        Number(m.stock || 0) <= Number(m.reorderThreshold || 0)
    );

    const reminders = [...(s.reminders || [])]
      .filter((r) => r.when)
      .sort((a, b) => a.when.localeCompare(b.when))
      .slice(0, 5);

    root.innerHTML = `
      <section class="page-header">
        <div>
          <h1>Ciao, ${escapeHtml(name)}</h1>
          <p>Panoramica del tuo profilo sanitario, promemoria e scadenze.</p>
        </div>
        <div>
          <button class="btn" id="quickAddVisit">+ Nuova visita</button>
        </div>
      </section>

      <section class="stat-grid">
        <div class="stat accent">
          <div class="stat-label">Visite registrate</div>
          <div class="stat-value">${s.visits.length}</div>
          <div class="stat-hint">${
            upcomingVisits.length
              ? `${upcomingVisits.length} in programma`
              : "Nessuna prossima visita"
          }</div>
        </div>
        <div class="stat">
          <div class="stat-label">Medici salvati</div>
          <div class="stat-value">${s.doctors.length}</div>
          <div class="stat-hint">${
            s.doctors.filter((d) => d.kind === "medico-base").length
          } medico di base · ${
      s.doctors.filter((d) => d.kind === "specialista").length
    } specialisti</div>
        </div>
        <div class="stat">
          <div class="stat-label">Farmaci in armadietto</div>
          <div class="stat-value">${meds.length}</div>
          <div class="stat-hint">${lowStock.length} sotto soglia · ${
      expiring.length
    } in scadenza</div>
        </div>
        <div class="stat">
          <div class="stat-label">Promemoria attivi</div>
          <div class="stat-value">${(s.reminders || []).length}</div>
          <div class="stat-hint">${reminders.length ? "Prossimi in agenda" : "Nessuno impostato"}</div>
        </div>
      </section>

      <div class="grid-2">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Prossime visite</h2>
              <div class="card-sub">Visite mediche future</div>
            </div>
            <button class="btn ghost sm" data-go="visite">Vedi tutte</button>
          </div>
          ${
            upcomingVisits.length
              ? `<div class="row-list">
              ${upcomingVisits
                .map(
                  (v) => `
                <div class="row">
                  <div class="row-main">
                    <div class="row-title">${escapeHtml(
                      v.reason || v.specialty || "Visita"
                    )}</div>
                    <div class="row-sub">
                      <span>${formatDateIT(v.date)}</span>
                      ${
                        v.doctorName
                          ? `<span>·  ${escapeHtml(v.doctorName)}</span>`
                          : ""
                      }
                    </div>
                  </div>
                  <span class="badge accent">${escapeHtml(v.specialty || "")}</span>
                </div>
              `
                )
                .join("")}
            </div>`
              : `<div class="empty">
              <div class="empty-title">Nessuna visita in programma</div>
              <p>Aggiungi la tua prossima visita medica per tenerne traccia.</p>
              <button class="btn subtle" data-go="visite">Aggiungi visita</button>
            </div>`
          }
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Scadenze farmaci</h2>
              <div class="card-sub">Prossime scadenze e scorte basse</div>
            </div>
            <button class="btn ghost sm" data-go="armadietto">Armadietto</button>
          </div>
          ${
            expiring.length || lowStock.length
              ? `<div class="row-list">
              ${expiring
                .slice(0, 5)
                .map(
                  ({ m, st }) => `
                <div class="row">
                  <div class="row-main">
                    <div class="row-title">${escapeHtml(m.name)}</div>
                    <div class="row-sub">
                      <span>Scad. ${formatDateIT(m.expiry)}</span>
                      <span>·  Scorta: ${escapeHtml(String(m.stock ?? 0))} ${escapeHtml(m.unit || "")}</span>
                    </div>
                  </div>
                  <span class="badge ${st.cls}">${st.label}</span>
                </div>`
                )
                .join("")}
              ${lowStock
                .slice(0, 3)
                .map(
                  (m) => `
                <div class="row">
                  <div class="row-main">
                    <div class="row-title">${escapeHtml(m.name)}</div>
                    <div class="row-sub">
                      <span>Scorta bassa: ${escapeHtml(String(m.stock ?? 0))} ${escapeHtml(m.unit || "")}</span>
                    </div>
                  </div>
                  <span class="badge warn">Da riordinare</span>
                </div>`
                )
                .join("")}
            </div>`
              : `<div class="empty">
              <div class="empty-title">Tutto ok</div>
              <p>Nessun farmaco in scadenza o sotto soglia.</p>
              <button class="btn subtle" data-go="armadietto">Aggiungi farmaco</button>
            </div>`
          }
        </section>
      </div>

      <div class="grid-2" style="margin-top:16px">
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Promemoria</h2>
              <div class="card-sub">Prossimi impegni</div>
            </div>
            <button class="btn ghost sm" data-go="scadenze">Gestisci</button>
          </div>
          ${
            reminders.length
              ? `<div class="row-list">
              ${reminders
                .map(
                  (r) => `
                <div class="row">
                  <div class="row-main">
                    <div class="row-title">${escapeHtml(r.title)}</div>
                    <div class="row-sub">
                      <span>${formatDateIT(r.when)}</span>
                      ${r.notes ? `<span>·  ${escapeHtml(r.notes)}</span>` : ""}
                    </div>
                  </div>
                  <span class="badge info">${escapeHtml(r.kind || "promemoria")}</span>
                </div>`
                )
                .join("")}
            </div>`
              : `<div class="empty">
              <div class="empty-title">Nessun promemoria</div>
              <p>Imposta i tuoi controlli, richiami e ricette.</p>
              <button class="btn subtle" data-go="scadenze">Nuovo promemoria</button>
            </div>`
          }
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Il tuo profilo sanitario</h2>
              <div class="card-sub">Informazioni essenziali</div>
            </div>
            <button class="btn ghost sm" data-go="profilo">Modifica</button>
          </div>
          <dl class="kv">
            <dt>Gruppo sanguigno</dt>
            <dd>${escapeHtml(s.profile.bloodType || "—")}</dd>
            <dt>Data di nascita</dt>
            <dd>${s.profile.birthDate ? formatDateIT(s.profile.birthDate) : "—"}</dd>
            <dt>Altezza / Peso</dt>
            <dd>${s.profile.heightCm ? escapeHtml(s.profile.heightCm) + " cm" : "—"} · ${s.profile.weightKg ? escapeHtml(s.profile.weightKg) + " kg" : "—"}</dd>
            <dt>Allergie</dt>
            <dd>${
              s.profile.allergies.length
                ? s.profile.allergies
                    .map((a) => `<span class="chip danger">${escapeHtml(a)}</span>`)
                    .join(" ")
                : "—"
            }</dd>
            <dt>Patologie</dt>
            <dd>${
              s.profile.conditions.length
                ? s.profile.conditions
                    .map((a) => `<span class="chip warn">${escapeHtml(a)}</span>`)
                    .join(" ")
                : "—"
            }</dd>
            <dt>Contatto emergenza</dt>
            <dd>${
              s.profile.emergencyContact?.name
                ? escapeHtml(s.profile.emergencyContact.name) +
                  (s.profile.emergencyContact.phone
                    ? " · " + escapeHtml(s.profile.emergencyContact.phone)
                    : "")
                : "—"
            }</dd>
          </dl>
        </section>
      </div>
    `;

    root.querySelectorAll("[data-go]").forEach((btn) =>
      btn.addEventListener("click", () => go(btn.dataset.go))
    );
    root.querySelector("#quickAddVisit")?.addEventListener("click", () => {
      sessionStorage.setItem("salus.autoNewVisit", "1");
      go("visite");
    });
  };

  draw();
  return subscribe(draw);
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
