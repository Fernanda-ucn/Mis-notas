const sections = [
  ["home", "Inicio"],
  ["grades", "Notas"],
  ["calendar", "Calendario"],
  ["planner", "Planificador"],
  ["history", "Historial"],
  ["curriculum", "Malla"],
  ["mentor", "Mentor"]
];

export function renderSectionNavigation(activeSection) {
  return `<nav class="section-navigation" aria-label="Secciones de Arco" role="tablist">${sections.map(([id, label]) =>
    `<button type="button" role="tab" aria-selected="${activeSection === id}" class="${activeSection === id ? "active" : ""}" data-a="section" data-section="${id}">${label}</button>`
  ).join("")}</nav>`;
}
