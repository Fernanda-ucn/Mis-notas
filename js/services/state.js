export function createInitialState() {
  return {
    sem: 0,
    enrollmentSem: null,
    sems: [{ n: "Semestre 1", r: [] }],
    cal: [],
    abierto: -1,
    borrar: "",
    courseFilter: "all",
    tasks: [],
    reviewedAlerts: [],
    curriculum: { program: "", courses: [] },
    taskEditId: null,
    curriculumEditId: null
  };
}

export const state = createInitialState();
