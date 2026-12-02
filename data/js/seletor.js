import { createIcon } from "./ui.js";

const toggleButton = document.getElementById("seletor-toggle");
const tituloAtual = document.getElementById("seletor-current");
const panel = document.getElementById("painel-seletor");
const categoriaRow = document.getElementById("categoria-row");
const marcaRow = document.getElementById("marca-row");

let selectDispositivo;


function setPanelOpen(isOpen) {
  toggleButton.setAttribute("aria-expanded", isOpen);
  panel.classList.toggle("painel-seletor--open", isOpen);
  panel.inert = !isOpen;
}


function criarBolhinha({ label, icon }, onClick) {
  const bolhinha = document.createElement("button");
  bolhinha.className = "bolhinha";
  bolhinha.append(...(icon ? [createIcon(icon), label] : [label]));
  bolhinha.addEventListener("click", onClick);
  return bolhinha;
}


export function initSelector(catalogo, onSelectDispositivo) {
  selectDispositivo = onSelectDispositivo;

  toggleButton.addEventListener("click", () => {
    setPanelOpen(!panel.classList.contains("painel-seletor--open"));
  });

  for (const categoria of catalogo.categorias) {
    const bolhinha = criarBolhinha({ label: categoria.name, icon: categoria.icon }, () => {
      selectDispositivo(categoria.id);
    });
    bolhinha.dataset.categoriaId = categoria.id;
    categoriaRow.append(bolhinha);
  }
}


export function showSelection(categoria, marca) {
  for (const bolhinha of categoriaRow.children) {
    bolhinha.setAttribute("aria-pressed", bolhinha.dataset.categoriaId === categoria.id);
  } 

  const bolhinhaMarca = categoria.marcas.map((entry) => {
    const bolhinha = criarBolhinha({ label: entry.name }, () => {
      selectDispositivo(categoria.id, entry.id);
      setPanelOpen(false);
    });
    bolhinha.setAttribute("aria-pressed", entry.id === marca.id);
    return bolhinha;
  });
  marcaRow.replaceChildren(...bolhinhaMarca);

  tituloAtual.replaceChildren(createIcon(categoria.icon), `${categoria.name} - ${marca.name}`);
}
