import { getCourseOverview, f, num } from "./calculations.js?v=20261209-10";

export function getSemesterCourseOverview(course, semester) {
  const overview = getCourseOverview(course, semester.done);
  if (!semester.done) {
    return course.plannedFromCurriculum && !overview.hasGrades
      ? { ...overview, status: "in-progress", statusLabel: "En curso" }
      : overview;
  }

  const historicalGrade = num(course.historicalFinalGrade);
  if (historicalGrade === null || historicalGrade < 1 || historicalGrade > 7) return overview;

  const failed = historicalGrade < overview.result.config.minApproval - 1e-9;
  const recoveryGrade = num(course.recoveryGrade);
  const recoveryEligible = failed && historicalGrade >= 3.45 && historicalGrade <= 3.94;
  const recoveryPassed = recoveryEligible && recoveryGrade !== null && recoveryGrade >= 4;
  const status = !failed || recoveryPassed ? "approved" : "failed";
  const finalGrade = recoveryPassed ? 4 : historicalGrade;
  return {
    ...overview,
    status,
    statusLabel: status === "approved" ? "Aprobado" : "Reprobado",
    finalGrade,
    finalGradeIsClosed: true,
    recoveryEligible,
    recoveryGrade,
    recoveryPassed,
    hasGrades: true,
    result: {
      ...overview.result,
      prom: finalGrade,
      num: f(finalGrade),
      projectedFinal: finalGrade,
      officialFinal: finalGrade,
      msg: recoveryPassed
        ? `Examen recuperativo ${f(recoveryGrade)}: ramo aprobado con nota final 4,0.`
        : recoveryEligible && recoveryGrade !== null
          ? `Examen recuperativo ${f(recoveryGrade)}: se mantiene la nota final ${f(historicalGrade)}; ramo reprobado.`
          : `Nota final ingresada ${f(historicalGrade)}: ${status === "approved" ? "aprobado" : "reprobado"}.`
    }
  };
}
