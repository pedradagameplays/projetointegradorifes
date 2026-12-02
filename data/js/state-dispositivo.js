//dispositivos q tem coisa pra restaurar

import { postEnvio, createKeyElement, createKeyRowContaining } from "./ui.js";


function storageKey(dispositivo) {
  return `dispositivoState:${dispositivo.id}`;
}


export function prepareDispositivo(dispositivo) {
  const saved = JSON.parse(localStorage.getItem(storageKey(dispositivo)) || "{}");
  dispositivo.state = { ...dispositivo.estadoPadrao, ...saved };
}


function mandarEstado(dispositivo) {
  const params = new URLSearchParams({ protocolo: dispositivo.protocolo });

  if (dispositivo.modelo !== undefined) {
    params.set("modelo", dispositivo.modelo);
  }
  for (const [setting, value] of Object.entries(dispositivo.state)) {
    params.set(setting, typeof value === "boolean" ? Number(value) : value);
  }
  return postEnvio(dispositivo.endpoint, params);
}


function updateState(dispositivo, mudancas, renderizardnv) {
  const mudouPower = "power" in mudancas;
  const deveMandar = dispositivo.state.power || mudouPower;

  Object.assign(dispositivo.state, mudancas);
  localStorage.setItem(storageKey(dispositivo), JSON.stringify(dispositivo.state));
  renderizardnv();

  if (deveMandar) {
    mandarEstado(dispositivo);
  }
}


function createTemperatura(dispositivo, section, renderizardnv) {
  const { temp, power, modo, vento } = dispositivo.state;
  const { min, max } = dispositivo.limits;

  const lowerKey = createKeyElement(
    { icon: "minus", title: "Baixar temperatura" },
    () => updateState(dispositivo, { temp: Math.max(min, temp - 1) }, renderizardnv),
  );
  const raiseKey = createKeyElement(
    { icon: "plus", title: "Aumentar temperatura" },
    () => updateState(dispositivo, { temp: Math.min(max, temp + 1) }, renderizardnv),
  );

  const temperatura = document.createElement("div");
  temperatura.className = "ac-leitura-temperatura";
  temperatura.textContent = `${temp}°C`;

  const status = document.createElement("div");
  status.className = "ac-leitura-status";
  status.textContent = power ? `${modo} - vento ${vento}` : "Desligado";

  const leitura = document.createElement("div");
  leitura.className = power ? "ac-leitura" : "ac-leitura ac-leitura--off";
  leitura.append(temperatura, status);

  const container = document.createElement("div");
  container.className = "ac-temperatura";
  container.append(lowerKey, leitura, raiseKey);
  return container;
}

//cria escolhas tipo modo do ar se vc quer frio ou quente ou sla
function createChoice(dispositivo, section, renderizardnv) {
  const keys = section.options.map((option) => {
    const isSelected = dispositivo.state[section.setting] === option.value;
    const classes = isSelected ? ["key--selected"] : [];

    return createKeyElement(
      { ...option, classes },
      () => updateState(dispositivo, { [section.setting]: option.value }, renderizardnv),
    );
  });
  return createKeyRowContaining(keys);
}

//cria os toggles, tipo led ligado ou desligado, coisas que podem ter estado um ou zero basicamente
function createToggles(dispositivo, section, renderizardnv) {
  const keys = section.toggles.map((toggle) => {
    const isOn = dispositivo.state[toggle.setting]; //oq eu disse do estado um ou zero do toggle
    const classes = [];
    if (toggle.style) classes.push(`key--${toggle.style}`);
    else if (isOn) classes.push("key--selected");

    return createKeyElement(
      { ...toggle, classes },
      () => updateState(dispositivo, { [toggle.setting]: !isOn }, renderizardnv),
    );
  });
  return createKeyRowContaining(keys);
}


export const sectionBuilders = {
  temperatura: createTemperatura,
  choice: createChoice,
  toggles: createToggles,
};
