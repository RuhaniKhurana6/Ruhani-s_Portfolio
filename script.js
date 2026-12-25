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

// ---------- Journey ----------
// As you scroll down, its CDs rise in with their discs turning to upright, one after
// another in each row, then the title appears
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const journeyCds = [...document.querySelectorAll(".shelf--first .card")].map((card) => ({
  card,
  mover: card.querySelector(".card-move"),
  disc: card.querySelector(".disc-art"),
  start: 0,    // scroll position where its row starts to come into view
  end: 1,      // scroll position where its row has arrived
  progress: 0, // smoothed 0 (out of view) to 1 (in place)
}));

const clamp = (n) => Math.min(1, Math.max(0, n));

function setFade(el, amount) {
  el.style.opacity = amount;
  el.style.visibility = amount ? "visible" : "hidden";
}

function measure() {
  for (const cd of journeyCds) {
    const top = cd.card.getBoundingClientRect().top + window.scrollY;
    cd.start = Math.max(0, top - window.innerHeight);
    cd.end = Math.max(cd.start + 1, top + cd.mover.offsetHeight / 2 - window.innerHeight * 0.45);
  }
}

function drawJourney() {
  journeyCds.forEach((cd, i) => {
    const target = clamp((window.scrollY - cd.start) / (cd.end - cd.start));
    cd.progress += (target - cd.progress) * (calm.matches ? 1 : 0.14);
    if (Math.abs(target - cd.progress) < 0.0005) cd.progress = target;

    const shown = clamp((cd.progress - 0.1 - (i % 3) * 0.15) / 0.5);
    const left = calm.matches ? 0 : 1 - shown;
    setFade(cd.card, shown);
    cd.mover.style.transform = left ? `translateY(${left * 60}px)` : "none";
    cd.disc.style.transform = `rotate(${left * -150}deg)`;
  });
  setFade(shelfTitle, clamp((journeyCds[0].progress - 0.65) / 0.3));

  requestAnimationFrame(drawJourney);
}

measure();
document.fonts.ready.then(measure);
window.addEventListener("resize", measure);
window.addEventListener("load", measure);
requestAnimationFrame(drawJourney);

// ---------- Photos inside the CDs ----------
// The photos inside each CD, in the order they are shown
const ALBUMS = {
  iit: [
    "images/gallery/iit/e-summit-25.jpg",
    "images/gallery/iit/ruhani-at-e-summit.jpg",
    "images/gallery/iit/ruhani-on-campus.jpg",
    "images/gallery/iit/thomason-building-night.jpg",
    "images/gallery/iit/speaker-session.jpg",
  ],
  genai: ["images/ruhani-hackathon.jpg?v=2"],
  rotaract: [],
  upes: [],
  acm: [],
};

const album = document.querySelector(".album");
const stage = album.querySelector(".album-stage");
const countEl = album.querySelector(".album-count");
let openCard = null; // the CD whose photos are showing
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
    cover.append(openCard.querySelector(".disc-art").cloneNode(true));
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
