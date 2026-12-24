// Text only ever goes in as text, never as HTML.
export function make(tag, className, parent, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  parent?.append(el);
  return el;
}

export function picture(name, className, parent) {
  const img = make("img", className, parent);
  img.src = `/img/${name}.avif`;
  img.alt = "";
  img.draggable = false;
  img.onerror = () => {
    img.onerror = null;
    img.src = `/img/${name}.webp`;
  };
  return img;
}

export function button(text, className, parent, press) {
  const el = make("button", className, parent, text);
  el.type = "button";
  el.addEventListener("click", press);
  return el;
}

// Runs a press: the button waits meanwhile, so that one press is one request.
export async function busy(el, work) {
  if (el.ariaBusy === "true") return;
  el.ariaBusy = "true";
  try {
    await work();
  } finally {
    el.ariaBusy = null;
  }
}
