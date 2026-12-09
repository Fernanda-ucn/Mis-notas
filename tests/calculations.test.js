import {
  calculateAcademicResult,
  calculateSimulation,
  getCourseOverview,
  nuevo
} from "../js/services/calculations.js";

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const closeTo = (actual, expected, epsilon = 0.001) =>
  Math.abs(actual - expected) <= epsilon;

function baseRamo(overrides = {}) {
  return {
    n: "Ramo",
    ex: 30,
    nex: "",
    minApproval: 3.95,
    minGrade: 1,
    maxGrade: 7,
    targetGrade: 4.5,
    examRule: "weighted",
    closed: false,
    ev: [
      { n: "Prueba 1", p: 50, v: "5,0" },
      { n: "Prueba 2", p: 50, v: "" }
    ],
    ...overrides
  };
}

export function runCalculationTests() {
  const tests = [];

  tests.push(["Evaluaciones parciales: aprobación y objetivo", () => {
    const result = calculateAcademicResult(baseRamo());
    assert(closeTo(result.accumulatedGrade, 2.5), "La nota acumulada ponderada debe ser 2,5");
    assert(closeTo(result.prom, 5), "El promedio de las evaluaciones rendidas debe ser 5,0");
    assert(closeTo(result.neededForApproval, 2.9), "La nota necesaria para aprobar debe ser 2,90");
    assert(closeTo(result.neededForTarget, 4), "La nota necesaria para el objetivo debe ser 4,0");
    assert(result.reachableApproval, "La aprobación debe ser alcanzable");
  }]);

  tests.push(["Ponderaciones incompletas", () => {
    const result = calculateAcademicResult(baseRamo({
      ev: [
        { n: "Prueba", p: 40, v: "5" },
        { n: "Pendiente", p: 40, v: "" }
      ]
    }));
    assert(/suman 80/.test(result.msg), "Debe informar que las ponderaciones no suman 100");
  }]);

  tests.push(["Nota simulada no altera datos oficiales", () => {
    const ramo = baseRamo({ nex: "" });
    const before = JSON.stringify(ramo);
    const result = calculateSimulation(ramo, { exam: 6 });
    assert(result.simulation, "Debe marcarse como simulación");
    assert(JSON.stringify(ramo) === before, "La simulación no debe mutar el ramo");
    assert(ramo.nex === "", "La nota oficial debe permanecer vacía");
  }]);

  tests.push(["Ramo cerrado", () => {
    const ramo = baseRamo({
      closed: true,
      nex: "7",
      ev: [
        { n: "Prueba 1", p: 50, v: "6" },
        { n: "Prueba 2", p: 50, v: "4" }
      ]
    });
    const result = calculateAcademicResult(ramo);
    assert(closeTo(result.officialFinal, 5.6), "La nota oficial ponderada debe ser 5,6");
    assert(result.neededForApproval === null, "Un ramo cerrado no necesita nota pendiente");
  }]);

  tests.push(["Objetivo inalcanzable", () => {
    const result = calculateAcademicResult(baseRamo({
      maxGrade: 7,
      targetGrade: 7.5,
      ev: [
        { n: "Prueba", p: 100, v: "2" }
      ]
    }));
    assert(!result.reachableTarget, "El objetivo superior al máximo debe ser inalcanzable");
  }]);

  tests.push(["Sin evaluaciones pendientes", () => {
    const result = calculateAcademicResult(baseRamo({
      nex: "5",
      ev: [
        { n: "Prueba 1", p: 50, v: "5" },
        { n: "Prueba 2", p: 50, v: "5" }
      ]
    }));
    assert(result.neededForApproval === null, "No debe calcular nota pendiente");
    assert(result.projectedFinal !== null, "Debe mostrar resultado final proyectado");
  }]);

  tests.push(["Configuración compatible con ramos antiguos", () => {
    const old = nuevo("Ramo antiguo");
    delete old.minApproval;
    delete old.minGrade;
    delete old.maxGrade;
    delete old.targetGrade;
    delete old.examRule;
    const result = calculateAcademicResult(old);
    assert(result.config.minApproval === 3.95, "Debe conservar 3,95 como aprobación inicial");
    assert(result.config.minGrade === 1, "Debe conservar 1 como mínimo");
    assert(result.config.maxGrade === 7, "Debe conservar 7 como máximo");
  }]);

  tests.push(["Resumen de ramo en curso reutiliza cálculos académicos", () => {
    const overview = getCourseOverview(baseRamo());
    assert(overview.status === "in-progress", "Debe marcarlo en curso");
    assert(closeTo(overview.accumulatedGrade, 2.5), "Debe mostrar la nota ponderada acumulada");
    assert(closeTo(overview.result.prom, 5), "Debe conservar el promedio de evaluaciones rendidas");
    assert(closeTo(overview.completionPercent, 50), "Debe mostrar el porcentaje completado");
    assert(closeTo(overview.neededForApproval, 2.9), "Debe reutilizar la nota necesaria calculada");
  }]);

  tests.push(["Estado aprobado usa nota final y umbral del ramo", () => {
    const overview = getCourseOverview(baseRamo({
      minApproval: 3.95,
      ex: 0,
      ev: [
        { n: "Prueba 1", p: 50, v: "5" },
        { n: "Prueba 2", p: 50, v: "4" }
      ]
    }));
    assert(overview.status === "approved", "La nota final sobre el umbral debe aprobar");
    assert(closeTo(overview.finalGrade, 4.5), "Debe mostrar la nota final calculada");
  }]);

  tests.push(["Ramo sin notas queda pendiente", () => {
    const overview = getCourseOverview(baseRamo({
      ev: [
        { n: "Prueba 1", p: 50, v: "" },
        { n: "Prueba 2", p: 50, v: "" }
      ]
    }));
    assert(overview.status === "pending", "Sin notas debe quedar pendiente");
    assert(!overview.hasGrades, "No debe contarse para el promedio general");
  }]);

  tests.push(["Semestre cerrado sin nota final no inventa calificación", () => {
    const overview = getCourseOverview(baseRamo({
      ev: [
        { n: "Prueba 1", p: 50, v: "5" },
        { n: "Prueba 2", p: 50, v: "5" }
      ]
    }), true);
    assert(overview.status === "pending", "Debe quedar pendiente si falta la nota del examen");
    assert(overview.finalGrade === null, "No debe mostrar la presentación como nota final");
  }]);

  tests.push(["Simulación no cambia el promedio oficial del panel", () => {
    const ramo = baseRamo({ simExam: "7", nex: "" });
    const before = calculateAcademicResult(ramo);
    const overview = getCourseOverview(ramo);
    const after = calculateAcademicResult(ramo);
    assert(overview.simulation !== null, "Debe calcular la simulación separada");
    assert(overview.simulation.projectedFinal > before.accumulatedGrade, "La simulación debe tener un resultado proyectado");
    assert(after.accumulatedGrade === before.accumulatedGrade, "El acumulado oficial debe permanecer igual");
    assert(after.neededForApproval === before.neededForApproval, "La nota oficial necesaria no debe cambiar");
    assert(overview.status === "in-progress", "El estado oficial no debe depender de la simulación");
  }]);

  const failures = [];
  for (const [name, test] of tests) {
    try {
      test();
    } catch (error) {
      failures.push(`${name}: ${error.message}`);
    }
  }
  return { passed: tests.length - failures.length, failed: failures.length, failures };
}
