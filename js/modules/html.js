export const esc = value =>
  String(value).replace(/[&<>"']/g, character =>
    "&#" + character.charCodeAt(0) + ";"
  );
