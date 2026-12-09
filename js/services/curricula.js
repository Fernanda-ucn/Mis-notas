const informationManagementAntofagasta = [
  ["Matemáticas I", "Economía", "Introducción a la Administración", "Programación", "Taller de Habilidades", "Formación en Identidad UCN Nivel 1"],
  ["Matemáticas II", "Contabilidad y Negocios", "Administración", "Legislación de Negocios", "Programación Avanzada", "Formación en Identidad UCN Nivel 2"],
  ["Matemáticas III", "Contabilidad para la Gestión", "Logística", "Aplicaciones Computacionales", "Base de Datos", "Inglés 1"],
  ["Estadística I", "Presupuesto", "Gestión Estratégica", "Gestión del Cambio Organizacional", "Aplicaciones Móviles", "Inglés 2"],
  ["Estadística II", "Administración Financiera", "Sistemas de Control de Gestión", "Gestión de SIA y Procesos", "Infraestructura y Sistemas Integrados", "Inglés 3"],
  ["Aprendizaje Estadístico", "Herramientas de Control de Gestión", "Diseño de Sistema de Control de Gestión", "Integrador Transversal", "Desarrollo de SIA", "Inglés 4"],
  ["Método y Herramientas de Calidad y Riesgo", "Implementación de Sistemas de Control de Gestión", "Big Data para la Toma de Decisiones", "Estrategias de TI-E-Business", "Formación en Identidad UCN Nivel 3", "Formación General Electiva I"],
  ["Calidad y Riesgo de Sistemas Integrados de Gestión", "Evaluación de Sistemas de Control de Gestión", "Mejora Continua de Sistemas Integrados de Gestión", "Evaluación de TI y Auditoría de Sistemas", "Ética Profesional", "Formación General Electiva II"],
  ["Actividad de Titulación Parte 1", "Formación Profesional Electiva I", "Formación Profesional Electiva II", "Taller de Habilidades Genéricas para la Empleabilidad", "Práctica Pre-Profesional"],
  ["Actividad de Titulación Parte 2"]
];

const normalize = value => String(value || "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .trim()
  .toLocaleLowerCase();

export function curriculumForProfile(profile) {
  const career = normalize(profile?.c || profile?.career);
  const campus = normalize(profile?.campus);
  if (career !== "ingenieria en informacion y control de gestion" || campus !== "antofagasta") return null;

  return {
    program: "Ingeniería en Información y Control de Gestión · Antofagasta",
    source: "user-image",
    courses: informationManagementAntofagasta.flatMap((names, index) => names.map((name, courseIndex) => ({
      id: `iicg-antofagasta-${index + 1}-${courseIndex + 1}`,
      name,
      semester: index + 1,
      prerequisites: []
    })))
  };
}
