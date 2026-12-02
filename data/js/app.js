import { showToast } from "./ui.js";
import { initSelector, showSelection } from "./seletor.js";
import * as commandDispositivo from "./command-dispositivo.js";
import * as stateDispositivo from "./state-dispositivo.js";

const remoteElement = document.getElementById("remote");

const dispositivoKinds = {
  commands: commandDispositivo,
  state: stateDispositivo,
};//o tipo do dispositivo q vai ser discriminado contra, se for de kind (tipo) state (q tem q salvar estado) ou de kind commands (o basico)

const loadedFiles = new Map();
let catalogo;

async function loadJson(path) {
  if (!loadedFiles.has(path)) {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error(`${path}: ${response.status}`);
    }
    loadedFiles.set(path, await response.json());
  }
  return loadedFiles.get(path);
}


function findMarca(categoria, marcaId) {
  const wantedId = marcaId ?? localStorage.getItem(`lastMarca:${categoria.id}`);
  return categoria.marcas.find((marca) => marca.id === wantedId) || categoria.marcas[0];
}


async function buildDispositivo(categoria, marca) {
  const [categoriaConfig, marcaConfig] = await Promise.all([
    loadJson(categoria.file),
    loadJson(marca.file),
  ]);

  return {
    ...categoriaConfig,
    ...marcaConfig,
    id: `${categoria.id}-${marca.id}`,
    marcaName: marca.name,
  };
}


function renderDispositivo(dispositivo) {
  const { sectionBuilders } = dispositivoKinds[dispositivo.kind];
  const renderizardnv = () => renderDispositivo(dispositivo);

  remoteElement.replaceChildren();
  for (const section of dispositivo.layout) {
    remoteElement.append(sectionBuilders[section.type](dispositivo, section, renderizardnv));
  }
}


async function selectDispositivo(categoriaId, marcaId = null) {
  const categoria = catalogo.categorias.find((c) => c.id === categoriaId) || catalogo.categorias[0];
  const marca = findMarca(categoria, marcaId);

  try {
    const dispositivo = await buildDispositivo(categoria, marca);
    dispositivoKinds[dispositivo.kind].prepareDispositivo(dispositivo);
    renderDispositivo(dispositivo);
  } catch (erro) {
    showToast(`Não pôde carregar ${marca.name} ${categoria.name}: ${erro.message}`);
    return;
  }

  localStorage.setItem("selectedCategoria", categoria.id);
  localStorage.setItem(`lastMarca:${categoria.id}`, marca.id);
  showSelection(categoria, marca);
}


async function start() {
  try {
    catalogo = await loadJson("catalogo.json");
  } catch (erro) {
    showToast(`Não pôde carregar: ${erro.menssage}`);
    return;
  }

  initSelector(catalogo, selectDispositivo);
  await selectDispositivo(localStorage.getItem("selectedCategoria"));
}

start();
