export const num = value => {
  const n = parseFloat(String(value).replace(",", "."));
  return isNaN(n) ? null : n;
};

export const f = n => n.toFixed(1).replace(".", ",");
export const arriba = n => Math.ceil(n * 10 - 1e-6) / 10;
export const nuevo = n => ({
  n,
  ex: 30,
  nex: "",
  ev: [
    { n: "Prueba 1", p: 35, v: "" },
    { n: "Prueba 2", p: 35, v: "" },
    { n: "Trabajos", p: 30, v: "" }
  ]
});

export function calc(r) {
  let total = 0, hecho = 0, suma = 0;
  r.ev.forEach(e => {
    const p = num(e.p) || 0, v = num(e.v);
    total += p;
    if (v !== null) {
      hecho += p;
      suma += v * p;
    }
  });
  const prom = hecho ? suma / hecho : null;
  const w = (num(r.ex) || 0) / 100;
  const res = { prom, urg: 0, cls: "", num: prom === null ? "–" : f(prom) };

  if (Math.abs(total - 100) > .01) {
    res.msg = `Las ponderaciones suman ${total}%. Deben sumar 100%.`;
    return res;
  }

  if (hecho < 100 - .01) {
    const nec = (400 - suma) / (100 - hecho);
    res.urg = nec;
    res.cls = nec > 4 ? "mal" : "ok";
    res.msg = nec <= 1
      ? "Ya aseguraste presentación 4,0."
      : nec > 7
        ? "Ya no alcanzas presentación 4,0. Revisa las reglas de tu ramo."
        : `Necesitas promedio ${f(arriba(nec))} en el ${f(100 - hecho)}% que falta para llegar a 4,0.`;
    return res;
  }

  const pres = suma / 100, nex = num(r.nex);
  if (!w || nex !== null) {
    const fin = w ? pres * (1 - w) + nex * w : pres;
    const ap = fin >= 4 - 1e-9;
    return {
      ...res,
      num: f(fin),
      cls: ap ? "ok" : "mal",
      urg: ap ? 0 : 8,
      msg: `Nota final ${f(fin)}: ${ap ? "aprobado" : "reprobado"}.`
    };
  }

  const nec = (4 - pres * (1 - w)) / w;
  return {
    ...res,
    urg: nec,
    cls: nec > 4 ? "mal" : "ok",
    msg: nec > 7
      ? `Presentación ${f(pres)}: ni con un 7,0 en el examen llegas a 4,0.`
      : `Presentación ${f(pres)}. Necesitas un ${f(arriba(Math.max(1, nec)))} en el examen.`
  };
}
