const nameEl = document.querySelector(".name");
const heroEl = document.querySelector(".hero-heading");
const heroBlur = document.getElementById("ink-grainy-blur");
const shelfTitle = document.querySelector(".shelf-title");
const titleBlur = document.getElementById("ink-title-blur");
const blur = document.getElementById("ink-blur");

const SIDE_MARGIN = 0.02; // share of the screen left empty on each side
const SOFTNESS = 0.025;   // letter rounding, relative to font size
const HERO_SOFTNESS = 0.03;

function fitText() {
  const screen = document.documentElement.clientWidth;
  const current = parseFloat(getComputedStyle(nameEl).fontSize);
  const size = current * (screen * (1 - SIDE_MARGIN * 2)) / nameEl.offsetWidth;
  nameEl.style.fontSize = `${size}px`;
  blur.setAttribute("stdDeviation", size * SOFTNESS);

  const heroSize = parseFloat(getComputedStyle(heroEl).fontSize);
  heroBlur.setAttribute("stdDeviation", heroSize * HERO_SOFTNESS);

  const titleSize = parseFloat(getComputedStyle(shelfTitle).fontSize);
  titleBlur.setAttribute("stdDeviation", titleSize * HERO_SOFTNESS);
}

fitText();
document.fonts.ready.then(fitText);
window.addEventListener("resize", fitText);

// Black dot cursor: replaces the arrow for a mouse, never for touch
const cursorEl = document.querySelector(".cursor");
const root = document.documentElement;

window.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  cursorEl.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  root.classList.add("has-dot-cursor");

  const card = e.target.closest?.(".card");
  const note = e.target.closest?.("[data-cursor]")?.dataset.cursor;
  cursorEl.classList.toggle("is-grab", Boolean(e.target.closest?.(".today")));
  cursorEl.classList.toggle("is-play", Boolean(card && !note));
  cursorEl.classList.toggle("is-note", Boolean(note));
  if (note) cursorEl.firstElementChild.textContent = note;
});
root.addEventListener("pointerleave", () => root.classList.remove("has-dot-cursor"));

// Light / dark switch; the choice is remembered for the next visit
const themeToggle = document.querySelector(".theme-toggle");

function labelToggle() {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  themeToggle.setAttribute("aria-label", `Switch to ${next} mode`);
}

themeToggle.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch {}
  labelToggle();
});
labelToggle();

// Clock beside the LinkedIn icon: big time, small date, in the visitor's own time zone
const clock = {};
for (const part of ["hour", "colon", "minute", "period", "date"]) {
  clock[part] = document.querySelector(`.clock-${part}`);
}

function showNow() {
  const now = new Date();
  clock.hour.textContent = now.getHours() % 12 || 12;
  clock.minute.textContent = String(now.getMinutes()).padStart(2, "0");
  clock.period.textContent = now.getHours() < 12 ? "am" : "pm";
  clock.date.textContent = now
    .toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    .toLowerCase();
}

showNow();
setInterval(showNow, 1000);

// Drag the clock anywhere on the page. Its spot is remembered in this browser,
// stored relative to the screen size so it still fits after a resize.
const clockEl = document.querySelector(".today");
const pageEl = document.querySelector("main");
let clockSpot = null; // { x, y } as fractions of the screen, or null for its usual place
try { clockSpot = JSON.parse(localStorage.getItem("clockSpot")); } catch {}
if (!Number.isFinite(clockSpot?.x) || !Number.isFinite(clockSpot?.y)) clockSpot = null;

function placeClock() {
  clockEl.classList.toggle("is-moved", Boolean(clockSpot));
  if (!clockSpot) {
    clockEl.style.left = clockEl.style.top = "";
    return;
  }
  const maxX = root.clientWidth - clockEl.offsetWidth;
  const maxY = pageEl.offsetHeight - clockEl.offsetHeight;
  clockEl.style.left = `${Math.max(0, Math.min(maxX, clockSpot.x * root.clientWidth))}px`;
  clockEl.style.top = `${Math.max(0, Math.min(maxY, clockSpot.y * window.innerHeight))}px`;
}

function moveClock(pageX, pageY) {
  clockSpot = { x: pageX / root.clientWidth, y: pageY / window.innerHeight };
  placeClock();
  // Keep the spot actually used, so it can't drift past the edges
  clockSpot = {
    x: parseFloat(clockEl.style.left) / root.clientWidth,
    y: parseFloat(clockEl.style.top) / window.innerHeight,
  };
}

function saveClock() {
  try {
    if (clockSpot) localStorage.setItem("clockSpot", JSON.stringify(clockSpot));
    else localStorage.removeItem("clockSpot");
  } catch {}
}

function resetClock() {
  clockSpot = null;
  placeClock();
  saveClock();
}

let grip = null; // where on the clock it was picked up
clockEl.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  const box = clockEl.getBoundingClientRect();
  grip = { x: e.clientX - box.left, y: e.clientY - box.top, startX: e.clientX, startY: e.clientY, moving: false };
  try { clockEl.setPointerCapture(e.pointerId); } catch {}
});
clockEl.addEventListener("pointermove", (e) => {
  if (!grip) return;
  if (!grip.moving && Math.hypot(e.clientX - grip.startX, e.clientY - grip.startY) < 4) return;
  grip.moving = true;
  clockEl.classList.add("is-dragging");
  moveClock(e.clientX - grip.x + window.scrollX, e.clientY - grip.y + window.scrollY);
});
for (const end of ["pointerup", "pointercancel"]) {
  clockEl.addEventListener(end, () => {
    if (grip?.moving) saveClock();
    grip = null;
    clockEl.classList.remove("is-dragging");
  });
}
clockEl.addEventListener("dblclick", resetClock);
clockEl.addEventListener("keydown", (e) => {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === "Escape") resetClock();
  if (!step) return;
  e.preventDefault();
  const box = clockEl.getBoundingClientRect();
  const size = e.shiftKey ? 50 : 10;
  moveClock(box.left + window.scrollX + step[0] * size, box.top + window.scrollY + step[1] * size);
  saveClock();
});
placeClock();
document.fonts.ready.then(placeClock);
window.addEventListener("resize", placeClock);

// ---------- About terminal ----------
// The first time it is scrolled to, the command types itself and the text prints
const terminal = document.querySelector(".terminal--about");

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const command = terminal.querySelector(".command");
  const typed = command.textContent;
  const lines = [...terminal.querySelectorAll(".output > *")];
  terminal.classList.add("is-typing");
  command.textContent = "";

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const run = async () => {
    if (terminal.getBoundingClientRect().top > window.innerHeight * 0.75) return;
    window.removeEventListener("scroll", run);
    await wait(300);
    for (const letter of typed) { command.textContent += letter; await wait(55); }
    await wait(250);
    for (const line of lines) { line.classList.add("is-printed"); await wait(220); }
    terminal.classList.remove("is-typing");
  };
  window.addEventListener("scroll", run, { passive: true });
  run();
}

// ---------- Journey and projects ----------
// The badges drop from behind their rail, one after another, the first time each row is
// scrolled to. After that they sway (style.css) and tilt towards the mouse.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const cards = [...document.querySelectorAll(".card")];

if (!calm.matches) {
  let waiting = cards;
  for (const card of cards) {
    card.classList.add("is-waiting");
    card.addEventListener("animationend", () => card.classList.remove("is-dropping"));
  }
  const dropBadges = () => {
    const due = waiting.filter((card) => card.getBoundingClientRect().top < window.innerHeight * 0.7);
    waiting = waiting.filter((card) => !due.includes(card));
    due.forEach((card, i) => {
      card.style.setProperty("--late", `${i * 0.14}s`);
      card.classList.replace("is-waiting", "is-dropping");
    });
    if (!waiting.length) window.removeEventListener("scroll", dropBadges);
  };
  window.addEventListener("scroll", dropBadges, { passive: true });
  dropBadges();

  for (const card of cards) {
    const pass = card.querySelector(".pass");
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const box = card.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5; // -0.5 left edge to 0.5 right edge
      const y = (e.clientY - box.top) / box.height - 0.5;
      pass.style.setProperty("--ry", `${x * 22}deg`);
      pass.style.setProperty("--rx", `${y * -14}deg`);
      pass.style.setProperty("--shine", `${50 - x * 90}%`);
    });
    card.addEventListener("pointerleave", () => {
      for (const name of ["--rx", "--ry", "--shine"]) pass.style.removeProperty(name);
    });
  }
}

// ---------- Photos inside the badges ----------
// The photos inside each badge, in the order they are shown
const ALBUMS = {
  iit: [
    "images/gallery/iit/e-summit-25.jpg",
    "images/gallery/iit/ruhani-at-e-summit.jpg",
    "images/gallery/iit/ruhani-on-campus.jpg",
    "images/gallery/iit/thomason-building-night.jpg",
    "images/gallery/iit/speaker-session.jpg",
  ],
  genai: [
    "images/gallery/genai/leela-palace-hall.jpg",
    "images/gallery/genai/ruhani-at-hackathon.jpg",
    "images/gallery/genai/team-by-the-pond.jpg",
    "images/gallery/genai/team-badges.jpg",
    "images/gallery/genai/team-at-leela-palace.jpg",
  ],
  rotaract: [
    "images/gallery/rotaract/badge-presentation.jpg",
    "images/gallery/rotaract/chair-youth-services.jpg",
    "images/gallery/rotaract/membership-certificate.jpg",
    "images/gallery/rotaract/ryla-2026-guests.jpg",
    "images/gallery/rotaract/ryla-2026-token-of-gratitude.jpg",
    "images/gallery/rotaract/ryla-2026-stage.jpg",
    "images/gallery/rotaract/ryla-2026-team.jpg",
    "images/gallery/rotaract/chair-rotary-foundation.jpg",
  ],
  upes: [
    "images/gallery/upes/ruhani-on-campus.jpg",
    "images/gallery/upes/tomorrow-owners-team.jpg",
    "images/gallery/upes/srijan-prabhaar-2025.jpg",
    "images/gallery/upes/enabler-mentor-changemaker-badges.jpg",
    "images/gallery/upes/ruhani-by-the-solar-tree.jpg",
    "images/gallery/upes/on-stage-at-mac-auditorium.jpg",
  ],
  acm: [
    "images/gallery/acm/on-campus.jpg",
    "images/gallery/acm/chapter-team.jpg",
    "images/gallery/acm/national-space-day-certificate.jpg",
    "images/gallery/acm/team-on-stage.jpg",
  ],
};

for (const card of cards) {
  const photos = ALBUMS[card.dataset.album];
  if (photos) card.querySelector(".photo-count").textContent = photos.length ? `${photos.length} photos` : "photos coming soon";
}

const album = document.querySelector(".album");
const stage = album.querySelector(".album-stage");
const countEl = album.querySelector(".album-count");
let openCard = null; // the badge whose photos are showing
let photoIndex = 0;

document.querySelector(".shelf--first").addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  openCard = card;
  const several = ALBUMS[card.dataset.album].length > 1;
  album.querySelector(".album-prev").hidden = album.querySelector(".album-next").hidden = !several;
  stage.replaceChildren();
  album.classList.remove("is-closing");
  album.showModal();
  album.append(cursorEl); // the dot has to be inside an open dialog to show above it
  showPhoto(0, 0);
  if (several) album.querySelector(".album-next").focus();
});

function closeAlbum() {
  album.classList.add("is-closing");
  setTimeout(() => {
    album.close();
    document.body.append(cursorEl);
  }, 250);
}

// direction: 1 = next, -1 = previous, 0 = just opened
function showPhoto(index, direction) {
  const photos = ALBUMS[openCard.dataset.album];
  const name = openCard.dataset.name;
  photoIndex = photos.length ? (index + photos.length) % photos.length : 0;

  const figure = document.createElement("figure");
  figure.className = "album-photo";
  figure.innerHTML = '<div class="album-card"><figcaption></figcaption></div>';
  const card = figure.firstElementChild;
  card.firstElementChild.textContent = name;
  if (photos.length) {
    const img = new Image();
    img.src = photos[photoIndex];
    img.alt = `${name}, photo ${photoIndex + 1} of ${photos.length}`;
    img.draggable = false;
    card.prepend(img);
    if (photos.length > 1) new Image().src = photos[(photoIndex + 1) % photos.length]; // ready for the next click
  } else {
    const cover = document.createElement("div");
    cover.className = "album-cover";
    cover.append(openCard.querySelector(".pass-photo").cloneNode(true));
    card.prepend(cover);
    card.lastElementChild.insertAdjacentHTML("beforeend", "<small>photos coming soon</small>");
  }
  countEl.textContent = photos.length ? `${photoIndex + 1} / ${photos.length}` : "";

  const old = stage.lastElementChild;
  stage.prepend(figure); // underneath the one being flicked away
  if (calm.matches) { old?.remove(); return; }
  figure.animate(
    [{ opacity: 0, transform: `scale(${direction ? 0.92 : 0.6}) rotate(${direction * 3 - 3}deg)` }, { opacity: 1, transform: "none" }],
    { duration: 450, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
  if (old) {
    for (const el of [...stage.children]) if (el !== figure && el !== old) el.remove(); // fast clicking
    old.animate(
      [{ transform: "none", opacity: 1 }, { transform: `translateX(${-direction * 70}vw) rotate(${-direction * 16}deg)`, opacity: 0 }],
      { duration: 420, easing: "ease-in", fill: "forwards" }).onfinish = () => old.remove();
  }
}

function step(direction) {
  if (openCard && ALBUMS[openCard.dataset.album].length > 1) showPhoto(photoIndex + direction, direction);
}

album.addEventListener("cancel", (e) => { e.preventDefault(); closeAlbum(); }); // Esc
album.addEventListener("click", (e) => {
  if (e.target.closest(".album-prev")) step(-1);
  else if (e.target.closest(".album-next")) step(1);
  else if (e.target.closest(".album-close")) closeAlbum();
  else if (!e.target.closest(".album-card") && !justSwiped) closeAlbum(); // empty area around the photo
});
album.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
});

// Swipe on phones, drag with a mouse
let swipeFrom = null;
let justSwiped = false; // a swipe also ends in a click, which must not close the album
album.addEventListener("pointerdown", (e) => { justSwiped = false; swipeFrom = e.target.closest(".album-stage") ? e.clientX : null; });
window.addEventListener("pointerup", (e) => {
  if (swipeFrom === null) return;
  const moved = e.clientX - swipeFrom;
  swipeFrom = null;
  if (Math.abs(moved) > 45) { justSwiped = true; step(moved < 0 ? 1 : -1); }
});
