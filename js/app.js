import { MALLAS, state as S } from "./state.js";
import { calc, num, f, nuevo } from "./calculations.js";
import { loadState, saveState } from "./storage.js";

// Mantiene la compatibilidad de GitHub Pages y el formato anterior "misnotas".
if (!window.claude) {
  window.claude = {
    use: async name => ({
      db: {
        collection: () => ({
          doc: () => ({
            get: async () => {
              const v = localStorage.getItem("misnotas");
              return { exists: !!v, data: () => ({ json: v }) };
            },
            set: async data => localStorage.setItem("misnotas", data.json)
          })
        })
      },
      user: { id: async () => "local" },
      downloads: {
        save: async ({ filename, data }) => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([data]));
          a.download = filename;
          a.click();
          URL.revokeObjectURL(a.href);
        }
      }
    }[name])
  };
}

let ref = null, descargas = null;
let cola = Promise.resolve();
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

document.querySelector("#volver-arriba").addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function render() {
  const foco = document.activeElement && document.activeElement.id;
  const sem = S.sems[S.sem];
  const bloqueado = S.sem > 0 && !S.sems[S.sem - 1].done;
  const cs = sem.r.map(calc);
  const proms = cs.filter(c => c.prom !== null).map(c => c.prom);
  const foc = cs.map((c, i) => [c, sem.r[i]])
    .filter(x => x[0].urg > 4)
    .sort((a, b) => b[0].urg - a[0].urg);
  const inp = (id, val, label, extra = "") =>
    `<input id="${id}" value="${esc(val)}" aria-label="${label}" ${extra}>`;

  $("app").innerHTML =
    `<div class="fila"><select id="sem" aria-label="Semestre">${S.sems.map((s, i) =>
      `<option value="${i}" ${i == S.sem ? "selected" : ""} ${i > 0 && !S.sems[i - 1].done ? "disabled" : ""}>${esc(s.n)}${i > 0 && !S.sems[i - 1].done ? " - bloqueado" : ""}</option>`
    ).join("")}</select><button id="fin" data-a="fin">${sem.done ? "Semestre terminado ✓ (deshacer)" : "Marcar semestre como terminado"}</button></div>
    ${bloqueado ? `<p class="bloqueado"><b>Semestre bloqueado.</b> Primero debes marcar como terminado el semestre ${S.sem}.</p>` : ""}
    <p>${proms.length ? `Promedio actual del semestre: <b>${f(proms.reduce((a, b) => a + b) / proms.length)}</b><br>` : ""}${foc.length ? `<span class="mal">Enfócate en: ${foc.slice(0, 3).map(x => esc(x[1].n)).join(", ")}</span>` : proms.length ? "Ningún ramo en alerta por ahora." : "Agrega tus ramos y anota tus notas."}</p>
    <div class="fila"><select id="malla" aria-label="Malla">${Object.entries(MALLAS).map(([k, v]) =>
      v.map((_, i) => `<option value="${esc(k)}|${i}">${esc(k)}, semestre ${i + 1}</option>`).join("")
    ).join("")}</select><button id="cargar" data-a="malla">Cargar ramos</button></div>
    ${sem.r.map((r, i) => {
      const c = cs[i];
      return `<details data-i="${i}" ${i === S.abierto ? "open" : ""}>
        <summary><span><b>${esc(r.n)}</b><br><small>${c.msg}</small></span><span class="big ${c.prom === null ? "" : c.num.replace(",", ".") < 4 ? "mal" : "ok"}">${c.num}</span></summary>
        <div class="fila">${inp(`n-${i}`, r.n, "Nombre del ramo", 'data-k="n"')}</div>
        <div class="ev"><small>Evaluación</small><small>%</small><small>Nota</small></div>
        ${r.ev.map((e, j) => `<div class="ev">${inp(`en-${i}-${j}`, e.n, "Evaluación", `data-j="${j}" data-k="n"`)}${inp(`ep-${i}-${j}`, e.p, "Porcentaje", `data-j="${j}" data-k="p" inputmode="decimal"`)}${inp(`ev-${i}-${j}`, e.v, "Nota", `data-j="${j}" data-k="v" inputmode="decimal"`)}<button id="x-${i}-${j}" data-a="delEv" data-j="${j}" aria-label="Quitar evaluación">×</button></div>`).join("")}
        <button id="me-${i}" data-a="ev">Agregar evaluación</button>
        <div class="fila"><label>Examen vale % ${inp(`w-${i}`, r.ex, "Peso del examen", 'data-k="ex" size="4" inputmode="decimal"')}</label><label>Nota examen ${inp(`z-${i}`, r.nex, "Nota del examen", 'data-k="nex" size="4" inputmode="decimal"')}</label></div>
        <button id="d-${i}" data-a="del">${S.borrar === S.sem + "-" + i ? "Confirmar: quitar ramo" : "Quitar ramo"}</button>
      </details>`;
    }).join("")}
    <div class="fila"><input id="nuevo" placeholder="Nombre de otro ramo" aria-label="Nuevo ramo"><button id="add" data-a="add">Agregar ramo</button></div>`;

  if (foco && $(foco)) $(foco).focus();
  extras();
}

const dias = d => {
  const h = new Date();
  return Math.round((new Date(d + "T00:00") - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5);
};

function extras() {
  while (S.sems.length < 10) S.sems.push({ n: "Semestre " + (S.sems.length + 1), r: [] });
  S.cal = S.cal || [];
  const p = S.perfil;
  $("app").hidden = $("cal").hidden = !p;

  if (!p) {
    if (!$("pn")) $("top").innerHTML =
      `<h2>Crea tu perfil</h2><div class="fila"><input id="pn" placeholder="Tu nombre" aria-label="Tu nombre"><input id="pc" placeholder="Carrera" aria-label="Carrera"><input id="pm" placeholder="Nombre de tu mascota" aria-label="Nombre de tu mascota"><button data-a="perfil">Empezar</button></div>`;
    return;
  }

  const n = S.sems.filter(s => s.done).length;
  const pet = ["🥚", "🐣", "🐥", "🐤", "🐦", "🦉"][Math.floor(n / 2)];
  $("top").innerHTML =
    `<p>Hola, <b>${esc(p.n)}</b>. ${esc(p.c)}</p><div class="pet" aria-hidden="true">${pet}</div><b>${esc(p.m)}</b>: ${n} de 10 semestres<progress max="10" value="${n}"></progress>`;
  const ramos = [...new Set(S.sems[S.sem].r.map(r => r.n))];
  $("cal").innerHTML =
    `<h2>Calendario de pruebas</h2>${S.cal.map((e, i) => {
      const d = dias(e.f);
      return `<div class="fila"><span class="${d >= 0 && d <= 7 ? "mal" : ""}"><b>${esc(e.t)}</b> (${esc(e.r)}), ${esc(e.f.split("-").reverse().join("/"))}: ${d < 0 ? "ya pasó" : d === 0 ? "es hoy" : d === 1 ? "es mañana" : "faltan " + d + " días"}</span>${descargas ? `<button data-a="ics" data-i="${i}">Avisarme en mi calendario</button>` : ""}<button data-a="delCal" data-i="${i}" aria-label="Quitar fecha">×</button></div>`;
    }).join("") || "<small>Aún no hay fechas.</small>"}
    <div class="fila"><input id="ct" placeholder="Prueba 1" aria-label="Nombre de la prueba"><select id="cr" aria-label="Ramo">${ramos.map(r => `<option>${esc(r)}</option>`).join("") || "<option>General</option>"}</select><input id="cf" type="date" aria-label="Fecha"><button data-a="addCal">Agregar fecha</button></div>`;
}

function cambio() {
  cola = cola
    .then(() => saveState(S, ref))
    .then(() => $("estado").textContent = "Guardado en este navegador.")
    .catch(() => $("estado").textContent = "No se pudo guardar el último cambio.");
  setTimeout(render, 0);
}

document.querySelector("main").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const a = b.dataset.a, i = +b.dataset.i;

  if (a === "perfil") {
    const n = $("pn").value.trim();
    if (!n) return $("pn").focus();
    S.perfil = { n, c: $("pc").value.trim(), m: $("pm").value.trim() || "Tu mascota" };
  } else if (a === "addCal") {
    const t = $("ct").value.trim(), f = $("cf").value;
    if (!t || !f) return;
    S.cal.push({ t, f, r: $("cr").value });
    S.cal.sort((x, y) => x.f.localeCompare(y.f));
  } else if (a === "delCal") {
    S.cal.splice(i, 1);
  } else if (a === "ics") {
    const v = S.cal[i], d = v.f.replace(/-/g, "");
    const txt = (v.t + " - " + v.r).replace(/([\\;,])/g, "\\$1");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MisNotasU//ES",
      "BEGIN:VEVENT", "UID:" + d + "-" + Date.now() + "@misnotas",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""),
      "DTSTART;VALUE=DATE:" + d, "SUMMARY:" + txt, "BEGIN:VALARM",
      "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:" + txt,
      "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    descargas.save({ filename: "prueba.ics", data: ics }).catch(() => {});
    return;
  } else return;
  cambio();
});

$("app").addEventListener("change", e => {
  const t = e.target;
  if (t.id === "sem") {
    const nuevoSemestre = +t.value;
    if (nuevoSemestre > 0 && !S.sems[nuevoSemestre - 1].done) {
      t.value = S.sem;
      $("estado").textContent = `Debes terminar el semestre ${nuevoSemestre} antes de continuar.`;
      return;
    }
    S.sem = nuevoSemestre;
    S.abierto = -1;
    return cambio();
  }
  const d = t.closest("details");
  if (!d) return;
  const r = S.sems[S.sem].r[d.dataset.i], k = t.dataset.k;
  let v = t.value;
  if (k !== "n" && v !== "") {
    const n = num(v), nota = k === "v" || k === "nex";
    if (n === null || n < (nota ? 1 : 0) || n > (nota ? 7 : 100)) {
      t.value = "";
      t.placeholder = nota ? "1 a 7" : "0 a 100";
      v = "";
    }
  }
  (t.dataset.j !== undefined ? r.ev[t.dataset.j] : r)[k] = v;
  cambio();
});

$("app").addEventListener("click", e => {
  const s = e.target.closest("summary");
  if (s) {
    const d = s.parentNode;
    S.abierto = d.open ? -1 : +d.dataset.i;
    return;
  }
  const b = e.target.closest("button");
  if (!b) return;
  const a = b.dataset.a, rs = S.sems[S.sem].r, d = b.closest("details");
  const i = d ? +d.dataset.i : -1;

  if (a === "fin") {
    if (S.sem > 0 && !S.sems[S.sem - 1].done) {
      $("estado").textContent = `Primero marca como terminado el semestre ${S.sem}.`;
      return;
    }
    S.sems[S.sem].done = !S.sems[S.sem].done;
  }
  if (S.sem > 0 && !S.sems[S.sem - 1].done) {
    $("estado").textContent = `El semestre ${S.sem + 1} está bloqueado. Termina primero el semestre ${S.sem}.`;
    return;
  }
  if (a === "malla") {
    const [k, n] = $("malla").value.split("|");
    MALLAS[k][n].forEach(x => {
      if (!rs.some(r => r.n === x)) rs.push(nuevo(x));
    });
  }
  if (a === "add") {
    const n = $("nuevo").value.trim();
    if (!n) return;
    rs.push(nuevo(n));
    S.abierto = rs.length - 1;
  }
  if (a === "ev") rs[i].ev.push({ n: "Evaluación", p: 0, v: "" });
  if (a === "delEv") rs[i].ev.splice(+b.dataset.j, 1);
  if (a === "del") {
    const key = S.sem + "-" + i;
    if (S.borrar !== key) {
      S.borrar = key;
      return render();
    }
    rs.splice(i, 1);
    S.borrar = "";
    S.abierto = -1;
  }
  cambio();
});

async function initialize() {
  if (window.claude) {
    window.claude.use("downloads").then(d => {
      descargas = d;
      if (d && S.perfil) extras();
    }).catch(() => {});
  }

  const loaded = await loadState();
  if (loaded.state) Object.assign(S, loaded.state);
  ref = loaded.ref;

  while (S.sems.length < 10) S.sems.push({ n: "Semestre " + (S.sems.length + 1), r: [] });

  while (S.sem > 0 && !S.sems[S.sem - 1].done) S.sem--;

  $("estado").textContent = loaded.source === "none"
    ? "Los cambios se guardarán en este navegador."
    : "Tus notas son privadas y se guardan en este navegador.";
  render();
}

initialize();
