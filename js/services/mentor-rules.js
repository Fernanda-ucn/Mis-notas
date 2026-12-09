import { f } from "./calculations.js?v=20261209-10";
import { getSemesterCourseOverview } from "./semester-grades.js?v=20261209-10";
import { daysUntil, uniqueCourseNames } from "./academic-context.js?v=20261209-10";

const fold = value => String(value || "").toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const dateLabel = date => date?.split("-").reverse().join("/") || "sin fecha";

function latestCourseAttempts(state) {
  const semesterIndex = state.enrollmentSem ?? state.sem;
  const semester = state.sems?.[semesterIndex];
  const enrolled = new Set(uniqueCourseNames(state).map(fold));
  if (!semester || semester.done) return [];
  return (semester.r || [])
    .filter(course => enrolled.has(fold(course.n)))
    .map(course => ({ course, semester, semesterIndex }));
}

function chooseCourse(question, selectedName, state) {
  const attempts = latestCourseAttempts(state);
  const selected = fold(selectedName);
  if (selected) return attempts.find(item => fold(item.course.n) === selected) || null;
  const text = fold(question);
  return attempts.filter(item => text.includes(fold(item.course.n))).sort((a, b) => b.course.n.length - a.course.n.length)[0] || null;
}

function answerPriority(state) {
  const current = state.sems[state.enrollmentSem ?? state.sem];
  const activeNames = new Set(uniqueCourseNames(state).map(fold));
  if (!activeNames.size) return { answer: "No hay ramos activos sin aprobar en el semestre seleccionado. Elige el semestre que estás cursando en Notas y revisa sus ramos en Malla.", basedOn: ["Semestre activo seleccionado y ramos no aprobados"] };
  const ranked = (current?.done ? [] : (current?.r || [])).filter(course => activeNames.has(fold(course.n))).map(course => ({ course, overview: getSemesterCourseOverview(course, current) }))
    .filter(item => item.overview.hasGrades && item.overview.neededForApproval !== null)
    .sort((a, b) => (b.overview.neededForApproval ?? -Infinity) - (a.overview.neededForApproval ?? -Infinity));
  const task = (state.tasks || []).filter(item => item.status !== "completed" && activeNames.has(fold(item.course)))
    .sort((a, b) => (daysUntil(a.due) ?? Infinity) - (daysUntil(b.due) ?? Infinity))[0];
  const upcoming = (state.cal || []).filter(event => activeNames.has(fold(event.r)) && daysUntil(event.f) !== null && daysUntil(event.f) >= 0)
    .sort((a, b) => a.f.localeCompare(b.f))[0];

  if (ranked.length) {
    const { course, overview } = ranked[0];
    const reason = overview.approvalReachable
      ? `En ${course.n} necesitas promedio ${f(overview.neededForApproval)} en el porcentaje pendiente para llegar a ${f(overview.result.config.minApproval)}.`
      : `En ${course.n}, la aprobación no es alcanzable según las notas y ponderaciones ingresadas.`;
    const taskForCourse = task && task.course === course.n ? ` También tienes pendiente “${task.title}”, con fecha ${dateLabel(task.due)}.` : "";
    const eventForCourse = upcoming && upcoming.r === course.n ? ` La próxima evaluación registrada de ese ramo es “${upcoming.t}” el ${dateLabel(upcoming.f)}.` : "";
    return { answer: `Puedes priorizar ${course.n}. ${reason}${taskForCourse}${eventForCourse}`, basedOn: ["Notas y ponderaciones de tu semestre actual", ...(taskForCourse ? ["Tarea pendiente del ramo"] : []), ...(eventForCourse ? ["Calendario del ramo"] : [])] };
  }
  if (task) return { answer: `No hay un ramo con nota necesaria calculable en el semestre actual. Puedes empezar por “${task.title}” de ${task.course}, que vence el ${dateLabel(task.due)}.`, basedOn: ["Tarea pendiente y fecha límite"] };
  if (!current?.r?.length) return { answer: "Aún no puedo priorizar un ramo: agrega tus ramos y registra las evaluaciones que ya rendiste. Si tienes tareas o pruebas próximas, agrégalas al Planificador o al Calendario.", basedOn: ["Faltan ramos, notas o fechas"] };
  return { answer: "Con las notas actuales no hay una evaluación pendiente para calcular una prioridad por nota. Puedes registrar tus próximas evaluaciones o tareas para organizar el trabajo semanal.", basedOn: ["Notas del semestre actual", "No se detecta una nota pendiente calculable"] };
}

function answerNeededGrade(courseName, question, state) {
  const attempt = chooseCourse(question, courseName, state);
  if (!attempt) return { answer: "Selecciona un ramo o escribe su nombre después de agregarlo en Ramos.", basedOn: ["No se encontró un ramo coincidente"] };
  const { course, semester } = attempt;
  const overview = getSemesterCourseOverview(course, semester);
  const result = overview.result;
  if (result.msg?.includes("ponderaciones suman")) {
    return { answer: `${course.n}: ${result.msg} Corrige las ponderaciones antes de calcular una nota necesaria.`, basedOn: ["Ponderaciones guardadas del ramo"] };
  }
  if (overview.neededForApproval !== null) {
    const needed = overview.neededForApproval;
    const answer = overview.approvalReachable
      ? `En ${course.n} necesitas promedio ${f(needed)} en el ${f(result.pendingWeight)}% pendiente para aprobar con ${f(result.config.minApproval)}. Para tu objetivo de ${f(result.config.targetGrade)}, el cálculo es ${result.neededForTarget === null ? "no disponible" : f(result.neededForTarget)}.`
      : `Con las notas y ponderaciones actuales de ${course.n}, necesitas ${f(needed)} para aprobar con ${f(result.config.minApproval)}, fuera del rango ${f(result.config.minGrade)}–${f(result.config.maxGrade)}. Revisa si falta registrar o corregir una evaluación.`;
    return { answer, basedOn: [`${course.n}: notas ingresadas`, `Ponderaciones: ${result.completedWeight}% completado y ${result.pendingWeight}% pendiente`, `Mínimo de aprobación: ${f(result.config.minApproval)}`] };
  }
  if (result.examNeededForApproval !== null) {
    return { answer: overview.approvalReachable
      ? `En ${course.n} necesitas ${f(result.examNeededForApproval)} en el examen para aprobar con ${f(result.config.minApproval)}.`
      : `En ${course.n}, el examen necesitaría ser ${f(result.examNeededForApproval)} para aprobar, fuera del rango configurado ${f(result.config.minGrade)}–${f(result.config.maxGrade)}.`,
    basedOn: [`${course.n}: notas registradas`, `Ponderación del examen: ${f(result.config.examWeight)}%`, `Regla: ${result.config.examRule}`] };
  }
  if (overview.finalGrade !== null) return { answer: `${course.n} ya tiene una nota ${semester.done ? "registrada" : "proyectada"} de ${f(overview.finalGrade)}. No hay una nota pendiente necesaria calculable con los datos actuales.`, basedOn: [`${course.n}: nota final calculada por Arco`] };
  return { answer: `Faltan datos para calcular la nota de ${course.n}. Registra las evaluaciones, sus ponderaciones y las notas obtenidas.`, basedOn: [`${course.n}: faltan notas o ponderaciones para la fórmula existente`] };
}

function answerWeek(state) {
  const activeNames = new Set(uniqueCourseNames(state).map(fold));
  const tasks = (state.tasks || []).filter(task => activeNames.has(fold(task.course)) && task.status !== "completed" && daysUntil(task.due) >= 0 && daysUntil(task.due) <= 7)
    .sort((a, b) => a.due.localeCompare(b.due));
  const events = (state.cal || []).filter(event => (!event.r || activeNames.has(fold(event.r))) && daysUntil(event.f) >= 0 && daysUntil(event.f) <= 7)
    .sort((a, b) => a.f.localeCompare(b.f));
  if (!tasks.length && !events.length) return { answer: "No hay tareas ni evaluaciones registradas para los próximos siete días. Agrega tus fechas reales y puedo ayudarte a ordenarlas.", basedOn: ["Planificador y calendario vacíos para esta semana"] };
  const taskText = tasks.length ? `Tareas: ${tasks.map(task => `${task.title} (${task.course}, ${dateLabel(task.due)}, prioridad ${task.priority === "high" ? "alta" : task.priority === "low" ? "baja" : "media"})`).join("; ")}.` : "No hay tareas pendientes esta semana.";
  const eventText = events.length ? `Evaluaciones y entregas: ${events.map(event => `${event.t} (${event.r || "sin ramo"}, ${dateLabel(event.f)})`).join("; ")}.` : "No hay evaluaciones registradas esta semana.";
  return { answer: `${taskText} ${eventText} Puedes distribuir primero las fechas más cercanas y revisar la prioridad que asignaste.`, basedOn: ["Tareas pendientes con vencimiento en siete días", "Fechas del calendario en siete días"] };
}

export function answerMentorQuestion(question, courseName, state) {
  const normalized = fold(question);
  if (/prioriz|que ramo|por donde empiezo|que hago primero/.test(normalized)) return answerPriority(state);
  if (/nota|calificacion|promedio|aprobar/.test(normalized)) return answerNeededGrade(courseName, question, state);
  if (/semana|organiza|planific|tareas|dias/.test(normalized)) return answerWeek(state);
  return {
    answer: "Puedo ayudarte a priorizar un ramo, calcular qué nota necesitas con las ponderaciones guardadas o organizar las tareas y evaluaciones de los próximos siete días.",
    basedOn: ["Reglas locales de Arco; no se envió la pregunta a una IA externa"]
  };
}
