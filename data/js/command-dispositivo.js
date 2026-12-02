//dispositivos normais q nn precisam de salvar um estado

import {
  showToast,
  postEnvio,
  createKeyElement,
  createSpacer,
  createKeyRowContaining,
} from "./ui.js";


export function prepareDispositivo(dispositivo) {
  //nada pra restaurar
}


async function sendButtonPress(dispositivo, buttonId) {
  const codigo = dispositivo.codigos[buttonId];

  if (!codigo) {
    const button = dispositivo.buttons[buttonId];
    showToast(`${dispositivo.marcaName} ${button.title || button.label} nao tem codigo`); //se o miliante q for adicionar mais coisa nao botar o codigo vai mostrar isso
    return;
  }

  await postEnvio("/api/enviar/a", new URLSearchParams({
    protocolo: dispositivo.protocolo,
    bits: dispositivo.bits ?? 32,
    codigo,
  }));
}


function createKey(dispositivo, buttonId, extraClass) {
  if (buttonId === null) {
    return createSpacer();
  }

  const button = dispositivo.buttons[buttonId];
  const classes = [];
  if (button.style) classes.push(`key--${button.style}`);
  if (extraClass) classes.push(extraClass);
  if (!dispositivo.codigos[buttonId]) classes.push("key--unassigned");

  return createKeyElement({ ...button, classes }, () => sendButtonPress(dispositivo, buttonId));
}


function createKeyRow(dispositivo, section) {
  return createKeyRowContaining(section.buttons.map((id) => createKey(dispositivo, id)));
}


function createKeyGrid(dispositivo, section) {
  const grid = document.createElement("div");
  grid.className = "key-grid";
  grid.style.gridTemplateColumns = `repeat(${section.cols}, 1fr)`;
  grid.append(...section.buttons.map((id) => createKey(dispositivo, id)));
  return grid;
}


function createRockerGroup(dispositivo, section) { //rocker eh tipo os botoes de volume mais volume menos 
  const group = document.createElement("div");
  group.className = "rocker-group";

  for (const rockerConfig of section.items) {
    const rocker = document.createElement("div");
    rocker.className = "rocker";

    const label = document.createElement("span");
    label.className = "rocker-label";
    label.textContent = rockerConfig.label;

    rocker.append(
      createKey(dispositivo, rockerConfig.up),
      label,
      createKey(dispositivo, rockerConfig.down),
    );
    group.append(rocker);
  }
  return group;
}


function createDpad(dispositivo, section) { //dpad e o q vai pra cima pra baixo pros lados e pro meio
  const dpad = document.createElement("div");
  dpad.className = "dpad";

  for (const direction of ["up", "left", "ok", "right", "down"]) {
    dpad.append(createKey(dispositivo, section[direction], `key--${direction}`));
  }
  return dpad;
}


export const sectionBuilders = {
  row: createKeyRow,
  grid: createKeyGrid,
  rockers: createRockerGroup,
  dpad: createDpad,
};
