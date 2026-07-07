// Small UI helpers: modal, toast, confirm

const modalRoot = () => document.getElementById("modalRoot");
const toastRoot = () => document.getElementById("toastRoot");

let modalCloseHandler = null;

export function openModal({ title, body, footer, onClose }) {
  const root = modalRoot();
  root.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "modal";
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.innerHTML = `
    <div class="modal-header">
      <h2>${title || ""}</h2>
      <button class="icon-btn" data-close aria-label="Chiudi">✕</button>
    </div>
    <div class="modal-body"></div>
    ${footer ? `<div class="modal-footer"></div>` : ""}
  `;
  root.appendChild(wrap);

  const bodyEl = wrap.querySelector(".modal-body");
  if (body instanceof Node) bodyEl.appendChild(body);
  else bodyEl.innerHTML = body ?? "";

  if (footer) {
    const footerEl = wrap.querySelector(".modal-footer");
    if (footer instanceof Node) footerEl.appendChild(footer);
    else footerEl.innerHTML = footer;
  }

  root.classList.add("open");
  root.setAttribute("aria-hidden", "false");

  const close = () => closeModal();
  wrap.querySelector("[data-close]").addEventListener("click", close);
  root.addEventListener("click", (e) => {
    if (e.target === root) close();
  });
  modalCloseHandler = () => {
    if (typeof onClose === "function") onClose();
  };
  document.addEventListener("keydown", escListener);
  return { close, root: wrap };
}

function escListener(e) {
  if (e.key === "Escape") closeModal();
}

export function closeModal() {
  const root = modalRoot();
  root.classList.remove("open");
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = "";
  document.removeEventListener("keydown", escListener);
  if (modalCloseHandler) {
    const h = modalCloseHandler;
    modalCloseHandler = null;
    h();
  }
}

export function toast(msg, kind = "") {
  const root = toastRoot();
  const el = document.createElement("div");
  el.className = "toast " + kind;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity .3s";
    setTimeout(() => el.remove(), 320);
  }, 2400);
}

export function confirmDialog(message, { danger = false, confirmText = "Conferma" } = {}) {
  return new Promise((resolve) => {
    const footer = document.createElement("div");
    footer.innerHTML = `
      <button class="btn ghost" data-cancel>Annulla</button>
      <button class="btn ${danger ? "danger" : ""}" data-ok>${confirmText}</button>
    `;
    const { close } = openModal({
      title: "Conferma",
      body: `<p style="margin:0">${message}</p>`,
      footer,
      onClose: () => resolve(false),
    });
    footer.querySelector("[data-cancel]").addEventListener("click", () => {
      close();
      resolve(false);
    });
    footer.querySelector("[data-ok]").addEventListener("click", () => {
      close();
      resolve(true);
    });
  });
}
