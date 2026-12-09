import { state as S, createInitialState } from "./services/state.js?v=20261209-7";
import { loadState, saveState } from "./services/storage.js?v=20261209-7";
import {
  currentLocalProfile,
  profileDataKey,
  signOutLocalProfile,
  deleteLocalProfile
} from "./services/local-auth.js?v=20261209-7";
import { createId } from "./services/academic-context.js?v=20261209-7";
import { calculateSemesterGrades } from "./modules/grades.js?v=20261209-7";
import { renderHome } from "./modules/home.js?v=20261209-7";
import { renderLoginForm, handleLoginSubmit } from "./modules/login.js?v=20261209-7";
import { renderRegistrationForm, handleCampusChange, handleRegistrationSubmit } from "./modules/registration.js?v=20261209-7";
import { renderProfileWelcome } from "./modules/profile.js?v=20261209-7";
import { renderDashboard } from "./modules/dashboard.js?v=20261209-7";
import { renderCourseEntry, handleCourseAction } from "./modules/courses.js?v=20261209-7";
import { renderGradeDetails, updateGradeInput } from "./modules/grades.js?v=20261209-7";
import { renderSemesterJourney, renderSemesterNudge, renderSemesterToolbar } from "./modules/semesters.js?v=20261209-7";
import { renderCalendar, handleCalendarAction } from "./modules/calendar.js?v=20261209-7";
import { renderSectionNavigation } from "./modules/navigation.js?v=20261209-7";
import { renderHomeDashboard } from "./modules/home-dashboard.js?v=20261209-7";
import { renderPlanner, handlePlannerAction, handlePlannerSubmit } from "./modules/planner.js?v=20261209-7";
import { renderHistory } from "./modules/history.js?v=20261209-7";
import { renderCurriculum, handleCurriculumAction, handleCurriculumSubmit } from "./modules/curriculum.js?v=20261209-7";
import { renderMentor } from "./modules/mentor.js?v=20261209-7";
import { answerMentorQuestion } from "./services/mentor-rules.js?v=20261209-7";
import { nuevo } from "./services/calculations.js?v=20261209-7";
import { curriculumForProfile } from "./services/curricula.js?v=20261209-7";
import { curriculumCourseAttempts, curriculumPrerequisiteInfo, isRealCurriculumAttempt, syncCurriculumCourses } from "./services/curriculum.js?v=20261209-7";

if (!window.claude) {
  window.claude = {
    use: async name => ({
      db: {
        collection: () => ({
          doc: () => ({
            get: async () => {
              const value = localStorage.getItem("misnotas");
              return { exists: !!value, data: () => ({ json: value }) };
            },
            set: async data => localStorage.setItem("misnotas", data.json)
          })
        })
      },
      user: { id: async () => "local" },
      downloads: {
        save: async ({ filename, data }) => {
          const anchor = document.createElement("a");
          anchor.href = URL.createObjectURL(new Blob([data]));
          anchor.download = filename;
          anchor.click();
          URL.revokeObjectURL(anchor.href);
        }
      }
    }[name])
  };
}

let ref = null;
let descargas = null;
let cola = Promise.resolve();
let accessMode = "login";
let activeStorageKey = null;
let activeSection = "home";
let mentorResult = null;
const $ = id => document.getElementById(id);

function resetAppState() {
  for (const key of Object.keys(S)) delete S[key];
  Object.assign(S, createInitialState());
}

function ensureProfileData(profile) {
  let changed = false;
  if (!Array.isArray(S.tasks)) { S.tasks = []; changed = true; }
  if (!Array.isArray(S.reviewedAlerts)) { S.reviewedAlerts = []; changed = true; }
  if (!S.curriculum || typeof S.curriculum !== "object") {
    S.curriculum = { program: "", courses: [] };
    changed = true;
  }
  if (!Array.isArray(S.curriculum.courses)) { S.curriculum.courses = []; changed = true; }
  if (!S.curriculum.rules || typeof S.curriculum.rules !== "object") { S.curriculum.rules = { maxAttempts: "" }; changed = true; }
  if (!Array.isArray(S.sems)) { S.sems = []; changed = true; }
  if (!Number.isInteger(S.sem) || S.sem < 0) { S.sem = 0; changed = true; }
  while (S.sems.length <= S.sem) { S.sems.push({ n: `Semestre ${S.sems.length + 1}`, r: [] }); changed = true; }
  if (S.curriculum.courses.length === 0) {
    const suppliedCurriculum = curriculumForProfile(profile);
    if (suppliedCurriculum) {
      S.curriculum = { ...S.curriculum, ...suppliedCurriculum, program: S.curriculum.program || suppliedCurriculum.program };
      changed = true;
    }
  }
  if (syncCurriculumCourses(S)) changed = true;
  if (!Number.isInteger(S.enrollmentSem) || S.enrollmentSem < 0 || S.enrollmentSem >= S.sems.length) {
    const latestCompleted = S.sems.reduce((latest, semester, index) => semester.done ? Math.max(latest, index) : latest, -1);
    S.enrollmentSem = Math.min(S.sems.length - 1, Math.max(S.sem, latestCompleted + 1, 0));
    changed = true;
  }
  (S.sems || []).forEach(semester => (semester.r || []).forEach(course => {
    const embeddedExamIndex = (course.ev || []).findIndex(evaluation => evaluation.exam === true);
    if (embeddedExamIndex < 0) return;
    const embeddedExam = course.ev[embeddedExamIndex];
    if (course.nex === undefined || course.nex === null || course.nex === "") {
      course.examName = "Prueba 3";
      course.ex = embeddedExam.p;
      course.nex = embeddedExam.v;
      course.ev.splice(embeddedExamIndex, 1);
    }
    (course.ev || []).forEach(evaluation => { delete evaluation.exam; });
    changed = true;
  }));
  (S.cal || []).forEach(event => {
    if (!event.id) { event.id = createId("event"); changed = true; }
  });
  return changed;
}

async function activateProfile(profile) {
  const storageKey = profileDataKey(profile.id);
  const loaded = await loadState(storageKey);
  resetAppState();
  if (loaded.state) Object.assign(S, loaded.state);
  const needsSave = ensureProfileData(profile);
  S.perfil = profile;
  activeStorageKey = storageKey;
  ref = null;
  accessMode = "login";
  while (S.sems.length < 10) S.sems.push({ n: "Semestre " + (S.sems.length + 1), r: [] });
  if (!loaded.state || needsSave) await saveState(S, null, storageKey);
}

document.querySelector("#volver-arriba").addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function renderAccess() {
  document.body.classList.add("access-mode");
  $("volver-arriba").hidden = true;
  $("section-nav").hidden = true;
  const form = accessMode === "register" ? renderRegistrationForm() : renderLoginForm();
  $("top").innerHTML = renderHome(accessMode, form);
}

function render() {
  if (!S.perfil) {
    $("app").innerHTML = "";
    $("cal").innerHTML = "";
    extras();
    return;
  }

  const semester = S.sems[S.sem];
  const results = calculateSemesterGrades(semester);
  $("app").innerHTML = "";
  $("cal").innerHTML = "";
  switch (activeSection) {
    case "grades":
      $("app").innerHTML = `${renderSemesterToolbar(S, semester)}
        ${renderCourseEntry(S)}
        ${semester.done ? "" : renderSemesterNudge(S, results)}
        ${renderDashboard(semester, S.courseFilter)}
        ${renderGradeDetails(S, semester, results)}`;
      break;
    case "calendar":
      $("cal").innerHTML = renderCalendar(S, descargas);
      break;
    case "planner":
      $("app").innerHTML = renderPlanner(S);
      break;
    case "history":
      $("app").innerHTML = renderHistory(S);
      break;
    case "curriculum":
      $("app").innerHTML = renderCurriculum(S);
      break;
    case "mentor":
      $("app").innerHTML = renderMentor(S, mentorResult);
      break;
    case "home":
    default:
      $("app").innerHTML = renderHomeDashboard(S);
  }
  extras();
}

function extras() {
  while (S.sems.length < 10) S.sems.push({ n: "Semestre " + (S.sems.length + 1), r: [] });
  S.cal = S.cal || [];
  const profile = S.perfil;
  $("section-nav").hidden = !profile;
  $("app").hidden = !profile || activeSection === "calendar";
  $("cal").hidden = !profile || activeSection !== "calendar";
  $("estado").hidden = !profile;
  document.body.classList.toggle("access-mode", !profile);
  $("volver-arriba").hidden = !profile;

  if (!profile) {
    renderAccess();
    return;
  }

  $("top").innerHTML = renderProfileWelcome(
    profile,
    S.sems[S.enrollmentSem ?? S.sem].n,
    renderSemesterJourney(S),
    S.sems,
    S.enrollmentSem ?? S.sem
  );
  $("section-nav").innerHTML = renderSectionNavigation(activeSection);
}

function cambio() {
  if (!activeStorageKey) return;
  mentorResult = null;
  cola = cola
    .then(() => saveState(S, ref, activeStorageKey))
    .then(() => $("estado").textContent = "Guardado en este navegador.")
    .catch(() => $("estado").textContent = "No se pudo guardar el último cambio.");
  setTimeout(render, 0);
}

document.querySelector("main").addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  const action = button.dataset.a;

  if (action === "section") {
    activeSection = button.dataset.section;
    render();
    return;
  }

  if (action === "auth-mode") {
    accessMode = button.dataset.mode;
    render();
    $("auth-email").focus();
    return;
  }

  if (action === "logout") {
    await cola;
    if (activeStorageKey) await saveState(S, null, activeStorageKey);
    signOutLocalProfile();
    activeStorageKey = null;
    ref = null;
    resetAppState();
    accessMode = "login";
    render();
    const status = $("auth-status");
    if (status) status.textContent = "Sesión cerrada. Tu perfil y tus datos siguen guardados en este navegador.";
    return;
  }

  if (action === "delete-local-profile") {
    const profile = S.perfil;
    if (!profile || !window.confirm(`¿Eliminar el perfil de prueba de ${profile.n}? Se borrarán sus ramos, notas, evaluaciones y semestres de este navegador. Esta acción no se puede deshacer.`)) return;
    await cola;
    deleteLocalProfile(profile.id);
    activeStorageKey = null;
    ref = null;
    resetAppState();
    accessMode = "login";
    render();
    const status = $("auth-status");
    if (status) status.textContent = "El perfil de prueba y sus datos locales se eliminaron.";
    return;
  }

  if (action === "review-alert") {
    if (!S.reviewedAlerts.includes(button.dataset.id)) S.reviewedAlerts.push(button.dataset.id);
    cambio();
    return;
  }

  if (action === "addCal") return;
  const calendarResult = handleCalendarAction(button, S, descargas);
  if (!calendarResult.handled) return;
  if (calendarResult.save) cambio();
  else if (calendarResult.render) render();
  else if (button.dataset.a === "addCal" && !calendarResult.save) return;
});

$("cal").addEventListener("submit", event => {
  if (event.target.id !== "calendar-form") return;
  event.preventDefault();
  const submit = event.target.querySelector('[data-a="addCal"]');
  const result = handleCalendarAction(submit, S, descargas);
  if (result.save) cambio();
});

$("top").addEventListener("change", event => {
  if (event.target.id === "enrollment-sem") {
    S.enrollmentSem = Number(event.target.value);
    cambio();
    return;
  }
  handleCampusChange(event);
});

$("top").addEventListener("submit", async event => {
  const registering = Boolean(event.target.querySelector("#auth-name"));
  const profile = registering
    ? await handleRegistrationSubmit(event)
    : await handleLoginSubmit(event);
  if (!profile) return;
  try {
    await activateProfile(profile);
    $("estado").textContent = "Modo de prueba local. Tus datos se guardan en este navegador.";
    render();
  } catch (error) {
    signOutLocalProfile();
    const status = $("auth-status");
    if (status) status.textContent = error.message || "No se pudo abrir el perfil local.";
  }
});

$("app").addEventListener("change", event => {
  const target = event.target;
  if (target.id === "course-filter") {
    S.courseFilter = target.value;
    render();
    return;
  }
  if (target.id === "malla-course-to-add") {
    const addButton = $("app").querySelector('[data-a="add-malla-course"]');
    if (addButton) addButton.disabled = !target.value;
    return;
  }
  if (target.id === "sem") {
    const newSemester = +target.value;
    S.sem = newSemester;
    S.abierto = -1;
    return cambio();
  }
  if (updateGradeInput(target, S)) {
    cambio();
  }
});

$("app").addEventListener("click", event => {
  const retakeButton = event.target.closest('[data-a="retake-course"]');
  if (retakeButton) {
    const name = retakeButton.dataset.name;
    const original = Number(retakeButton.dataset.semester);
    const normalizeCourseName = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase();
    const curriculumCourse = S.curriculum?.courses?.find(course => normalizeCourseName(course.name) === normalizeCourseName(name));
    const maxAttempts = Number(S.curriculum?.rules?.maxAttempts);
    if (curriculumCourse) {
      const prerequisiteInfo = curriculumPrerequisiteInfo(curriculumCourse, S.curriculum, S);
      if (prerequisiteInfo.blockers.length || prerequisiteInfo.missing.length) {
        $("estado").textContent = `No puedes volver a inscribir ${name} hasta revisar sus prerrequisitos configurados en Malla.`;
        return;
      }
    }
    if (curriculumCourse && Number.isInteger(maxAttempts) && maxAttempts > 0 && curriculumCourseAttempts(curriculumCourse, S).length >= maxAttempts) {
      $("estado").textContent = `Alcanzaste el máximo de ${maxAttempts} intentos configurado para ${name}. Revisa el reglamento de tu carrera.`;
      return;
    }
    let target = Math.max(S.enrollmentSem ?? S.sem, original + 1);
    while (target < S.sems.length - 1 && S.sems[target].done) target++;
    while (S.sems.length <= target) S.sems.push({ n: `Semestre ${S.sems.length + 1}`, r: [] });
    if (S.sems[target].r.some(course => isRealCurriculumAttempt(course) && course.n.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase())) {
      $("estado").textContent = `${name} ya está registrado en ${S.sems[target].n}.`;
      return;
    }
    S.sems[target].r.push({ ...nuevo(name), ...(curriculumCourse ? { curriculumCourseId: curriculumCourse.id, curriculumEnrollment: true } : {}) });
    S.sem = target;
    S.enrollmentSem = target;
    S.abierto = S.sems[target].r.length - 1;
    activeSection = "grades";
    cambio();
    return;
  }
  const detailButton = event.target.closest("[data-open-detail]");
  if (detailButton) {
    S.abierto = +detailButton.dataset.openDetail;
    activeSection = "grades";
    render();
    setTimeout(() => {
      const detail = $("app").querySelector(`details[data-i="${S.abierto}"]`);
      if (detail) detail.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 0);
    return;
  }

  const summary = event.target.closest("summary");
  if (summary?.parentNode.matches(".course-details > details[data-i]")) {
    const details = summary.parentNode;
    S.abierto = details.open ? -1 : +details.dataset.i;
    return;
  }

  const button = event.target.closest("button");
  if (!button) return;
  const action = button.dataset.a;

  const plannerResult = handlePlannerAction(button, S);
  if (plannerResult.handled) {
    if (plannerResult.render) render();
    else if (plannerResult.save) cambio();
    return;
  }
  const curriculumResult = handleCurriculumAction(button, S);
  if (curriculumResult.handled) {
    if (curriculumResult.render) render();
    else if (curriculumResult.save) {
      syncCurriculumCourses(S);
      cambio();
    }
    return;
  }

  if (action === "fin") {
    S.sems[S.sem].done = !S.sems[S.sem].done;
    return cambio();
  }



  const result = handleCourseAction(button, S);
  if (!result) return;
  if (result.render) return render();
  if (result.save) cambio();
});

$("app").addEventListener("submit", event => {
  if (event.target.id === "mentor-form") {
    event.preventDefault();
    const form = new FormData(event.target);
    mentorResult = answerMentorQuestion(String(form.get("question") || ""), String(form.get("course") || ""), S);
    mentorResult.question = String(form.get("question") || "");
    mentorResult.course = String(form.get("course") || "");
    render();
    return;
  }
  const plannerSaved = handlePlannerSubmit(event, S);
  if (plannerSaved) { cambio(); return; }
  const curriculumResult = handleCurriculumSubmit(event, S);
  if (curriculumResult?.save) {
    syncCurriculumCourses(S);
    cambio();
  }
  else if (curriculumResult?.render) render();
});

async function initialize() {
  if (window.claude) {
    window.claude.use("downloads").then(downloads => {
      descargas = downloads;
      if (downloads && S.perfil) extras();
    }).catch(() => {});
  }

  const profile = currentLocalProfile();
  if (profile) {
    await activateProfile(profile);
    $("estado").textContent = "Modo de prueba local. Tus datos se guardan en este navegador.";
  } else {
    resetAppState();
    activeStorageKey = null;
    ref = null;
    $("estado").textContent = "Modo de prueba local: crea un perfil o inicia sesión.";
  }
  render();
}

initialize();
