export const LEGACY_STORAGE_KEY = "misnotas";
export const BACKUP_STORAGE_KEY = "misnotas.backup.v1";

function parseState(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.json === "string"
      ? JSON.parse(parsed.json)
      : parsed;
  } catch {
    return null;
  }
}

export function createLocalBackup() {
  try {
    const legacyValue = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyValue && !localStorage.getItem(BACKUP_STORAGE_KEY)) {
      localStorage.setItem(BACKUP_STORAGE_KEY, legacyValue);
    }
  } catch {
    // El almacenamiento puede estar bloqueado; la aplicación seguirá en modo local.
  }
}

export async function loadState(storageKey = LEGACY_STORAGE_KEY) {
  if (storageKey !== LEGACY_STORAGE_KEY) {
    try {
      const profileState = parseState(localStorage.getItem(storageKey));
      return profileState
        ? { state: profileState, source: "profile-local", ref: null }
        : { state: null, source: "none", ref: null };
    } catch {
      return { state: null, source: "none", ref: null };
    }
  }

  createLocalBackup();

  try {
    const localRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    const localState = parseState(localRaw);
    if (localState) {
      return { state: localState, source: "local", ref: null };
    }
  } catch {
    // Continúa con el respaldo o la compatibilidad anterior.
  }

  try {
    const backupRaw = localStorage.getItem(BACKUP_STORAGE_KEY);
    const backupState = parseState(backupRaw);
    if (backupState) {
      return { state: backupState, source: "backup", ref: null };
    }
  } catch {
    // Sin respaldo disponible.
  }

  if (window.claude) {
    try {
      const db = await window.claude.use("db");
      const user = await window.claude.use("user");
      const id = await user.id();
      if (!id) return { state: null, source: "none", ref: null };

      const ref = db.collection("data/users/" + id).doc("app");
      const snapshot = await ref.get();
      if (snapshot.exists) {
        const state = parseState(snapshot.data().json);
        if (state) {
          localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
          createLocalBackup();
          return { state, source: "legacy-api", ref };
        }
      }
      return { state: null, source: "none", ref };
    } catch {
      return { state: null, source: "none", ref: null };
    }
  }

  return { state: null, source: "none", ref: null };
}

let saveQueue = Promise.resolve();

export function saveState(state, ref, storageKey = LEGACY_STORAGE_KEY) {
  const serialized = JSON.stringify(state);
  saveQueue = saveQueue
    .then(async () => {
      localStorage.setItem(storageKey, serialized);
      if (ref) await ref.set({ json: serialized });
    })
    .catch(() => {
      throw new Error("No se pudo guardar el estado");
    });
  return saveQueue;
}
