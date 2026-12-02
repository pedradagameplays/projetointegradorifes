const toastElement = document.getElementById("toast");
let toastTimer;


export function showToast(mensagem) {
  toastElement.textContent = mensagem;
  toastElement.classList.add("toast--visible");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastElement.classList.remove("toast--visible");
  }, 2200);
}


export async function postEnvio(url, formData) {
  if (navigator.vibrate) {
    navigator.vibrate(15);
  }

  try {
    const response = await fetch(url, { method: "POST", body: formData });
    if (!response.ok) {
      throw new Error(await response.text());
    }
  } catch (erro) {
    showToast(`Send failed: ${erro.message}`);
  }
}


export function createIcon(iconName) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icon");

  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `icons.svg#${iconName}`);

  svg.append(use);
  return svg;
}


export function createKeyElement({ icon, label, title, classes = [] }, onPress) {
  const key = document.createElement("button");
  key.classList.add("key", ...classes);
  key.setAttribute("aria-label", title || label);
  key.append(icon ? createIcon(icon) : label);
  key.addEventListener("click", onPress);
  return key;
}


export function createSpacer() {
  const spacer = document.createElement("div");
  spacer.className = "key-spacer";
  return spacer;
}


export function createKeyRowContaining(keys) {
  const row = document.createElement("div");
  row.className = "key-row";
  row.append(...keys);
  return row;
}
