const ACCOUNTS_KEY = "arco.local.accounts.v1";
const SESSION_KEY = "arco.local.session.v1";
const LEGACY_DATA_KEY = "misnotas";
const PROFILE_DATA_PREFIX = "arco.local.data.v1.";
// This is a local demo credential check, not a production authentication system.
// Keep the derivation responsive in browser previews and low-power devices.
const ITERATIONS = 20000;

function readAccounts() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function publicProfile(account) {
  return {
    id: account.id,
    n: account.name,
    email: account.email,
    campus: account.campus,
    c: account.career
  };
}

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

async function derivePassword(password, salt, iterations = ITERATIONS) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("El navegador no permite el modo local aquí. Abre Arco en localhost o en GitHub Pages con HTTPS.");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256
  );
  return new Uint8Array(bits);
}

function sameBytes(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}

function parseLegacyState(raw) {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    return value && typeof value.json === "string" ? JSON.parse(value.json) : value;
  } catch {
    return null;
  }
}

function storeAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function profileDataKey(accountId) {
  return `${PROFILE_DATA_PREFIX}${encodeURIComponent(accountId)}`;
}

export function currentLocalProfile() {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const account = readAccounts().find(item => item.id === id);
  if (!account) {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
  return publicProfile(account);
}

export async function createLocalProfile({ name, email, password, campus = "", career = "" }) {
  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanName || !cleanEmail || !password) throw new Error("Completa nombre, correo y contraseña.");
  if (String(password).length < 8) throw new Error("La contraseña de prueba debe tener al menos 8 caracteres.");

  const accounts = readAccounts();
  if (accounts.some(item => item.email.toLowerCase() === cleanEmail)) {
    throw new Error("Ya existe un perfil de prueba con ese correo. Inicia sesión.");
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePassword(String(password), salt);
  const account = {
    id: crypto.randomUUID(),
    name: cleanName,
    email: cleanEmail,
    campus: String(campus || ""),
    career: String(career || ""),
    salt: toBase64(salt),
    hash: toBase64(hash),
    iterations: ITERATIONS
  };

  // Preserve the old shared data and migrate it only to the first test profile.
  // Later profiles always start with their own empty state.
  const hasMigrated = localStorage.getItem("arco.local.legacy-migrated.v1") === "yes";
  if (accounts.length === 0 && !hasMigrated) {
    const legacyRaw = localStorage.getItem(LEGACY_DATA_KEY);
    if (parseLegacyState(legacyRaw)) {
      localStorage.setItem(profileDataKey(account.id), legacyRaw);
      localStorage.setItem("arco.local.legacy-migrated.v1", "yes");
    }
  }

  accounts.push(account);
  storeAccounts(accounts);
  localStorage.setItem(SESSION_KEY, account.id);
  return publicProfile(account);
}

export async function signInLocalProfile(email, password) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const account = readAccounts().find(item => item.email.toLowerCase() === normalizedEmail);
  if (!account) throw new Error("Correo o contraseña incorrectos.");

  const candidate = await derivePassword(
    String(password || ""),
    fromBase64(account.salt),
    account.iterations || ITERATIONS
  );
  if (!sameBytes(candidate, fromBase64(account.hash))) {
    throw new Error("Correo o contraseña incorrectos.");
  }

  localStorage.setItem(SESSION_KEY, account.id);
  return publicProfile(account);
}

export function signOutLocalProfile() {
  localStorage.removeItem(SESSION_KEY);
}

export function deleteLocalProfile(accountId) {
  const accounts = readAccounts();
  const account = accounts.find(item => item.id === accountId);
  if (!account) return false;

  storeAccounts(accounts.filter(item => item.id !== accountId));
  localStorage.removeItem(profileDataKey(accountId));
  if (localStorage.getItem(SESSION_KEY) === accountId) {
    localStorage.removeItem(SESSION_KEY);
  }
  return true;
}
