import { uid } from "./utils.js";

const KEY = "salus.v1";
const SCHEMA_VERSION = 1;

const DEFAULT_STATE = {
  version: SCHEMA_VERSION,
  profile: {
    firstName: "",
    lastName: "",
    birthDate: "",
    gender: "",
    bloodType: "",
    heightCm: "",
    weightKg: "",
    fiscalCode: "",
    healthCard: "",
    emergencyContact: { name: "", phone: "", relation: "" },
    allergies: [],
    conditions: [],
    vaccinations: [],
    notes: "",
  },
  doctors: [
    // { id, kind: 'medico-base' | 'specialista', specialty, name, phone, email, address, notes }
  ],
  visits: [
    // { id, date, doctorId, doctorName, specialty, reason, diagnosis, prescriptions, notes, attachments: [{ name, dataUrl }] }
  ],
  medicines: [
    // { id, name, activeIngredient, form, dosage, stock, unit, expiry, notes, reorderThreshold, prescriptionId }
  ],
  reminders: [
    // { id, kind: 'visita' | 'farmaco' | 'controllo', title, when, notes, medicineId?, visitId? }
  ],
  settings: {
    warnDaysExpiry: 30,
    warnDaysLowStock: 3,
    createdAt: new Date().toISOString(),
  },
};

let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return migrate(parsed);
  } catch (e) {
    console.warn("Impossibile leggere lo stato, uso default:", e);
    return structuredClone(DEFAULT_STATE);
  }
}

function migrate(s) {
  const base = structuredClone(DEFAULT_STATE);
  return deepMerge(base, s);
}

function deepMerge(target, src) {
  if (Array.isArray(src)) return src.slice();
  if (src && typeof src === "object") {
    const out = { ...target };
    for (const k of Object.keys(src)) {
      out[k] = deepMerge(target?.[k] ?? (Array.isArray(src[k]) ? [] : {}), src[k]);
    }
    return out;
  }
  return src ?? target;
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Errore nel salvataggio:", e);
  }
  for (const fn of listeners) fn(state);
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function replaceState(next) {
  state = migrate(next);
  persist();
}

export function resetState() {
  state = structuredClone(DEFAULT_STATE);
  persist();
}

// ----- Profile -----
export function updateProfile(patch) {
  state.profile = { ...state.profile, ...patch };
  persist();
}

export function addAllergy(name) {
  const v = (name || "").trim();
  if (!v) return;
  if (!state.profile.allergies.includes(v)) {
    state.profile.allergies.push(v);
    persist();
  }
}
export function removeAllergy(name) {
  state.profile.allergies = state.profile.allergies.filter((a) => a !== name);
  persist();
}
export function addCondition(name) {
  const v = (name || "").trim();
  if (!v) return;
  if (!state.profile.conditions.includes(v)) {
    state.profile.conditions.push(v);
    persist();
  }
}
export function removeCondition(name) {
  state.profile.conditions = state.profile.conditions.filter((a) => a !== name);
  persist();
}
export function addVaccination(vac) {
  state.profile.vaccinations.push({ id: uid(), ...vac });
  persist();
}
export function removeVaccination(id) {
  state.profile.vaccinations = state.profile.vaccinations.filter(
    (v) => v.id !== id
  );
  persist();
}

// ----- Doctors -----
export function upsertDoctor(doc) {
  if (doc.id) {
    state.doctors = state.doctors.map((d) => (d.id === doc.id ? { ...d, ...doc } : d));
  } else {
    state.doctors.push({ id: uid(), ...doc });
  }
  persist();
}
export function deleteDoctor(id) {
  state.doctors = state.doctors.filter((d) => d.id !== id);
  persist();
}

// ----- Visits -----
export function upsertVisit(v) {
  if (v.id) {
    state.visits = state.visits.map((x) => (x.id === v.id ? { ...x, ...v } : x));
  } else {
    state.visits.push({ id: uid(), attachments: [], ...v });
  }
  persist();
}
export function deleteVisit(id) {
  state.visits = state.visits.filter((v) => v.id !== id);
  persist();
}

// ----- Medicines -----
export function upsertMedicine(m) {
  if (m.id) {
    state.medicines = state.medicines.map((x) =>
      x.id === m.id ? { ...x, ...m } : x
    );
  } else {
    state.medicines.push({ id: uid(), ...m });
  }
  persist();
}
export function deleteMedicine(id) {
  state.medicines = state.medicines.filter((m) => m.id !== id);
  persist();
}
export function adjustStock(id, delta) {
  state.medicines = state.medicines.map((m) => {
    if (m.id !== id) return m;
    const stock = Math.max(0, Number(m.stock || 0) + delta);
    return { ...m, stock };
  });
  persist();
}

// ----- Reminders -----
export function upsertReminder(r) {
  if (r.id) {
    state.reminders = state.reminders.map((x) =>
      x.id === r.id ? { ...x, ...r } : x
    );
  } else {
    state.reminders.push({ id: uid(), ...r });
  }
  persist();
}
export function deleteReminder(id) {
  state.reminders = state.reminders.filter((r) => r.id !== id);
  persist();
}

// ----- Settings -----
export function updateSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  persist();
}
