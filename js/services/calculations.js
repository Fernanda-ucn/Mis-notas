export const num = value => {
  const n = parseFloat(String(value).replace(",", "."));
  return isNaN(n) ? null : n;
};

export const f = n => (Math.round((n + Number.EPSILON) * 10) / 10).toFixed(1).replace(".", ",");
export const arriba = n => Math.ceil(n * 10 - 1e-6) / 10;
export const nuevo = n => ({
  n,
  ex: 0,
  examName: "Prueba 3",
  nex: "",
  minApproval: 3.95,
  minGrade: 1,
  maxGrade: 7,
  targetGrade: 4.5,
  examRule: "weighted",
  closed: false,
  simulation: null,
  ev: [
    { n: "Prueba 1", p: 0, v: "" },
    { n: "Prueba 2", p: 0, v: "" },
    { n: "Trabajos", p: 0, v: "" }
  ]
});

export function normalizeAcademicConfig(r) {
  const minApproval = num(r.minApproval);
  const minGrade = num(r.minGrade);
  const maxGrade = num(r.maxGrade);
  const targetGrade = num(r.targetGrade);
  const examWeight = num(r.ex);

  return {
    minApproval: minApproval ?? 3.95,
    minGrade: minGrade ?? 1,
    maxGrade: maxGrade ?? 7,
    targetGrade: targetGrade ?? 4.5,
    examWeight: examWeight ?? 30,
    examRule: r.examRule || "weighted",
    closed: r.closed === true
  };
}

export function calculateAcademicResult(r) {
  const config = normalizeAcademicConfig(r);
  let total = 0, hecho = 0, suma = 0;
  (r.ev || []).forEach(e => {
    const p = num(e.p) || 0, v = num(e.v);
    total += p;
    if (v !== null) {
      hecho += p;
      suma += v * p;
    }
  });

  const prom = hecho ? suma / hecho : null;
  const w = config.examWeight / 100;
  const pendingWeight = Math.max(0, total - hecho);
  const weightedExam = config.examRule === "weighted";
  const embeddedExam = (r.ev || []).find(evaluation => evaluation.exam === true);
  const embeddedExamGraded = embeddedExam && num(embeddedExam.v) !== null;
  const directWeighted = !embeddedExam && weightedExam && config.examWeight > 0 && Math.abs(total - (100 - config.examWeight)) <= .01;
  const legacyWeighted = !embeddedExam && weightedExam && Math.abs(total - 100) <= .01;
  const res = {
    prom,
    urg: 0,
    cls: "",
    num: prom === null ? "–" : f(prom),
    config,
    accumulatedGrade: suma / 100,
    completedWeight: hecho,
    totalWeight: total,
    completionPercent: total ? Math.min(100, hecho / total * 100) : 0,
    pendingWeight,
    projectedFinal: null,
    officialFinal: null,
    neededForApproval: null,
    neededForTarget: null,
    examNeededForApproval: null,
    examNeededForTarget: null,
    closed: config.closed,
    simulation: false,
    reachableApproval: null,
    reachableTarget: null
  };

  if (embeddedExam && Math.abs(total - 100) > .01) {
    res.msg = `Las evaluaciones suman ${f(total)}%. Deben sumar 100%, incluyendo el examen marcado.`;
    return res;
  }
  if (!embeddedExam && !(directWeighted || legacyWeighted) && Math.abs(total - 100) > .01) {
    const expected = weightedExam ? 100 - config.examWeight : 100;
    res.msg = `Las ponderaciones de evaluaciones suman ${f(total)}%. Deben sumar ${f(expected)}%${weightedExam ? ` para combinarse con el examen (${f(config.examWeight)}%)` : ""}.`;
    return res;
  }
  if (!embeddedExam && !weightedExam && Math.abs(total - 100) > .01) {
    res.msg = `Las ponderaciones suman ${f(total)}%. Deben sumar 100%.`;
    return res;
  }

  // Cada evaluación aporta únicamente su porcentaje registrado. Las notas
  // vacías no se redistribuyen entre las demás evaluaciones.
  const pres = legacyWeighted ? (suma / 100) * (1 - w) : suma / 100;
  const nex = num(r.nex);
  const officialClosed = config.closed || (!embeddedExam && nex !== null) || !!embeddedExamGraded;

  if (pendingWeight > .01 && !officialClosed) {
    const remainingWeight = pendingWeight + (directWeighted ? config.examWeight : 0);
    const necApproval = (config.minApproval * 100 - suma) / remainingWeight;
    const necTarget = (config.targetGrade * 100 - suma) / remainingWeight;

    res.neededForApproval = necApproval;
    res.neededForTarget = necTarget;
    res.reachableApproval = necApproval >= config.minGrade && necApproval <= config.maxGrade;
    res.reachableTarget = necTarget >= config.minGrade && necTarget <= config.maxGrade;
    res.urg = necTarget > config.maxGrade ? necTarget : 0;
    res.cls = res.reachableTarget ? "ok" : "mal";

    const pendingDescription = embeddedExam
      ? `el ${f(pendingWeight)}% pendiente, incluido el examen`
      : directWeighted
      ? `el ${f(pendingWeight)}% de evaluaciones pendientes y el ${f(config.examWeight)}% del examen`
      : `el ${f(pendingWeight)}% pendiente`;
    const approvalText = !res.reachableApproval
      ? `Meta de aprobación (${f(config.minApproval)}): no alcanzable; necesitas ${f(arriba(necApproval))}.`
      : `Necesitas promedio ${f(arriba(necApproval))} entre ${pendingDescription} para aprobar con ${f(config.minApproval)}.`;
    const targetText = !res.reachableTarget
      ? `Nota objetivo (${f(config.targetGrade)}): no alcanzable; necesitas ${f(arriba(necTarget))}.`
      : `Nota objetivo (${f(config.targetGrade)}): necesitas promedio ${f(arriba(necTarget))} en ${pendingDescription}.`;
    res.msg = `${approvalText} ${targetText}`;
  }

  if (embeddedExam) {
    if (embeddedExamGraded || pendingWeight <= .01) {
      const fin = suma / 100;
      res.projectedFinal = fin;
      res.officialFinal = embeddedExamGraded || config.closed ? fin : null;
      res.num = f(fin);
      res.cls = fin >= config.minApproval - 1e-9 ? "ok" : "mal";
      const partialGradesNote = pendingWeight > .01 ? " (calculada con las notas ingresadas y sus ponderaciones)" : "";
      res.msg = `Nota final ${embeddedExamGraded || config.closed ? "oficial" : "proyectada"} ${f(fin)}${partialGradesNote}: ${fin >= config.minApproval - 1e-9 ? "aprobado" : "reprobado"}.`;
    }
  } else if (nex !== null) {
    let fin;
    if (config.examRule === "replace") fin = nex;
    else if (config.examRule === "presentationOnly") fin = suma / 100;
    else fin = directWeighted ? pres + nex * w : w ? pres + nex * w : suma / 100;

    res.projectedFinal = fin;
    res.officialFinal = config.closed ? fin : null;
    res.num = f(fin);
    res.cls = fin >= config.minApproval - 1e-9 ? "ok" : "mal";
    const partialGradesNote = pendingWeight > .01 ? " (calculada con las notas ingresadas y sus ponderaciones)" : "";
    res.msg = `Nota final ${config.closed ? "oficial" : "proyectada"} ${f(fin)}${partialGradesNote}: ${fin >= config.minApproval - 1e-9 ? "aprobado" : "reprobado"}.`;
  } else if (!w || config.examRule === "presentationOnly") {
    res.projectedFinal = config.examRule === "presentationOnly" ? suma / 100 : pres;
  } else if (pendingWeight <= .01) {
    const necApproval = (config.minApproval - pres) / w;
    const necTarget = (config.targetGrade - pres) / w;
    res.examNeededForApproval = necApproval;
    res.examNeededForTarget = necTarget;
    res.reachableApproval = necApproval >= config.minGrade && necApproval <= config.maxGrade;
    res.reachableTarget = necTarget >= config.minGrade && necTarget <= config.maxGrade;
    res.urg = necTarget;
    res.cls = res.reachableTarget ? "ok" : "mal";
    res.projectedFinal = pres;

    res.msg = !res.reachableApproval
      ? `Meta no alcanzable: necesitas ${f(arriba(necApproval))} en el examen para aprobar con ${f(config.minApproval)}.`
      : `Necesitas un ${f(arriba(Math.max(config.minGrade, necApproval)))} en el examen para aprobar con ${f(config.minApproval)}.`;
  }

  if (config.closed) res.officialFinal = res.projectedFinal;
  return res;
}

export function calculateSimulation(r, simulation = {}) {
  const simulated = JSON.parse(JSON.stringify(r));
  simulated.closed = false;

  if (Object.prototype.hasOwnProperty.call(simulation, "evaluations")) {
    simulated.ev = (r.ev || []).map((evaluation, index) => {
      const value = simulation.evaluations[index];
      return value === undefined ? { ...evaluation } : { ...evaluation, v: value };
    });
  }
  if (Object.prototype.hasOwnProperty.call(simulation, "exam")) {
    const embeddedExamIndex = (simulated.ev || []).findIndex(evaluation => evaluation.exam === true);
    if (embeddedExamIndex >= 0) simulated.ev[embeddedExamIndex].v = simulation.exam;
    else simulated.nex = simulation.exam;
  }

  const result = calculateAcademicResult(simulated);
  result.simulation = true;
  result.officialFinal = r.closed ? calculateAcademicResult(r).officialFinal : null;
  return result;
}

export function getCourseOverview(r, semesterClosed = false) {
  const result = calculateAcademicResult(r);
  const config = result.config;
  const hasExamWeight = config.examWeight > 0 && config.examRule === "weighted";
  const embeddedExam = (r.ev || []).find(evaluation => evaluation.exam === true);
  const embeddedExamGraded = embeddedExam && num(embeddedExam.v) !== null;
  const hasFinalGrade = result.projectedFinal !== null &&
    (embeddedExam
      ? result.pendingWeight <= .01 || !!embeddedExamGraded
      : (result.pendingWeight <= .01 || num(r.nex) !== null) && (!hasExamWeight || num(r.nex) !== null));
  const isClosed = config.closed || semesterClosed || (!embeddedExam && num(r.nex) !== null) || !!embeddedExamGraded;
  const baseFinalGrade = hasFinalGrade ? result.projectedFinal : null;
  const hasGrades = result.completedWeight > 0 || num(r.nex) !== null;
  let status = "in-progress";

  if (!hasGrades || (isClosed && !hasFinalGrade)) status = "pending";
  else if (baseFinalGrade !== null) {
    status = baseFinalGrade >= config.minApproval - 1e-9 ? "approved" : "failed";
  }

  const recoveryGrade = num(r.recoveryGrade);
  const recoveryEligible = !!(isClosed && status === "failed" && baseFinalGrade !== null && baseFinalGrade >= 3.45 && baseFinalGrade <= 3.94);
  const recoveryPassed = recoveryEligible && recoveryGrade !== null && recoveryGrade >= 4;
  const finalGrade = recoveryPassed ? 4 : baseFinalGrade;
  const finalResult = recoveryPassed
    ? { ...result, prom: 4, num: f(4), projectedFinal: 4, officialFinal: 4, cls: "ok", msg: `Examen recuperativo ${f(recoveryGrade)}: ramo aprobado con nota final 4,0.` }
    : result;
  if (recoveryEligible && recoveryGrade !== null && recoveryGrade < 4) {
    finalResult.msg = `Examen recuperativo ${f(recoveryGrade)}: se mantiene la nota final ${f(baseFinalGrade)}; ramo reprobado.`;
  }
  if (recoveryPassed) status = "approved";

  const simulation = r.simExam !== undefined && r.simExam !== ""
    ? calculateSimulation(r, { exam: r.simExam })
    : null;
  const neededForApproval = result.neededForApproval ?? result.examNeededForApproval;
  const neededForTarget = result.neededForTarget ?? result.examNeededForTarget;

  return {
    name: r.n,
    result: finalResult,
    simulation,
    status,
    statusLabel: {
      "in-progress": "En curso",
      approved: "Aprobado",
      failed: "Reprobado",
      pending: "Pendiente"
    }[status],
    finalGrade,
    finalGradeIsClosed: !!(finalGrade !== null && isClosed),
    recoveryEligible,
    recoveryGrade,
    recoveryPassed,
    accumulatedGrade: result.accumulatedGrade,
    completionPercent: result.completionPercent,
    neededForApproval,
    approvalReachable: neededForApproval === null
      ? null
      : neededForApproval >= config.minGrade && neededForApproval <= config.maxGrade,
    neededForTarget,
    targetReachable: neededForTarget === null
      ? null
      : neededForTarget >= config.minGrade && neededForTarget <= config.maxGrade,
    hasGrades
  };
}

export function calc(r) {
  return calculateAcademicResult(r);
}
