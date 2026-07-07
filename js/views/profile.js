import {
  getState,
  subscribe,
  updateProfile,
  addAllergy,
  removeAllergy,
  addCondition,
  removeCondition,
  addVaccination,
  removeVaccination,
} from "../store.js";
import { escapeHtml, formatDateIT } from "../utils.js";
import { toast, confirmDialog } from "../ui.js";

export function renderProfile(root) {
  const draw = () => {
    const p = getState().profile;

    root.innerHTML = `
      <section class="page-header">
        <div>
          <h1>Profilo sanitario</h1>
          <p>Dati personali, misure, allergie, patologie e vaccinazioni.</p>
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">Anagrafica</h2>
        <div class="card-sub">Informazioni identificative</div>
        <form id="anagForm">
          <div class="grid-2">
            <div class="field">
              <label>Nome</label>
              <input name="firstName" type="text" value="${escapeHtml(p.firstName)}" />
            </div>
            <div class="field">
              <label>Cognome</label>
              <input name="lastName" type="text" value="${escapeHtml(p.lastName)}" />
            </div>
          </div>
          <div class="grid-3">
            <div class="field">
              <label>Data di nascita</label>
              <input name="birthDate" type="date" value="${escapeHtml(p.birthDate)}" />
            </div>
            <div class="field">
              <label>Genere</label>
              <select name="gender">
                ${["", "Femmina", "Maschio", "Altro"]
                  .map(
                    (g) =>
                      `<option ${g === p.gender ? "selected" : ""}>${escapeHtml(g)}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="field">
              <label>Gruppo sanguigno</label>
              <select name="bloodType">
                ${["", "0-", "0+", "A-", "A+", "B-", "B+", "AB-", "AB+"]
                  .map(
                    (g) =>
                      `<option ${g === p.bloodType ? "selected" : ""}>${escapeHtml(g)}</option>`
                  )
                  .join("")}
              </select>
            </div>
          </div>
          <div class="grid-3">
            <div class="field">
              <label>Altezza (cm)</label>
              <input name="heightCm" type="number" min="0" value="${escapeHtml(p.heightCm)}" />
            </div>
            <div class="field">
              <label>Peso (kg)</label>
              <input name="weightKg" type="number" min="0" step="0.1" value="${escapeHtml(p.weightKg)}" />
            </div>
            <div class="field">
              <label>Codice fiscale</label>
              <input name="fiscalCode" type="text" maxlength="16" style="text-transform:uppercase" value="${escapeHtml(p.fiscalCode)}" />
            </div>
          </div>
          <div class="field">
            <label>Numero tessera sanitaria</label>
            <input name="healthCard" type="text" value="${escapeHtml(p.healthCard)}" />
          </div>

          <h3 class="section-title" style="margin-top:0">Contatto di emergenza</h3>
          <div class="grid-3">
            <div class="field">
              <label>Nome</label>
              <input name="ec_name" type="text" value="${escapeHtml(p.emergencyContact?.name || "")}" />
            </div>
            <div class="field">
              <label>Telefono</label>
              <input name="ec_phone" type="tel" value="${escapeHtml(p.emergencyContact?.phone || "")}" />
            </div>
            <div class="field">
              <label>Relazione</label>
              <input name="ec_relation" type="text" value="${escapeHtml(p.emergencyContact?.relation || "")}" />
            </div>
          </div>

          <div class="field">
            <label>Note personali</label>
            <textarea name="notes" placeholder="Note aggiuntive sul profilo sanitario…">${escapeHtml(p.notes)}</textarea>
          </div>

          <div style="display:flex;justify-content:flex-end">
            <button class="btn" type="submit">Salva profilo</button>
          </div>
        </form>
      </section>

      <div class="grid-2" style="margin-top:16px">
        <section class="card">
          <h2 class="card-title">Allergie</h2>
          <div class="card-sub">Farmaci, alimenti, ambientali</div>
          <div class="chips" id="chipsAllergies">
            ${
              p.allergies.length
                ? p.allergies
                    .map(
                      (a) =>
                        `<span class="chip danger">${escapeHtml(a)}<button data-remove-allergy="${escapeHtml(a)}" aria-label="Rimuovi">×</button></span>`
                    )
                    .join("")
                : `<span class="muted">Nessuna allergia registrata.</span>`
            }
          </div>
          <form id="allergyForm" style="display:flex;gap:8px;margin-top:12px">
            <input name="allergy" placeholder="Es. Penicillina" />
            <button class="btn ghost" type="submit">Aggiungi</button>
          </form>
        </section>

        <section class="card">
          <h2 class="card-title">Patologie / Condizioni</h2>
          <div class="card-sub">Diagnosi croniche o rilevanti</div>
          <div class="chips">
            ${
              p.conditions.length
                ? p.conditions
                    .map(
                      (a) =>
                        `<span class="chip warn">${escapeHtml(a)}<button data-remove-condition="${escapeHtml(a)}" aria-label="Rimuovi">×</button></span>`
                    )
                    .join("")
                : `<span class="muted">Nessuna patologia registrata.</span>`
            }
          </div>
          <form id="conditionForm" style="display:flex;gap:8px;margin-top:12px">
            <input name="cond" placeholder="Es. Ipertensione" />
            <button class="btn ghost" type="submit">Aggiungi</button>
          </form>
        </section>
      </div>

      <section class="card" style="margin-top:16px">
        <div class="card-header">
          <div>
            <h2 class="card-title">Vaccinazioni</h2>
            <div class="card-sub">Storico e richiami</div>
          </div>
        </div>
        <form id="vaxForm" class="grid-3" style="align-items:flex-end">
          <div class="field" style="margin:0">
            <label>Vaccino</label>
            <input name="name" placeholder="Es. Antitetanica" required />
          </div>
          <div class="field" style="margin:0">
            <label>Data</label>
            <input name="date" type="date" required />
          </div>
          <div class="field" style="margin:0;display:flex;gap:8px">
            <input name="lot" placeholder="Lotto (opzionale)" />
            <button class="btn" type="submit">Aggiungi</button>
          </div>
        </form>
        <div class="divider"></div>
        ${
          p.vaccinations.length
            ? `<div class="row-list">${p.vaccinations
                .slice()
                .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                .map(
                  (v) => `
              <div class="row">
                <div class="row-main">
                  <div class="row-title">${escapeHtml(v.name)}</div>
                  <div class="row-sub">
                    <span>${formatDateIT(v.date)}</span>
                    ${v.lot ? `<span>·  Lotto: ${escapeHtml(v.lot)}</span>` : ""}
                  </div>
                </div>
                <div class="row-actions">
                  <button class="btn ghost sm danger" data-remove-vax="${v.id}">Rimuovi</button>
                </div>
              </div>`
                )
                .join("")}</div>`
            : `<div class="empty">Nessuna vaccinazione registrata.</div>`
        }
      </section>
    `;

    // Anagrafica submit
    root.querySelector("#anagForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      updateProfile({
        firstName: f.get("firstName").trim(),
        lastName: f.get("lastName").trim(),
        birthDate: f.get("birthDate"),
        gender: f.get("gender"),
        bloodType: f.get("bloodType"),
        heightCm: f.get("heightCm"),
        weightKg: f.get("weightKg"),
        fiscalCode: f.get("fiscalCode").toUpperCase(),
        healthCard: f.get("healthCard"),
        notes: f.get("notes"),
        emergencyContact: {
          name: f.get("ec_name"),
          phone: f.get("ec_phone"),
          relation: f.get("ec_relation"),
        },
      });
      toast("Profilo salvato", "ok");
    });

    // Allergies
    root.querySelector("#allergyForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = e.target.querySelector('[name="allergy"]');
      addAllergy(input.value);
      input.value = "";
    });
    root.querySelectorAll("[data-remove-allergy]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await confirmDialog(`Rimuovere l'allergia "${b.dataset.removeAllergy}"?`, { danger: true, confirmText: "Rimuovi" }))
          removeAllergy(b.dataset.removeAllergy);
      })
    );

    // Conditions
    root.querySelector("#conditionForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = e.target.querySelector('[name="cond"]');
      addCondition(input.value);
      input.value = "";
    });
    root.querySelectorAll("[data-remove-condition]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await confirmDialog(`Rimuovere la patologia "${b.dataset.removeCondition}"?`, { danger: true, confirmText: "Rimuovi" }))
          removeCondition(b.dataset.removeCondition);
      })
    );

    // Vaccinations
    root.querySelector("#vaxForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      addVaccination({
        name: f.get("name"),
        date: f.get("date"),
        lot: f.get("lot"),
      });
      e.target.reset();
      toast("Vaccinazione aggiunta", "ok");
    });
    root.querySelectorAll("[data-remove-vax]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (await confirmDialog("Rimuovere questa vaccinazione?", { danger: true, confirmText: "Rimuovi" }))
          removeVaccination(b.dataset.removeVax);
      })
    );
  };

  draw();
  return subscribe(draw);
}
