import { LOCALES, LANGUAGE_OPTIONS } from "./locales.js";

const templateResponse = await fetch(new URL("./catalog.json", import.meta.url));
if (!templateResponse.ok) throw new Error("Could not load the SAJJVA template registry.");
const TEMPLATES = await templateResponse.json();
const TEMPLATE_BY_ID = new Map(TEMPLATES.map((template) => [template.id, template]));
const FLAGSHIP_IDS = ["ME01", "GE02", "ME04", "MW07"];
const STORAGE_KEY = "sajjva.atelier.demo.v1";
const DAY_MS = 86_400_000;
const GALLERY_CROP_VALUES = { center: "50% 50%", top: "50% 18%", bottom: "50% 82%", left: "18% 50%", right: "82% 50%" };

const landingView = document.querySelector("#landing-view");
const studioView = document.querySelector("#studio-view");
const studioFooter = document.querySelector("#site-footer");
const templateDialog = document.querySelector("#template-dialog");
const galleryViewer = document.querySelector("#gallery-viewer");
const toastRegion = document.querySelector("#toast-region");
const templateGrid = document.querySelector("#template-grid");
const flagshipStrip = document.querySelector("#flagship-strip");
const emptyCollection = document.querySelector("#collection-empty");

const state = {
  filters: { occasion: "all", region: "all", religion: "all", query: "" },
  currentTemplate: null,
  currentInvitation: null,
  currentContent: null,
  sideMode: "notes",
  stageState: "closed",
  soundEnabled: false,
  stageTimer: null,
  countdownTimer: null,
  publicView: false,
  studioTab: "invitations",
  routeOpened: false,
  lastFocus: null,
  galleryIndex: 0,
  galleryReturnFocus: null,
  mirrorIndex: -1,
  lanternLit: false,
  lanternTouched: false,
  geometryHighlighted: false,
};

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function escapeXml(value = "") {
  return escapeHtml(value).replace(/\u00a0/g, " ");
}

function slugify(value = "") {
  return String(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "our-celebration";
}

function makeId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function readStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      invitations: Array.isArray(saved.invitations) ? saved.invitations : [],
      guestResponses: Array.isArray(saved.guestResponses) ? saved.guestResponses : [],
    };
  } catch {
    return { invitations: [], guestResponses: [] };
  }
}

function writeStore(store = readStore()) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch (error) {
    console.error("SAJJVA demo storage could not be written", error);
    showToast("This browser could not save the draft. Try fewer or smaller photos.", true);
    return false;
  }
}

function showToast(message, warning = false) {
  const toast = document.createElement("div");
  toast.className = `toast${warning ? " warning" : ""}`;
  toast.setAttribute("role", warning ? "alert" : "status");
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3600);
}

function truncate(value, length = 145) {
  const text = String(value || "");
  if (text.length <= length) return text;
  return `${text.slice(0, length - 1).trimEnd()}…`;
}

function motionFor(template) {
  const key = template.style.toLowerCase();
  if (/garba|orbit|circle|seven|jewel|bead/.test(key)) return "orbit";
  if (/patola|paithani|kanjeevaram|kasavu|ikat|thread|kolam|manuscript|stitch|phulkari|bandhani/.test(key)) return "draw";
  if (/lotus|flower|floral|peacock|petal/.test(key)) return "bloom";
  if (/moon|lantern|leaf|bodhi|water|horizon|reflection/.test(key)) return "slide";
  return "unfold";
}

function motifIllustration(style, primary, secondary, accent) {
  const stroke = `stroke="${accent}"`;
  const soft = `stroke="${secondary}"`;
  const fill = `fill="${accent}"`;
  const pale = `fill="${secondary}"`;
  const styleKey = style.toLowerCase();

  if (/lotus/.test(styleKey)) {
    return `<g class="generic-main" fill="none" stroke-linejoin="round">
      <path ${stroke} stroke-width="2" d="M250 86c-29 30-38 61 0 93 38-32 29-63 0-93Z"/><path ${soft} stroke-width="2" d="M250 97c-57 6-75 38-31 72 21-8 33-28 31-72Z"/><path ${soft} stroke-width="2" d="M250 97c57 6 75 38 31 72-21-8-33-28-31-72Z"/>
      <path ${stroke} stroke-width="2" d="M219 147c-45 6-52 32-26 48 27-5 43-20 45-42M281 147c45 6 52 32 26 48-27-5-43-20-45-42"/>
      <path ${soft} stroke-width="1.3" d="M190 205q60 22 120 0M208 218q42 14 84 0"/><circle cx="250" cy="183" r="5" ${fill}/>
    </g>`;
  }
  if (/crescent|moon|kashmir-night/.test(styleKey)) {
    return `<g class="generic-main"><circle cx="250" cy="136" r="56" ${fill} opacity=".9"/><circle cx="276" cy="116" r="54" fill="${primary}"/><path ${stroke} fill="none" stroke-width="2" d="M166 196q84 46 168 0M181 210q69 33 138 0"/><circle cx="350" cy="99" r="3" ${pale}/><circle cx="364" cy="137" r="2.2" ${pale}/><circle cx="145" cy="105" r="2.5" ${pale}/><path ${stroke} stroke-width="1.5" d="m350 117 0 12m-6-6h12"/></g>`;
  }
  if (/stained|church|window|aisle/.test(styleKey)) {
    return `<g class="generic-main" fill="none" stroke-linejoin="round">
      <path ${stroke} stroke-width="2" d="M177 221V126q0-51 73-82 73 31 73 82v95z"/><path ${soft} stroke-width="1.4" d="M190 210v-82q0-40 60-67 60 27 60 67v82M250 61v149M190 128h120"/>
      <path ${stroke} stroke-width="1.1" d="M201 113q22 12 49 0 27 12 49 0M207 151q19-10 43 0 24-10 43 0"/><path ${soft} stroke-width="1.2" d="M203 221q47-19 94 0"/>
    </g>`;
  }
  if (/phulkari|bandhani|patola|paithani|kanjeevaram|kasavu|ikat|textile/.test(styleKey)) {
    return `<g class="generic-main" fill="none" stroke-linejoin="round">
      <path ${stroke} stroke-width="2" d="M176 83h148v148H176z"/><path ${soft} stroke-width="1.2" d="M176 112h148M176 142h148M176 172h148M176 202h148M205 83v148M235 83v148M265 83v148M295 83v148"/>
      <path ${stroke} stroke-width="2" d="m250 102 21 20-21 20-21-20z m0 60 21 20-21 20-21-20z"/><circle cx="250" cy="83" r="3" ${fill}/><circle cx="250" cy="231" r="3" ${fill}/>
    </g>`;
  }
  if (/kolam|seven|water|horizon|thread-water|equal|path/.test(styleKey)) {
    return `<g class="generic-main" fill="none" stroke-linecap="round">
      <circle cx="250" cy="148" r="62" ${stroke} stroke-width="1.8"/><circle cx="250" cy="148" r="43" ${soft} stroke-width="1.3"/><circle cx="250" cy="148" r="19" ${stroke} stroke-width="1.4"/>
      <path ${stroke} stroke-width="1.7" d="M183 224q67-31 134 0m-148 14q81-29 162 0M207 253q43-14 86 0"/>
      <circle cx="250" cy="148" r="4" ${fill}/>
    </g>`;
  }
  if (/deepam|lantern/.test(styleKey)) {
    return `<g class="generic-main" fill="none" stroke-linejoin="round">
      <path ${stroke} stroke-width="2" d="M250 86c-17 17-16 29 0 38 16-9 17-21 0-38z"/><path ${soft} stroke-width="1.3" d="M218 131q32-19 64 0l-6 45q-26 21-52 0z"/><path ${stroke} stroke-width="2" d="M206 177h88l-14 16h-60zM226 193q3 21 24 24 21-3 24-24M196 229q54-22 108 0"/><circle cx="250" cy="153" r="13" ${pale} opacity=".35"/>
    </g>`;
  }
  if (/jaali|arch|mihrab|jharokha|rajwada|wada|peshwai|mandap|raj/.test(styleKey)) {
    return `<g class="generic-main" fill="none" stroke-linejoin="round">
      <path ${stroke} stroke-width="2" d="M168 230V138q0-82 82-104 82 22 82 104v92z"/><path ${soft} stroke-width="1.5" d="M190 230v-91q0-58 60-76 60 18 60 76v91M204 141q46-31 92 0M204 175h92M250 63v167"/>
      <path ${stroke} stroke-width="1.2" d="m210 105 18-18 18 18-18 18z m44 0 18-18 18 18-18 18z m-44 48 18-18 18 18-18 18z m44 0 18-18 18 18-18 18z"/><circle cx="250" cy="230" r="4" ${fill}/>
    </g>`;
  }
  if (/garba|orbit|circle/.test(styleKey)) {
    return `<g class="generic-main" fill="none"><circle cx="250" cy="147" r="77" ${stroke} stroke-width="2"/><circle cx="250" cy="147" r="58" ${soft} stroke-width="1.2" stroke-dasharray="3 6"/><circle cx="250" cy="147" r="37" ${stroke} stroke-width="1.6"/><path ${soft} stroke-width="1.2" d="M250 70v154M173 147h154M196 93l108 108M304 93 196 201"/>${Array.from({length:8},(_,i)=>{const a=(i*45-90)*Math.PI/180;return `<circle cx="${250+68*Math.cos(a)}" cy="${147+68*Math.sin(a)}" r="4" ${fill}/>`}).join("")}</g>`;
  }
  if (/jewel|bead/.test(styleKey)) {
    return `<g class="generic-main" fill="none"><path ${stroke} stroke-width="2" d="M184 117h132v103H184zM184 117l66 42 66-42M250 159v61"/><path ${soft} stroke-width="1.4" d="M200 117q50-48 100 0"/><circle cx="250" cy="171" r="12" ${pale}/><path ${stroke} stroke-width="1.4" d="M250 159v24M238 171h24"/></g>`;
  }
  if (/manuscript|scroll|book/.test(styleKey)) {
    return `<g class="generic-main" fill="none"><path ${stroke} stroke-width="2" d="M179 84q35 0 71 16 36-16 71-16v145q-35 0-71 16-36-16-71-16z"/><path ${soft} stroke-width="1.2" d="M250 100v145M197 119h36m-36 16h36m35-16h35m-35 16h35m-70 18h36m-36 16h36m-36 16h36"/><path ${stroke} stroke-width="1.2" d="M192 74q-17 0-17 13t17 13m116-26q17 0 17 13t-17 13"/></g>`;
  }
  if (/flower|mogra|floral|phool/.test(styleKey)) {
    return `<g class="generic-main" fill="none" stroke-linejoin="round"><path ${stroke} stroke-width="1.6" d="M250 94c-23 16-29 31-16 44-22 3-30 15-21 33-19 7-21 22-6 33 19-5 32-16 32-32 10 12 23 12 34 0 0 16 13 27 32 32 15-11 13-26-6-33 9-18 1-30-21-33 13-13 7-28-16-44-5 17-9 25-12 25s-7-8-12-25z"/><circle cx="250" cy="168" r="13" ${pale}/><path ${soft} stroke-width="1.4" d="M250 181v52q-38-16-58 0m58-25q38-16 58 0"/></g>`;
  }
  return `<g class="generic-main" fill="none" stroke-linejoin="round"><path ${stroke} stroke-width="2" d="M178 225V132q0-70 72-99 72 29 72 99v93z"/><path ${soft} stroke-width="1.3" d="M195 225v-88q0-54 55-76 55 22 55 76v88M211 143h78M250 61v164"/><circle cx="250" cy="184" r="18" ${pale} opacity=".65"/></g>`;
}

function backdropPattern(template, id, accent, paper) {
  const style = template.style.toLowerCase();
  if (/phulkari|bandhani|patola|paithani|kanjeevaram|kasavu|ikat|textile/.test(style)) {
    return `<pattern id="pattern-${id}" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M0 7H28M0 21H28" stroke="${accent}" stroke-width="1" opacity=".34"/><path d="M7 0V28M21 0V28" stroke="${paper}" stroke-width="1" opacity=".22"/><path d="m14 7 7 7-7 7-7-7z" fill="none" stroke="${accent}" stroke-width=".8" opacity=".4"/></pattern>`;
  }
  if (/lotus|water|horizon|reflection|thread-water|equal/.test(style)) {
    return `<pattern id="pattern-${id}" width="120" height="40" patternUnits="userSpaceOnUse"><path d="M0 12q30-12 60 0t60 0M-60 30q30-12 60 0t60 0t60 0" fill="none" stroke="${paper}" stroke-width="1" opacity=".2"/><circle cx="28" cy="20" r="1.5" fill="${accent}" opacity=".45"/></pattern>`;
  }
  if (/kolam|seven/.test(style)) {
    return `<pattern id="pattern-${id}" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.7" fill="${paper}" opacity=".4"/><circle cx="24" cy="6" r="1.7" fill="${paper}" opacity=".4"/><circle cx="6" cy="24" r="1.7" fill="${paper}" opacity=".4"/><circle cx="24" cy="24" r="1.7" fill="${paper}" opacity=".4"/><path d="M6 6q18 0 18 18M24 6q0 18-18 18" fill="none" stroke="${accent}" stroke-width=".8" opacity=".24"/></pattern>`;
  }
  if (template.religion === "Muslim") {
    return `<pattern id="pattern-${id}" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M21 1 41 21 21 41 1 21zM21 10 32 21 21 32 10 21z" fill="none" stroke="${accent}" stroke-width="1" opacity=".35"/><circle cx="21" cy="21" r="2" fill="${paper}" opacity=".45"/></pattern>`;
  }
  if (template.religion === "Christian") {
    return `<pattern id="pattern-${id}" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0 0h80v80H0zM40 0v80M0 40h80M0 0l40 40 40-40M0 80l40-40 40 40" fill="none" stroke="${paper}" stroke-width="1" opacity=".2"/><circle cx="40" cy="40" r="3" fill="${accent}" opacity=".48"/></pattern>`;
  }
  return `<pattern id="pattern-${id}" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M0 32q16-18 32 0t32 0M32 0q-18 16 0 32t0 32" fill="none" stroke="${accent}" stroke-width="1" opacity=".28"/><circle cx="32" cy="32" r="2" fill="${paper}" opacity=".36"/></pattern>`;
}

function svgId(value) {
  return String(value || "scene").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "scene";
}

function namespaceSvg(svg, scope) {
  const suffix = svgId(scope);
  return svg.replace(/id="([^"]+)"/g, (_match, id) => `id="${id}-${suffix}"`)
    .replace(/url\(#([^)]+)\)/g, (_match, id) => `url(#${id}-${suffix})`);
}

function genericSvg(template, compact = false, instance = "scene") {
  const id = `${template.id.toLowerCase()}-${svgId(instance)}`;
  const [primary, secondary, accent, paper] = template.palette;
  const viewBox = compact ? "0 0 500 300" : "0 0 800 420";
  const scale = compact ? 1 : 1.6;
  const xShift = compact ? 0 : 150;
  const yShift = 0;
  const shape = motifIllustration(template.style, primary, secondary, accent);
  const group = compact ? shape : `<g transform="translate(${xShift} ${yShift}) scale(${scale})">${shape}</g>`;
  const pattern = backdropPattern(template, id, accent, paper);
  return `<svg viewBox="${viewBox}" role="img" aria-label="Original ${escapeHtml(template.style)}-inspired artwork for ${escapeHtml(template.name)}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="grad-${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${primary}"/><stop offset="1" stop-color="${secondary}"/></linearGradient>
      ${pattern}
    </defs>
    <rect width="800" height="420" fill="url(#grad-${id})"/>
    <rect width="800" height="420" fill="url(#pattern-${id})" opacity=".56"/>
    <path d="M28 383H772" stroke="${paper}" stroke-width="1" opacity=".2"/>
    <g opacity=".94">${group}</g>
    <text class="generic-title" x="45" y="48" fill="${paper}" font-family="Georgia,serif" font-size="12" letter-spacing="3" opacity=".76">${escapeHtml(template.id)} · SAJJVA</text>
    <circle cx="742" cy="59" r="19" fill="none" stroke="${accent}" stroke-width="1" opacity=".62"/><path d="M736 59h12m-6-6v12" stroke="${accent}" stroke-width="1" opacity=".7"/>
  </svg>`;
}

function flagshipSvg(templateId, instance = "scene") {
  const stageInstance = String(instance).startsWith("stage-");
  if (templateId === "ME01") { const svg = `<svg viewBox="0 0 800 420" role="${stageInstance ? "group" : "img"}" aria-label="Wada-inspired doors, an original Paithani-inspired weave, mango-leaf toran, mogra and a decorative sugar bowl" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="me01-bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#291536"/><stop offset="1" stop-color="#4b2441"/></linearGradient>
      <linearGradient id="me01-yard" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#17665b"/><stop offset="1" stop-color="#153a34"/></linearGradient>
      <linearGradient id="me01-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#eed897"/><stop offset="1" stop-color="#a88142"/></linearGradient>
      <pattern id="me01-weave" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 4H18M0 13H18" stroke="#d7b767" stroke-width="1" opacity=".7"/><path d="M4 0V18M13 0V18" stroke="#5d9a7d" stroke-width="1" opacity=".55"/></pattern>
      <clipPath id="me01-arch"><path d="M180 399V202C180 106 245 57 400 57s220 49 220 145v197z"/></clipPath>
    </defs>
    <rect width="800" height="420" fill="url(#me01-bg)"/>
    <circle class="ambient-light" cx="400" cy="150" r="250" fill="#d6b86c" opacity=".18"/>
    <path d="M140 408V199C140 76 238 28 400 28s260 48 260 171v209" fill="none" stroke="url(#me01-gold)" stroke-width="2" opacity=".76"/>
    <path d="M156 408V203C156 93 249 43 400 43s244 50 244 160v205" fill="none" stroke="#aa834b" stroke-width="1" opacity=".54"/>
    <g clip-path="url(#me01-arch)">
      <rect x="180" y="57" width="440" height="342" fill="url(#me01-yard)"/>
      <rect x="180" y="57" width="440" height="342" fill="url(#me01-weave)" opacity=".25"/>
      <path d="M180 303q220-76 440 0v96H180z" fill="#153831"/>
      <path d="M218 234V168Q218 90 400 90t182 78v66" fill="none" stroke="#d9bd78" stroke-width="2" opacity=".72"/>
      <path d="M244 207q156-95 312 0" fill="none" stroke="#d9bd78" stroke-width="1.2" opacity=".65"/>
      <g fill="#d9bd78" opacity=".72"><path d="M251 165q9-16 18 0-9 16-18 0M286 144q9-16 18 0-9 16-18 0M322 129q9-16 18 0-9 16-18 0M360 120q9-16 18 0-9 16-18 0M398 117q9-16 18 0-9 16-18 0M436 120q9-16 18 0-9 16-18 0M474 129q9-16 18 0-9 16-18 0M510 144q9-16 18 0-9 16-18 0M545 165q9-16 18 0-9 16-18 0"/></g>
      <g class="door-left-panel">
        <path d="M180 399V203C180 107 247 57 400 57v342z" fill="#3a183b" stroke="#c7a15f" stroke-width="2.5"/>
        <path d="M198 390V207C198 127 257 78 385 75v315z" fill="url(#me01-weave)" stroke="#d1ad6b" stroke-width="1.2"/>
        <path d="M218 376V211C218 148 267 101 365 93v283z" fill="#341838" stroke="#8c6e45" stroke-width="1.1"/>
        <path d="M239 355V214C239 166 274 125 347 112v243z" fill="none" stroke="#d0ad6a" stroke-width="1" opacity=".72"/>
        <path d="M268 350q35-55 64 0-29 46-64 0zM295 338q34-57 64 0-30 49-64 0z" fill="none" stroke="#b5a168" stroke-width="1" opacity=".55"/>
        <circle cx="366" cy="249" r="5" fill="#e2c77e"/><circle cx="366" cy="269" r="2" fill="#e2c77e"/>
      </g>
      <g class="door-right-panel">
        <path d="M400 57c153 0 220 50 220 146v196H400z" fill="#3a183b" stroke="#c7a15f" stroke-width="2.5"/>
        <path d="M415 75c128 3 187 52 187 132v183H415z" fill="url(#me01-weave)" stroke="#d1ad6b" stroke-width="1.2"/>
        <path d="M435 93c98 8 147 55 147 118v165H435z" fill="#341838" stroke="#8c6e45" stroke-width="1.1"/>
        <path d="M453 112c73 13 108 54 108 102v141H453z" fill="none" stroke="#d0ad6a" stroke-width="1" opacity=".72"/>
        <path d="M468 350q35-55 64 0-29 46-64 0zM495 338q34-57 64 0-30 49-64 0z" fill="none" stroke="#b5a168" stroke-width="1" opacity=".55"/>
        <circle cx="434" cy="249" r="5" fill="#e2c77e"/><circle cx="434" cy="269" r="2" fill="#e2c77e"/>
      </g>
      <path class="paithani-sweep" d="M193 275q208 53 414-3v44q-205 56-414 0z" fill="url(#me01-weave)" stroke="#d6b76d" stroke-width="1.2" opacity=".8"/>
    </g>
    <path d="M268 74q132 60 264 0" fill="none" stroke="url(#me01-gold)" stroke-width="2"/>
    <g class="mango-toran" fill="#577b56" stroke="#d3b66d" stroke-width="1"><path d="M283 83q-28 0-34-22 27-2 34 22zM316 95q-26 0-29-21 24-2 29 21zM350 104q-25-4-25-25 23 2 25 25zM384 108q-24-8-19-28 21 6 19 28zM418 108q24-8 19-28-21 6-19 28zM452 104q25-4 25-25-23 2-25 25zM486 95q26 0 29-21-24-2-29 21zM519 83q28 0 34-22-27-2-34 22z"/></g>
    <g fill="#d7bd77" class="mogra-blossom">
      <g transform="translate(274 97)"><circle r="7"/><circle cx="8" cy="-3" r="5.5"/><circle cx="7" cy="6" r="5.5"/><circle cx="-6" cy="7" r="5.5"/><circle cx="-8" cy="-3" r="5.5"/><circle r="2.5" fill="#805d36"/></g>
      <g transform="translate(320 112)"><circle r="7"/><circle cx="8" cy="-3" r="5.5"/><circle cx="7" cy="6" r="5.5"/><circle cx="-6" cy="7" r="5.5"/><circle cx="-8" cy="-3" r="5.5"/><circle r="2.5" fill="#805d36"/></g>
      <g transform="translate(526 97)"><circle r="7"/><circle cx="8" cy="-3" r="5.5"/><circle cx="7" cy="6" r="5.5"/><circle cx="-6" cy="7" r="5.5"/><circle cx="-8" cy="-3" r="5.5"/><circle r="2.5" fill="#805d36"/></g>
    </g>
    <g transform="translate(366 114) scale(.8)">
      <g class="sugar-bowl${stageInstance ? " stage-motif-control" : ""}"${stageInstance ? ' role="button" data-motif-control="true" data-action="sakharpuda-note" aria-label="Open the family-led Sakharpuda note" aria-disabled="true" aria-pressed="false" tabindex="-1"' : ""}>
        ${stageInstance ? '<circle class="motif-hit-target" cx="400" cy="344" r="64" fill="#fff" fill-opacity=".001"/>' : ""}
        <ellipse cx="400" cy="379" rx="51" ry="7" fill="#0f302b" opacity=".52"/>
        <path d="M382 363h36l8 15q-26 8-52 0z" fill="url(#me01-gold)" stroke="#edda9a" stroke-width="1.6"/>
        <path d="M394 361v-16h12v16" fill="#d6b66c" stroke="#8d6b3d" stroke-width="1.2"/>
        <path d="M351 321q7 39 49 42 42-3 49-42-48 10-98 0z" fill="url(#me01-gold)" stroke="#f1dfaa" stroke-width="1.8"/>
        <ellipse cx="400" cy="321" rx="49" ry="10" fill="#f1e4c5" stroke="#b88d4d" stroke-width="2"/>
        <ellipse cx="400" cy="322" rx="39" ry="6" fill="#fff9e9" stroke="#9e7944" stroke-width="1"/>
        <path d="M367 326q7 22 33 25m33-25q-7 22-33 25" fill="none" stroke="#8f6a3d" stroke-width="1.2" opacity=".85"/>
        <path d="M374 335q26 8 52 0M382 344q18 6 36 0" fill="none" stroke="#f7eacb" stroke-width="1.2"/>
        <g fill="#9a7542"><circle cx="376" cy="329" r="1.6"/><circle cx="388" cy="332" r="1.6"/><circle cx="400" cy="333" r="1.6"/><circle cx="412" cy="332" r="1.6"/><circle cx="424" cy="329" r="1.6"/></g>
        <path d="M400 310v-6m-5-3q5-7 10 0l-5 6z" fill="#e7d39b" stroke="#9c7741" stroke-width="1.2"/>
        <path d="M367 319q-9-9 0-16m66 16q9-9 0-16" fill="none" stroke="#b78b4d" stroke-width="2"/>
      </g>
    </g>
  </svg>`;
    return namespaceSvg(svg, instance);
  }

  if (templateId === "GE02") {
    const mirrorTargets = stageInstance ? `
      <g class="mirror-hotspot stage-motif-control" transform="translate(212 107)" role="button" data-motif-control="true" data-action="mirror-detail" data-index="0" aria-label="Inspect original Patola-inspired mirror detail one" aria-disabled="true" aria-pressed="false" tabindex="-1"><circle class="mirror-hit-target" r="60" fill="#fff" fill-opacity=".001"/><circle class="mirror-focus-ring" r="13" fill="none" stroke="transparent"/></g>
      <g class="mirror-hotspot stage-motif-control" transform="translate(348 82)" role="button" data-motif-control="true" data-action="mirror-detail" data-index="1" aria-label="Inspect original Patola-inspired mirror detail two" aria-disabled="true" aria-pressed="false" tabindex="-1"><circle class="mirror-hit-target" r="60" fill="#fff" fill-opacity=".001"/><circle class="mirror-focus-ring" r="13" fill="none" stroke="transparent"/></g>
      <g class="mirror-hotspot stage-motif-control" transform="translate(484 90)" role="button" data-motif-control="true" data-action="mirror-detail" data-index="2" aria-label="Inspect original Patola-inspired mirror detail three" aria-disabled="true" aria-pressed="false" tabindex="-1"><circle class="mirror-hit-target" r="60" fill="#fff" fill-opacity=".001"/><circle class="mirror-focus-ring" r="13" fill="none" stroke="transparent"/></g>` : "";
    const svg = `<svg viewBox="0 0 800 420" role="${stageInstance ? "group" : "img"}" aria-label="Patan Patola-inspired geometric weave, toran and haveli frame" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="ge02-bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ab3028"/><stop offset="1" stop-color="#7e2227"/></linearGradient>
      <pattern id="ge02-pattern" width="70" height="70" patternUnits="userSpaceOnUse"><path d="M35 2 68 35 35 68 2 35z" fill="none" stroke="#e2bb4d" stroke-width="2"/><path d="M35 14 56 35 35 56 14 35z" fill="none" stroke="#277260" stroke-width="3"/><circle cx="35" cy="35" r="4" fill="#ead9ad"/><path d="M35 2v12M68 35H56M35 68V56M2 35h12" stroke="#ebd7aa" stroke-width="2"/></pattern>
      <clipPath id="ge02-edge-loom"><path d="M0 0H800V138H0Z M0 398H800V420H0Z M0 138H76V398H0Z M724 138H800V398H724Z"/></clipPath>
    </defs>
    <rect width="800" height="420" fill="url(#ge02-bg)"/>
    <rect class="patola-field" x="0" y="0" width="800" height="420" fill="url(#ge02-pattern)" opacity=".42" clip-path="url(#ge02-edge-loom)"/>
    <rect x="34" y="30" width="732" height="360" fill="none" stroke="#ebd194" stroke-width="1" opacity=".52"/>
    <g class="patola-threads" fill="none" stroke-linecap="round" clip-path="url(#ge02-edge-loom)">
      <path d="M86 0v420M130 0v420M174 0v420M218 0v420M262 0v420M306 0v420M350 0v420M394 0v420M438 0v420M482 0v420M526 0v420M570 0v420M614 0v420M658 0v420M702 0v420" stroke="#e8ca6e" stroke-width="1" opacity=".18"/>
      <path d="M0 57h800M0 101h800M0 145h800M0 189h800M0 233h800M0 277h800M0 321h800M0 365h800" stroke="#246a55" stroke-width="1" opacity=".22"/>
      <path d="M35 210 130 115 225 210 320 115 415 210 510 115 605 210 700 115 765 180M35 210 130 305 225 210 320 305 415 210 510 305 605 210 700 305 765 240" stroke="#f3dfad" stroke-width="1.6" opacity=".25"/>
    </g>
    <g class="haveli-frame" fill="none" stroke="#ead297" stroke-width="2">
      <path d="M166 382V182Q166 68 400 68t234 114v200"/><path d="M190 382V185q0-90 210-90t210 90v197"/><path d="M220 382V186q0-65 180-65t180 65v196" opacity=".75"/>
      <path d="M220 187q180-71 360 0M220 211h360M220 240h360" opacity=".58"/>
    </g>
    <g class="toran-art" fill="#39725a" stroke="#ebd091" stroke-width="1.2">
      <path d="M177 73q13-27 27 0-14 29-27 0M228 58q13-26 27 0-14 28-27 0M279 49q13-25 27 0-14 27-27 0M331 43q13-25 27 0-14 27-27 0M382 40q13-25 27 0-14 27-27 0M434 43q13-25 27 0-14 27-27 0M486 49q13-25 27 0-14 27-27 0M537 58q13-26 27 0-14 28-27 0M588 73q13-27 27 0-14 29-27 0"/>
      <path d="M176 77q112 42 224 35 112 7 224-35" fill="none" stroke-width="2"/>
    </g>
    <g class="mirror-art" fill="#f2dfb0" opacity=".8"><circle cx="212" cy="107" r="4"/><circle cx="280" cy="90" r="4"/><circle cx="348" cy="82" r="4"/><circle cx="416" cy="82" r="4"/><circle cx="484" cy="90" r="4"/><circle cx="552" cy="107" r="4"/></g>
    ${mirrorTargets}
  </svg>`;
    return namespaceSvg(svg, instance);
  }

  if (templateId === "ME04") {
    const svg = `<svg viewBox="0 0 800 420" role="${stageInstance ? "group" : "img"}" aria-label="Lotus opening over peaceful water with Bodhi leaves; no religious text supplied" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="me04-bg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#234e69"/><stop offset=".62" stop-color="#173c59"/><stop offset="1" stop-color="#102f49"/></linearGradient>
      <linearGradient id="me04-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f1deac"/><stop offset="1" stop-color="#b38b4e"/></linearGradient>
      <radialGradient id="me04-light"><stop stop-color="#e8d49c" stop-opacity=".8"/><stop offset="1" stop-color="#e8d49c" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="800" height="420" fill="url(#me04-bg)"/>
    <ellipse class="golden-light" cx="400" cy="237" rx="250" ry="165" fill="url(#me04-light)"/>
    <path d="M0 277q95-19 190 0t190 0 190 0 230 0v143H0z" fill="#153c50" opacity=".8"/>
    <g fill="none" stroke="#a6c9c9" opacity=".32"><ellipse class="water-ripple" cx="400" cy="316" rx="165" ry="5" stroke-width="1.2"/><ellipse class="water-ripple" cx="400" cy="316" rx="236" ry="10" stroke-width="1"/></g>
    <g class="lotus-bloom${stageInstance ? " stage-motif-control" : ""}"${stageInstance ? ' role="button" data-motif-control="true" data-action="lotus-reveal" aria-label="Reveal the family-written message through the lotus" aria-disabled="true" aria-pressed="false" tabindex="-1"' : ""} transform="translate(400 196) scale(.8)">
      ${stageInstance ? '<ellipse class="motif-hit-target" cx="0" cy="-10" rx="76" ry="80" fill="#fff" fill-opacity=".001"/>' : ""}
      <g class="lotus-petal"><path d="M0 0c-19-42-18-87 0-119 19 32 19 77 0 119z" transform="rotate(-72)" fill="#f4e8d2" stroke="#d8c58f" stroke-width="1.5"/></g>
      <g class="lotus-petal"><path d="M0 0c-19-42-18-87 0-119 19 32 19 77 0 119z" transform="rotate(-48)" fill="#f6ecdc" stroke="#d8c58f" stroke-width="1.5"/></g>
      <g class="lotus-petal"><path d="M0 0c-19-42-18-87 0-119 19 32 19 77 0 119z" transform="rotate(-24)" fill="#f8f0df" stroke="#d8c58f" stroke-width="1.5"/></g>
      <g class="lotus-petal"><path d="M0 0c-19-42-18-87 0-119 19 32 19 77 0 119z" fill="#fff5e4" stroke="#d8c58f" stroke-width="1.5"/></g>
      <g class="lotus-petal"><path d="M0 0c-19-42-18-87 0-119 19 32 19 77 0 119z" transform="rotate(24)" fill="#f8f0df" stroke="#d8c58f" stroke-width="1.5"/></g>
      <g class="lotus-petal"><path d="M0 0c-19-42-18-87 0-119 19 32 19 77 0 119z" transform="rotate(48)" fill="#f6ecdc" stroke="#d8c58f" stroke-width="1.5"/></g>
      <g class="lotus-petal"><path d="M0 0c-19-42-18-87 0-119 19 32 19 77 0 119z" transform="rotate(72)" fill="#f4e8d2" stroke="#d8c58f" stroke-width="1.5"/></g>
      <path d="M-57 7q57 37 114 0-14 36-57 43-43-7-57-43z" fill="#c69e65" stroke="#e3cf9c" stroke-width="1.4"/>
      <circle cx="0" cy="5" r="10" fill="#d5b779"/>
    </g>
    <g class="bodhi-leaf${stageInstance ? " stage-motif-control" : ""}"${stageInstance ? ' role="button" data-motif-control="true" data-action="bodhi-note" data-index="0" aria-label="Reveal a family note from the first Bodhi leaf" aria-disabled="true" aria-pressed="false" tabindex="-1"' : ""} transform="translate(165 105) rotate(-24) scale(.5)">${stageInstance ? '<ellipse class="motif-hit-target" cx="0" cy="0" rx="112" ry="124" fill="#fff" fill-opacity=".001"/>' : ""}<path d="M0-118C-9-81-73-65-83-16-95 42-39 84 0 104 39 84 95 42 83-16 73-65 9-81 0-118z" fill="#7eaa88" stroke="#bed1aa" stroke-width="1.2"/><path d="M0 96V-104M0-32-36-47M0-7 37-25M0 23-34 17M0 49 32 34" fill="none" stroke="#dce2c8" stroke-width="1.1"/></g>
    <g class="bodhi-leaf${stageInstance ? " stage-motif-control" : ""}"${stageInstance ? ' role="button" data-motif-control="true" data-action="bodhi-note" data-index="1" aria-label="Reveal a family note from the second Bodhi leaf" aria-disabled="true" aria-pressed="false" tabindex="-1"' : ""} transform="translate(635 94) rotate(22) scale(.44)">${stageInstance ? '<ellipse class="motif-hit-target" cx="0" cy="0" rx="120" ry="128" fill="#fff" fill-opacity=".001"/>' : ""}<path d="M0-118C-9-81-73-65-83-16-95 42-39 84 0 104 39 84 95 42 83-16 73-65 9-81 0-118z" fill="#72977e" stroke="#bed1aa" stroke-width="1.2"/><path d="M0 96V-104M0-32-36-47M0-7 37-25M0 23-34 17M0 49 32 34" fill="none" stroke="#dce2c8" stroke-width="1.1"/></g>
  </svg>`;
    return namespaceSvg(svg, instance);
  }

  const svg = `<svg viewBox="0 0 800 420" role="${stageInstance ? "group" : "img"}" aria-label="Original emerald arch and lantern artwork for a family-configured Nikah invitation" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="mw07-bg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1c4d43"/><stop offset="1" stop-color="#0e302d"/></linearGradient>
      <linearGradient id="mw07-light" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f1dba2" stop-opacity=".6"/><stop offset="1" stop-color="#edc772" stop-opacity="0"/></linearGradient>
      <pattern id="mw07-geo" width="54" height="54" patternUnits="userSpaceOnUse"><path d="M27 2 52 27 27 52 2 27zM27 11 43 27 27 43 11 27z" fill="none" stroke="#bd9d5e" stroke-width="1" opacity=".45"/><circle cx="27" cy="27" r="3" fill="#d6bd7c" opacity=".55"/></pattern>
    </defs>
    <rect width="800" height="420" fill="url(#mw07-bg)"/>
    <rect class="geo-pattern" width="800" height="420" fill="url(#mw07-geo)" opacity=".3"/>
    <g class="nikah-arch" fill="none" stroke="#e2cf9b" stroke-width="2">
      <path d="M186 396V205Q186 59 400 59t214 146v191"/><path d="M211 396V207q0-122 189-122t189 122v189"/><path d="M242 396V208q0-92 158-92t158 92v188" opacity=".7"/>
      <path d="M242 210q158-62 316 0M242 238h316" opacity=".62"/>
    </g>
    <g class="lantern-art${stageInstance ? " stage-motif-control" : ""}"${stageInstance ? ' role="button" data-motif-control="true" data-action="lantern-toggle" aria-label="Toggle lantern illumination" aria-disabled="true" aria-pressed="false" tabindex="-1"' : ""} transform="translate(400 105)">
      ${stageInstance ? '<circle class="motif-hit-target" cx="0" cy="0" r="66" fill="#fff" fill-opacity=".001"/>' : ""}
      <path d="M0-54v25" stroke="#d7bd83" stroke-width="2"/><path d="M-30-29h60l-8 29 8 31H-30l8-31z" fill="#d7bd83" stroke="#f2dda8" stroke-width="1.4"/><path d="M-22-19H22M-24 11H24" stroke="#675331" stroke-width="1.2"/><path d="M-15-29v62M0-29v62M15-29v62" stroke="#866d40" stroke-width="1"/><path d="M-21 31h42l-21 22z" fill="#c8a45f" stroke="#edda9f" stroke-width="1"/><path d="M-51-5q51-73 102 0v81q-51 90-102 0z" fill="url(#mw07-light)" opacity=".6"/>
    </g>
  </svg>`;
  return namespaceSvg(svg, instance);
}

function artworkFor(template, compact = false, instance = "scene") {
  if (FLAGSHIP_IDS.includes(template.id)) return flagshipSvg(template.id, instance);
  return genericSvg(template, compact, instance);
}

function cardTemplate(template) {
  const isFeatured = template.featured;
  const description = truncate(template.concept.split(";")[0], isFeatured ? 155 : 126);
  const [primary, secondary, accent, paper] = template.palette;
  return `<article class="template-card${isFeatured ? " is-featured" : ""}" style="--card-primary:${primary};--card-secondary:${secondary};--card-accent:${accent};--card-paper:${paper}" data-id="${escapeHtml(template.id)}">
    <div class="card-art">
      <span class="card-art-label">${escapeHtml(template.id)} · ${escapeHtml(template.region.toUpperCase())}</span>
      <div class="card-artwork">${artworkFor(template, true, `card-${template.id}`)}</div>
      <span class="card-art-stamp" aria-hidden="true">${isFeatured ? "✦" : "S"}</span>
    </div>
    <div class="card-content">
      <div class="card-meta"><span>${escapeHtml(template.occasion)}</span><span class="card-tags"><span class="card-tag community">${escapeHtml(template.religion)}</span><span class="card-tag">${escapeHtml(template.region)}</span></span></div>
      <h3>${escapeHtml(template.name)}</h3>
      <p>${escapeHtml(description)}</p>
      <div class="card-subregion">${escapeHtml(template.subregion)}</div>
      <div class="card-footer"><button class="card-open" type="button" data-action="open-template" data-template="${escapeHtml(template.id)}">Open the story <span aria-hidden="true">↗</span></button><button class="card-customize" type="button" data-action="customize-template" data-template="${escapeHtml(template.id)}">Customize</button></div>
    </div>
  </article>`;
}

function renderCollection() {
  const { occasion, region, religion, query } = state.filters;
  const q = query.trim().toLowerCase();
  const filtered = TEMPLATES.filter((template) => {
    const matchesOccasion = occasion === "all" || template.occasion === occasion;
    const matchesRegion = region === "all" || template.region === region;
    const matchesReligion = religion === "all" || template.religion === religion;
    const searchable = `${template.id} ${template.name} ${template.region} ${template.religion} ${template.subregion} ${template.concept} ${template.motif}`.toLowerCase();
    return matchesOccasion && matchesRegion && matchesReligion && (!q || searchable.includes(q));
  });
  templateGrid.innerHTML = filtered.map(cardTemplate).join("");
  document.querySelector("#results-count").textContent = filtered.length === 60 ? "Showing all 60 designs" : `Showing ${filtered.length} of 60 designs`;
  emptyCollection.hidden = filtered.length > 0;
  templateGrid.hidden = filtered.length === 0;
  document.querySelectorAll(".filter-pill").forEach((button) => {
    const active = button.dataset.occasion === occasion;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderFlagshipStrip() {
  const featured = FLAGSHIP_IDS.map((id) => TEMPLATE_BY_ID.get(id)).filter(Boolean);
  flagshipStrip.innerHTML = featured.map((template, index) => {
    const [primary] = template.palette;
    return `<button class="flagship-tile" style="--tile-bg:${primary}" type="button" data-action="open-template" data-template="${escapeHtml(template.id)}" aria-label="Experience ${escapeHtml(template.name)}">
      <div class="flagship-tile-art">${artworkFor(template, true, `tile-${template.id}`)}</div>
      <span class="flagship-tile-copy"><span>${escapeHtml(template.id)} · ${escapeHtml(template.region.toUpperCase())}</span><strong>${escapeHtml(template.name)}</strong><i>Experience this opening ↗</i></span>
    </button>`;
  }).join("");
}

function languageCodeFor(nameOrCode) {
  if (LOCALES[nameOrCode]) return nameOrCode;
  const found = LANGUAGE_OPTIONS.find((option) => option.name === nameOrCode);
  return found?.code || "en";
}

function newContent(template) {
  const names = Array.isArray(template.demoNames)
    ? template.demoNames
    : template.demoNames?.[template.religion] || [];
  return {
    firstName: names[0] || "Your name",
    secondName: names[1] || "Your name",
    familyLine: "Together with our families",
    date: "2027-02-14",
    time: "17:30",
    venue: "Your venue name",
    address: "Add the full address",
    city: template.region === "Maharashtra" ? "Nashik" : "Your city",
    message: template.invitationMessage,
    story: "",
    schedule: [...template.schedule],
    language: "en",
    gallery: [],
    galleryPositions: [],
    galleryAltText: [],
    showUrduWordmark: false,
    rsvpDeadline: "",
  };
}

function defaultLocale() {
  return LOCALES[languageCodeFor(state.currentContent?.language || "en")] || LOCALES.en;
}

function localeTag(code) {
  return ({ en: "en-IN", mr: "mr-IN", gu: "gu-IN", hi: "hi-IN", ta: "ta-IN", te: "te-IN", kn: "kn-IN", ml: "ml-IN", pa: "pa-IN", ur: "ur-IN", bn: "bn-IN", as: "as-IN" })[code] || "en-IN";
}

function formatDate(dateValue, language = "en") {
  if (!dateValue) return "Date to be confirmed";
  const [year, month, day] = dateValue.split("-").map(Number);
  if (!year || !month || !day) return "Date to be confirmed";
  const date = new Date(year, month - 1, day, 12, 0, 0);
  try {
    return new Intl.DateTimeFormat(localeTag(language), { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
  }
}

function formatTime(timeValue, language = "en") {
  if (!timeValue) return "Time to be confirmed";
  const [hours, minutes] = timeValue.split(":").map(Number);
  const date = new Date(2027, 0, 1, hours || 0, minutes || 0);
  try {
    return new Intl.DateTimeFormat(localeTag(language), { hour: "numeric", minute: "2-digit" }).format(date);
  } catch {
    return timeValue;
  }
}

function buildStage(template) {
  const artClass = FLAGSHIP_IDS.includes(template.id) ? `art-${template.id.toLowerCase()}` : `art-generic motion-${motionFor(template)}`;
  const [primary] = template.palette;
  const names = `${state.currentContent.firstName} & ${state.currentContent.secondName}`;
  const langCode = languageCodeFor(state.currentContent.language);
  const locale = LOCALES[langCode] || LOCALES.en;
  const stageDuration = "9s";
  const secondaryFlag = template.id === "MW07" && state.currentContent.showUrduWordmark
    ? `<div class="approved-urdu" lang="ur" dir="rtl" aria-label="Typeset Urdu word for Nikah; have the text checked by a fluent Urdu reader before sharing">نکاح</div>`
    : "";
  const sceneInteractions = {
    ME01: { label: "Open the family Sakharpuda note", action: "scene-detail", detail: "This sugar-bowl illustration is decorative. Gift details and ceremony wording are family-selected; a ring exchange is optional." },
    GE02: { label: "Cycle through Patola-inspired details", action: "mirror-cycle", detail: "Original digital geometry inspired by Patola weaving; not a reproduction of authentic handwoven textile." },
    ME04: { label: "Reveal the family message", action: "scene-detail", detail: "Add a family-authored message in Customize. No Dhamma quotation or ritual text is prefilled." },
    MW07: { label: "Highlight the geometric arch", action: "geometry-toggle", detail: "Original non-sacred geometric artwork. Nikah, Walima and any Arabic or Urdu wording are selected and proofed by the family." },
  }[template.id];
  const sceneInteraction = sceneInteractions ? `<button class="scene-hotspot" type="button" data-action="${sceneInteractions.action}" aria-controls="scene-detail-note" aria-label="${escapeHtml(sceneInteractions.label)}" title="${escapeHtml(sceneInteractions.label)}" aria-pressed="${template.id === "MW07" ? state.geometryHighlighted : template.id === "GE02" ? state.mirrorIndex >= 0 : false}"${state.stageState === "open" ? "" : " disabled"}><span class="scene-hotspot-icon" aria-hidden="true">✦</span><span class="scene-hotspot-label">${escapeHtml(sceneInteractions.label)}</span></button><div class="scene-detail" id="scene-detail-note" role="status" aria-live="polite" hidden>${escapeHtml(sceneInteractions.detail)}</div>` : "";
  let primaryText = "Tap to open";
  let secondaryText = "Skip intro";
  if (state.stageState === "playing") { primaryText = "Skip opening"; secondaryText = ""; }
  if (state.stageState === "open") { primaryText = "Replay opening"; secondaryText = ""; }
  const stageClass = state.stageState === "playing" ? "is-playing" : state.stageState === "open" ? "is-open" : "";
  const sceneStateClass = `${state.lanternLit ? "lantern-lit" : ""} ${state.geometryHighlighted ? "geometry-highlighted" : ""}`;
  const longNameClass = names.length > 26 ? "has-long-names" : "";
  return `<div class="opening-stage ${artClass} ${stageClass} ${sceneStateClass} ${longNameClass}" data-stage data-template-id="${escapeHtml(template.id)}" data-sequence-duration="9000" style="--stage-bg:${primary};--stage-duration:${stageDuration}">
    <div class="stage-art">${artworkFor(template, false, `stage-${template.id}`)}${secondaryFlag}</div>
    ${sceneInteraction}
    <span class="stage-note">${escapeHtml(template.id)} · ${escapeHtml(template.region.toUpperCase())}</span>
    <button class="stage-sound" type="button" data-action="toggle-sound" aria-pressed="${state.soundEnabled}" aria-label="Toggle optional opening sound"><span class="stage-sound-icon" aria-hidden="true">${state.soundEnabled ? "♪" : "♩"}</span><span>${state.soundEnabled ? "Sound on" : "Sound off"}</span></button>
    <div class="stage-overlay">
      <p class="stage-kicker">${escapeHtml(template.occasion)} · ${escapeHtml(template.name)}</p>
      <h3 class="stage-title" lang="${langCode}" dir="auto"><span data-preview="stageNames">${escapeHtml(names)}</span></h3>
      <p class="stage-date" data-preview="stageDate">${escapeHtml(formatDate(state.currentContent.date, langCode))} · ${escapeHtml(formatTime(state.currentContent.time, langCode))}</p>
      <div class="stage-actions"><button class="stage-action primary" type="button" data-action="stage-primary">${primaryText}</button>${secondaryText ? `<button class="stage-action" type="button" data-action="skip-stage">${secondaryText}</button>` : ""}<button class="stage-action stage-continue" type="button" data-action="continue-invitation" aria-label="Continue to invitation details"${state.stageState === "open" ? "" : " hidden"}>Continue to invitation ↓</button></div>
    </div>
    <div class="stage-progress" aria-hidden="true"><span></span></div>
  </div>`;
}

function renderSchedule(template, content, langCode) {
  const schedule = Array.isArray(content.schedule) ? content.schedule : [];
  const uniqueSchedule = schedule.filter(Boolean).slice(0, 8);
  const locale = LOCALES[langCode] || LOCALES.en;
  return `<ol class="timeline-list">${uniqueSchedule.map((event, index) => `<li class="timeline-item"><span class="timeline-marker" aria-hidden="true"></span><span class="timeline-copy"><strong>${escapeHtml(event)}</strong><span>${index === 0 ? `${escapeHtml(formatDate(content.date, langCode))} · ${escapeHtml(formatTime(content.time, langCode))}` : escapeHtml(locale.detailsSet)}</span></span></li>`).join("")}</ol>`;
}

function cropPosition(value) {
  return GALLERY_CROP_VALUES[value] || GALLERY_CROP_VALUES.center;
}

function updateGalleryViewer() {
  if (!galleryViewer || !state.currentContent) return;
  const photos = Array.isArray(state.currentContent.gallery) ? state.currentContent.gallery.slice(0, 3) : [];
  if (!photos.length) return;
  state.galleryIndex = ((state.galleryIndex % photos.length) + photos.length) % photos.length;
  const image = galleryViewer.querySelector("#gallery-viewer-image");
  const caption = galleryViewer.querySelector("#gallery-viewer-caption");
  const alt = String(state.currentContent.galleryAltText?.[state.galleryIndex] || "").trim();
  if (image) { image.src = photos[state.galleryIndex]; image.alt = alt || `Invitation photo ${state.galleryIndex + 1}`; }
  if (caption) caption.textContent = alt || `Photo ${state.galleryIndex + 1} of ${photos.length}`;
  const previous = galleryViewer.querySelector('[data-action="gallery-previous"]');
  const next = galleryViewer.querySelector('[data-action="gallery-next"]');
  if (previous) previous.disabled = photos.length < 2;
  if (next) next.disabled = photos.length < 2;
  const count = galleryViewer.querySelector("#gallery-viewer-count");
  if (count) count.textContent = `${state.galleryIndex + 1} / ${photos.length}`;
}

function openGalleryViewer(index, trigger) {
  const photos = Array.isArray(state.currentContent?.gallery) ? state.currentContent.gallery.slice(0, 3) : [];
  if (!galleryViewer || !photos[index]) return;
  state.galleryIndex = index;
  state.galleryReturnFocus = trigger;
  updateGalleryViewer();
  if (!galleryViewer.open) galleryViewer.showModal();
  galleryViewer.querySelector('[data-action="gallery-close"]')?.focus();
}

function moveGalleryViewer(direction) {
  const photos = Array.isArray(state.currentContent?.gallery) ? state.currentContent.gallery.slice(0, 3) : [];
  if (photos.length < 2) return;
  state.galleryIndex = (state.galleryIndex + direction + photos.length) % photos.length;
  updateGalleryViewer();
}

galleryViewer?.addEventListener("close", () => {
  if (state.galleryReturnFocus?.isConnected) state.galleryReturnFocus.focus();
  state.galleryReturnFocus = null;
});
galleryViewer?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") { event.preventDefault(); moveGalleryViewer(-1); }
  if (event.key === "ArrowRight") { event.preventDefault(); moveGalleryViewer(1); }
});

function renderGallery(content, locale, template) {
  const photos = Array.isArray(content.gallery) ? content.gallery.slice(0, 3) : [];
  const positions = Array.isArray(content.galleryPositions) ? content.galleryPositions : [];
  const altText = Array.isArray(content.galleryAltText) ? content.galleryAltText : [];
  const interactive = FLAGSHIP_IDS.includes(template?.id);
  return `<div class="invite-gallery" aria-label="${escapeHtml(locale.gallery)}">${[0, 1, 2].map((index) => {
    const src = photos[index];
    const alt = String(altText[index] || "").trim();
    const image = src ? `<img src="${src}" alt="${interactive ? "" : escapeHtml(alt)}" style="object-position:${cropPosition(positions[index])}" loading="lazy">` : "";
    if (src && interactive) {
      const label = alt || `Invitation photo ${index + 1}`;
      return `<button class="gallery-tile is-interactive" type="button" data-action="gallery-view" data-index="${index}" aria-label="View photo ${index + 1}: ${escapeHtml(label)}">${image}<span class="gallery-caption" aria-hidden="true">${escapeHtml(label)}</span></button>`;
    }
    return `<div class="gallery-tile">${src ? image : `<span>${index === 0 ? "Add your moment" : index === 1 ? "A family memory" : "A little more of you"}</span>`}</div>`;
  }).join("")}</div>`;
}

function renderCoupleStory(content, template) {
  const story = String(content.story || "").trim();
  if (!story && !FLAGSHIP_IDS.includes(template?.id)) return "";
  const copy = story || "A short personal introduction can be added in Customize. The invitation is complete without one.";
  const introLabel = story ? "A little about us" : "A note from the couple";
  return `<section class="couple-story" aria-label="Couple introduction"><button class="story-toggle" type="button" data-action="toggle-story" aria-expanded="false" aria-controls="couple-story-copy"><span>MEET THE COUPLE</span><strong>${escapeHtml(introLabel)}</strong><span class="story-chevron" aria-hidden="true">⌄</span></button><div class="story-copy" id="couple-story-copy" hidden>${escapeHtml(copy)}</div></section>`;
}

function renderInvitationBody() {
  if (!state.currentTemplate || !state.currentContent) return "";
  const template = state.currentTemplate;
  const content = state.currentContent;
  const langCode = languageCodeFor(content.language);
  const locale = LOCALES[langCode] || LOCALES.en;
  const schedule = Array.isArray(content.schedule) ? content.schedule : [];
  const coupleNames = `${content.firstName || "Your name"} & ${content.secondName || "Your name"}`;
  const longNameClass = coupleNames.length > 26 ? " has-long-names" : "";
  const venueAddress = [content.address, content.city].filter((part) => part && !/^Add the|^Your city$/i.test(part)).join(", ");
  const mapLabel = content.venue && !/^Your venue/i.test(content.venue) ? content.venue : locale.venue;
  return `<div class="invite-content${longNameClass}" data-template="${escapeHtml(template.id)}" lang="${escapeHtml(langCode)}" dir="${locale.dir}">
    <p class="invite-hostline" data-locale="family" data-preview="familyLine">${escapeHtml(content.familyLine || locale.family)}</p>
    <p class="invite-welcome" data-locale="invited">${escapeHtml(locale.invited)}</p>
    <h2 class="invite-names" dir="auto" tabindex="-1"><span data-preview="firstName">${escapeHtml(content.firstName)}</span> <span class="amp" aria-label="and">&amp;</span> <span data-preview="secondName">${escapeHtml(content.secondName)}</span></h2>
    <p class="invite-eventline">${escapeHtml(template.occasion)} · ${escapeHtml(template.region)} · ${escapeHtml(template.name)}</p>
    <div class="invite-divider" aria-hidden="true">✦</div>
    <p class="invite-welcome" data-preview="message">${escapeHtml(content.message || template.invitationMessage)}</p>
    <div id="couple-story-container">${renderCoupleStory(content, template)}</div>
    <div class="invite-blocks">
      <div class="invite-block"><span class="invite-block-label" data-locale="date">${escapeHtml(locale.date)}</span><strong data-preview="date">${escapeHtml(formatDate(content.date, langCode))}</strong><small data-preview="time">${escapeHtml(formatTime(content.time, langCode))}</small></div>
      <div class="invite-block"><span class="invite-block-label" data-locale="venue">${escapeHtml(locale.venue)}</span><strong data-preview="venue">${escapeHtml(mapLabel)}</strong><small data-preview="address">${escapeHtml(venueAddress || content.address || content.city || "Address to be added")}</small></div>
    </div>
    <div class="countdown-row" aria-label="Countdown to the celebration"><div class="count-unit"><strong data-count="days">—</strong><span>${escapeHtml(locale.days)}</span></div><div class="count-unit"><strong data-count="hours">—</strong><span>${escapeHtml(locale.hours)}</span></div><div class="count-unit"><strong data-count="minutes">—</strong><span>${escapeHtml(locale.minutes)}</span></div><div class="count-unit"><strong data-count="seconds">—</strong><span>${escapeHtml(locale.seconds)}</span></div></div>
    <section class="invite-timeline" aria-labelledby="timeline-heading"><h3 class="invite-section-label" id="timeline-heading" data-locale="schedule">${escapeHtml(locale.schedule)}</h3>${renderSchedule(template, content, langCode)}</section>
    <section class="invite-timeline" aria-labelledby="gallery-heading"><h3 class="invite-section-label" id="gallery-heading" data-locale="gallery">${escapeHtml(locale.gallery)}</h3>${renderGallery(content, locale, template)}</section>
    <section class="rsvp-card" aria-labelledby="rsvp-heading"><h4 id="rsvp-heading" data-locale="rsvp">${escapeHtml(locale.rsvp)}</h4><p>${escapeHtml(content.rsvpDeadline ? `${locale.replyBy} ${formatDate(content.rsvpDeadline, langCode)}.` : locale.rsvpPrompt)}</p>
      <form id="rsvp-form" class="rsvp-form">
        <div class="rsvp-grid">
          <div class="form-field full"><label for="guest-name" data-locale="guestName">${escapeHtml(locale.guestName)}</label><input id="guest-name" name="guestName" maxlength="64" required autocomplete="name" placeholder="Name"></div>
          <div class="form-field"><label for="guest-response">${escapeHtml(locale.rsvp)}</label><select id="guest-response" name="response"><option value="yes">${escapeHtml(locale.attending)}</option><option value="no">${escapeHtml(locale.maybe)}</option></select></div>
          <div class="form-field"><label for="guest-count" data-locale="partySize">${escapeHtml(locale.partySize)}</label><input id="guest-count" name="guestCount" type="number" min="1" max="20" value="1" inputmode="numeric"></div>
          <div class="form-field full"><label for="guest-note" data-locale="note">${escapeHtml(locale.note)}</label><textarea id="guest-note" name="note" maxlength="240" placeholder="Optional"></textarea></div>
        </div>
        <button class="rsvp-submit" type="submit" data-locale="sendRsvp">${escapeHtml(locale.sendRsvp)}</button>
      </form>
    </section>
    <div class="invite-share-row">
      <button class="share-action" type="button" data-action="copy-link">⎘ <span>${escapeHtml(locale.copy)}</span></button>
      <button class="share-action whatsapp" type="button" data-action="share-whatsapp">◉ <span>${escapeHtml(locale.whatsapp)}</span></button>
      <button class="share-action" type="button" data-action="open-map">⌖ <span>${escapeHtml(locale.directions)}</span></button>
      <button class="share-action" type="button" data-action="download-ics">▤ <span>${escapeHtml(locale.calendar)}</span></button>
      <button class="share-action" type="button" data-action="toggle-qr">▦ <span>${escapeHtml(locale.qr)}</span></button>
      <button class="share-action" type="button" data-action="download-preview">↓ <span>${escapeHtml(locale.previewImage)}</span></button>
    </div>
    <div class="qr-code-container" id="qr-code-container" hidden></div>
    <footer class="invite-closing" aria-label="A closing note from the couple">
      <span class="closing-ornament" aria-hidden="true">✦</span>
      <p>We would love to celebrate with you.</p>
      <strong class="closing-names" data-preview="closingNames">${escapeHtml(coupleNames)}</strong>
      <small class="closing-family" data-preview="closingFamily">${escapeHtml(content.familyLine || locale.family)}</small>
      <button class="closing-replay" type="button" data-action="replay-invitation">Replay the opening</button>
    </footer>
  </div>`;
}

function renderLanguageOptions(selected) {
  return LANGUAGE_OPTIONS.map((language) => `<option value="${language.code}"${language.code === selected ? " selected" : ""}>${escapeHtml(language.name)}${language.code === "ur" ? " · RTL" : ""}</option>`).join("");
}

function renderUploadControls(content) {
  const photos = Array.isArray(content.gallery) ? content.gallery.slice(0, 3) : [];
  const positions = Array.isArray(content.galleryPositions) ? content.galleryPositions : [];
  const altText = Array.isArray(content.galleryAltText) ? content.galleryAltText : [];
  if (!photos.length) return "";
  return photos.map((src, index) => `<div class="upload-thumb" role="group" aria-label="Invitation photo ${index + 1}" tabindex="-1" data-upload-index="${index}">
    <div class="upload-thumb-frame"><img src="${src}" alt="" style="object-position:${cropPosition(positions[index])}">
      <div class="upload-order-controls"><button type="button" data-action="move-upload" data-direction="up" data-index="${index}" aria-label="Move photo ${index + 1} earlier"${index === 0 ? " disabled" : ""}>↑</button><button type="button" data-action="move-upload" data-direction="down" data-index="${index}" aria-label="Move photo ${index + 1} later"${index === photos.length - 1 ? " disabled" : ""}>↓</button></div>
      <button class="upload-remove" type="button" data-action="remove-upload" data-index="${index}" aria-label="Remove photo ${index + 1}">×</button>
    </div>
    <label class="upload-control-label" for="photo-alt-${index}">Photo description <span>required to publish</span></label>
    <input class="upload-alt-input" id="photo-alt-${index}" data-upload-alt data-index="${index}" maxlength="120" value="${escapeHtml(altText[index] || "")}" placeholder="Describe what guests should notice">
    <label class="upload-control-label" for="photo-crop-${index}">Crop position</label>
    <select class="upload-crop-select" id="photo-crop-${index}" data-upload-position data-index="${index}" aria-label="Photo ${index + 1} crop position">${[["center", "Center"], ["top", "Top"], ["bottom", "Bottom"], ["left", "Left"], ["right", "Right"]].map(([value, label]) => `<option value="${value}"${(positions[index] || "center") === value ? " selected" : ""}>${label}</option>`).join("")}</select>
  </div>`).join("");
}

function renderCustomizer(template, content) {
  const scheduleText = (content.schedule || []).join("\n");
  const language = languageCodeFor(content.language);
  const uploads = renderUploadControls(content);
  return `<div class="side-panel-content">
    <h3>Make it your story.</h3>
    <p>Edit the invitation details. The artwork stays intact; text wraps within its design. Names, family lines and ceremony copy are never auto-translated.</p>
    <form class="customizer-form" id="customizer-form" autocomplete="off">
      <div class="form-field"><label for="edit-first">Name to show first <span class="char-count">32 characters</span></label><input id="edit-first" data-content-field="firstName" maxlength="32" value="${escapeHtml(content.firstName)}" autocomplete="off"></div>
      <div class="form-field"><label for="edit-second">Name to show second <span class="char-count">32 characters</span></label><input id="edit-second" data-content-field="secondName" maxlength="32" value="${escapeHtml(content.secondName)}" autocomplete="off"></div>
      <div class="form-field"><label for="edit-family">Family / host line <span class="char-count">80 characters</span></label><input id="edit-family" data-content-field="familyLine" maxlength="80" value="${escapeHtml(content.familyLine || "")}"></div>
      <div class="form-field"><label for="edit-date">Celebration date</label><input id="edit-date" type="date" data-content-field="date" value="${escapeHtml(content.date || "")}"></div>
      <div class="form-field"><label for="edit-time">Start time</label><input id="edit-time" type="time" data-content-field="time" value="${escapeHtml(content.time || "")}"></div>
      <div class="form-field"><label for="edit-venue">Venue name <span class="char-count">80 characters</span></label><input id="edit-venue" data-content-field="venue" maxlength="80" value="${escapeHtml(content.venue || "")}"></div>
      <div class="form-field"><label for="edit-address">Full address <span class="char-count">160 characters</span></label><input id="edit-address" data-content-field="address" maxlength="160" value="${escapeHtml(content.address || "")}"></div>
      <div class="form-field"><label for="edit-city">City <span class="char-count">50 characters</span></label><input id="edit-city" data-content-field="city" maxlength="50" value="${escapeHtml(content.city || "")}"></div>
      <div class="form-field"><label for="edit-language">Invitation language</label><select id="edit-language" data-content-field="language">${renderLanguageOptions(language)}</select></div>
      ${template.id === "MW07" ? `<div class="form-field"><label for="edit-urdu-wordmark">Optional Urdu wordmark</label><label class="script-toggle"><input id="edit-urdu-wordmark" type="checkbox" data-content-field="showUrduWordmark"${content.showUrduWordmark ? " checked" : ""} aria-describedby="urdu-wordmark-note"><span>Show <b class="script-sample" lang="ur" dir="rtl">نکاح</b> <span>(typeset, not calligraphy)</span></span></label><small class="script-note" id="urdu-wordmark-note">Opt in only if your family wants it. Have the Urdu spelling and presentation checked before sharing.</small></div>` : ""}
      <div class="form-field"><label for="edit-message">Invitation message <span class="char-count"><span id="message-count">${(content.message || "").length}</span>/500</span></label><textarea id="edit-message" data-content-field="message" maxlength="500">${escapeHtml(content.message || "")}</textarea></div>
      <div class="form-field"><label for="edit-story">Couple introduction <span class="char-count">optional · 320 characters</span></label><textarea id="edit-story" data-content-field="story" maxlength="320" placeholder="A memory, a first meeting, or the feeling you want guests to carry.">${escapeHtml(content.story || "")}</textarea></div>
      <div class="form-field"><label for="edit-schedule">Event timeline <span class="char-count">one event per line</span></label><textarea id="edit-schedule" data-content-field="scheduleText" maxlength="520">${escapeHtml(scheduleText)}</textarea></div>
      <div class="form-field"><label for="edit-rsvp-deadline">RSVP deadline (optional)</label><input id="edit-rsvp-deadline" type="date" data-content-field="rsvpDeadline" value="${escapeHtml(content.rsvpDeadline || "")}"></div>
      <div class="form-field"><label>Couple gallery <span class="char-count">up to 3 photos · stored on this device</span></label><label class="upload-button"><span>＋ Add photos (JPG, PNG, WebP)</span><input type="file" id="gallery-upload" accept="image/jpeg,image/png,image/webp" multiple aria-label="Upload up to three invitation photos"></label><div class="upload-list">${uploads}</div></div>
      <div class="customizer-actions"><button class="button button-ink" type="button" data-action="save-draft">Save draft</button><button class="button button-outline" type="button" data-action="publish-preview">Publish preview</button><span class="save-status" id="save-status">Changes are previewed live; saving is optional.</span></div>
    </form>
    <div class="prototype-note"><strong>Prototype privacy:</strong> drafts and RSVP replies live in this browser only. A production launch needs sign-in, private object storage and server-side access controls.</div>
  </div>`;
}

function renderDesignNotes(template) {
  const p = template.palette;
  const beats = template.beats.map((beat, index) => `<li>${escapeHtml(beat)}</li>`).join("");
  return `<div class="side-panel-content">
    <h3>${escapeHtml(template.name)}</h3>
    <p>${escapeHtml(template.concept)}</p>
    <div class="design-facts">
      <div class="design-fact"><span>Region</span><strong>${escapeHtml(template.region)}</strong></div>
      <div class="design-fact"><span>Celebration</span><strong>${escapeHtml(template.occasion)}</strong></div>
      <div class="design-fact"><span>Community</span><strong>${escapeHtml(template.religion)}</strong></div>
      <div class="design-fact"><span>Opening</span><strong>${escapeHtml(template.openingType.split(" + ")[0])}</strong></div>
    </div>
    <div class="palette-row" aria-label="Template colour palette">${p.slice(0,4).map((color) => `<span class="palette-swatch" title="${color}" style="--swatch:${color}"><i class="sr-only">${color}</i></span>`).join("")}</div>
    <div class="cultural-note"><strong>Research note.</strong> ${escapeHtml(template.research)}</div>
    <div class="sequence-list"><span class="sequence-label">OPENING CHOREOGRAPHY</span><ol>${beats}</ol></div>
    <div class="prototype-note">Art direction is a reviewed starting point, not a cultural authenticity claim. The collection specs identify community review still required before launch.</div>
    ${state.publicView ? `<div class="side-actions"><button class="button button-outline" type="button" data-action="copy-link">Copy invitation link</button><button class="button button-ink" type="button" data-action="share-whatsapp">Share on WhatsApp</button></div>` : `<div class="side-actions"><button class="button button-ink" type="button" data-action="side-mode" data-mode="customize">Customize this design</button><button class="button button-outline" type="button" data-action="save-draft">Save a draft</button></div><div class="side-actions"><button class="button button-outline" type="button" data-action="publish-preview">Publish preview</button><button class="button button-outline" type="button" data-action="open-current-studio">My studio</button></div>`}
  </div>`;
}

function renderSidePanel(template) {
  const mode = state.sideMode === "customize" && !state.publicView ? "customize" : "notes";
  const body = mode === "customize" ? renderCustomizer(template, state.currentContent) : renderDesignNotes(template);
  return `<aside class="dialog-side" aria-label="Design information and personalization">
    <div class="side-panel">
      <div class="side-panel-tabs" role="group" aria-label="Invitation tools">
        <button class="side-tab${mode === "notes" ? " is-active" : ""}" type="button" aria-pressed="${mode === "notes"}" data-action="side-mode" data-mode="notes">Design notes</button>
        ${state.publicView ? `<button class="side-tab" type="button" data-action="copy-link">Share link</button>` : `<button class="side-tab${mode === "customize" ? " is-active" : ""}" type="button" aria-pressed="${mode === "customize"}" data-action="side-mode" data-mode="customize">Customize</button>`}
      </div>
      ${body}
    </div>
  </aside>`;
}

function renderDialog() {
  const template = state.currentTemplate;
  const content = state.currentContent;
  if (!template || !content) return;
  templateDialog.innerHTML = `<div class="dialog-scroll">
    <div class="dialog-topline">
      <div class="dialog-brand"><span class="dialog-brand-mark" aria-hidden="true">S</span><span>SAJJVA · ${escapeHtml(template.id)}</span></div>
      <div class="dialog-top-actions"><span class="dialog-mode-label"><span class="demo-indicator"></span>${state.publicView ? "Guest preview" : "Local interactive preview"}</span><button class="icon-button dialog-close" type="button" data-action="close-dialog" aria-label="Close invitation preview">×</button></div>
    </div>
    <div class="dialog-content">
      <div class="dialog-title-row"><div><p class="eyebrow"><span class="eyebrow-line"></span> ${escapeHtml(template.region.toUpperCase())} · ${escapeHtml(template.religion.toUpperCase())}</p><h2>${escapeHtml(template.name)}</h2></div><p>${escapeHtml(template.subregion)}<br>Every line, date and event below is a live preview.</p></div>
      <div class="dialog-layout"><section class="invitation-preview" aria-label="Interactive invitation preview">${buildStage(template)}${renderInvitationBody()}</section>${renderSidePanel(template)}</div>
    </div>
  </div>`;
  const preview = templateDialog.querySelector(".invitation-preview");
  if (preview) {
    const locale = defaultLocale();
    preview.setAttribute("lang", languageCodeFor(content.language));
    preview.setAttribute("dir", locale.dir);
  }
  templateDialog.querySelector(".dialog-scroll")?.scrollTo(0, 0);
  setStageState(state.stageState);
  updateCountdown();
}

function openTemplate(templateId, invitation = null, options = {}) {
  const template = TEMPLATE_BY_ID.get(templateId);
  if (!template) {
    showToast("That template is not in the collection.", true);
    return;
  }
  state.lastFocus = document.activeElement;
  state.currentTemplate = template;
  state.currentInvitation = invitation ? clone(invitation) : null;
  state.currentContent = invitation ? { ...newContent(template), ...clone(invitation.content || {}) } : newContent(template);
  state.sideMode = options.mode || "notes";
  state.publicView = Boolean(options.publicView);
  state.stageState = "closed";
  state.soundEnabled = false;
  state.mirrorIndex = -1;
  state.lanternLit = false;
  state.lanternTouched = false;
  state.geometryHighlighted = false;
  clearTimeout(state.stageTimer);
  clearInterval(state.countdownTimer);
  renderDialog();
  if (!templateDialog.open) templateDialog.showModal();
  document.body.classList.add("has-dialog");
  state.countdownTimer = window.setInterval(updateCountdown, 1000);
  window.setTimeout(() => templateDialog.querySelector(".dialog-close")?.focus(), 30);
}

function updatePreviewText() {
  if (!state.currentContent || !state.currentTemplate) return;
  const content = state.currentContent;
  const langCode = languageCodeFor(content.language);
  const locale = LOCALES[langCode] || LOCALES.en;
  const names = `${content.firstName || "Your name"} & ${content.secondName || "Your name"}`;
  templateDialog.querySelector("[data-stage]")?.classList.toggle("has-long-names", names.length > 26);
  templateDialog.querySelector(".invite-content")?.classList.toggle("has-long-names", names.length > 26);
  const selectors = {
    stageNames: names,
    closingNames: names,
    closingFamily: content.familyLine || locale.family,
    stageDate: `${formatDate(content.date, langCode)} · ${formatTime(content.time, langCode)}`,
    familyLine: content.familyLine || locale.family,
  };
  for (const [key, value] of Object.entries(selectors)) {
    const node = templateDialog.querySelector(`[data-preview="${key}"]`);
    if (node) node.textContent = value;
  }
  const first = templateDialog.querySelector('[data-preview="firstName"]');
  const second = templateDialog.querySelector('[data-preview="secondName"]');
  if (first) first.textContent = content.firstName || "Your name";
  if (second) second.textContent = content.secondName || "Your name";
  const dateNode = templateDialog.querySelector('[data-preview="date"]');
  const timeNode = templateDialog.querySelector('[data-preview="time"]');
  const venueNode = templateDialog.querySelector('[data-preview="venue"]');
  const addressNode = templateDialog.querySelector('[data-preview="address"]');
  const messageNode = templateDialog.querySelector('[data-preview="message"]');
  if (dateNode) dateNode.textContent = formatDate(content.date, langCode);
  if (timeNode) timeNode.textContent = formatTime(content.time, langCode);
  if (venueNode) venueNode.textContent = content.venue || locale.venue;
  if (addressNode) addressNode.textContent = [content.address, content.city].filter((part) => part && !/^Add the|^Your city$/i.test(part)).join(", ") || "Address to be added";
  if (messageNode) messageNode.textContent = content.message || state.currentTemplate.invitationMessage;
  updateCountdown();
}

function updateCountdown() {
  if (!state.currentContent) return;
  const content = state.currentContent;
  let target = NaN;
  if (content.date) target = new Date(`${content.date}T${content.time || "18:00"}`).getTime();
  const secondsLeft = Number.isFinite(target) ? Math.max(0, Math.floor((target - Date.now()) / 1000)) : null;
  const values = secondsLeft == null ? ["—", "—", "—", "—"] : [
    String(Math.floor(secondsLeft / 86400)).padStart(2, "0"),
    String(Math.floor((secondsLeft % 86400) / 3600)).padStart(2, "0"),
    String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0"),
    String(secondsLeft % 60).padStart(2, "0"),
  ];
  ["days", "hours", "minutes", "seconds"].forEach((unit, index) => {
    const element = templateDialog.querySelector(`[data-count="${unit}"]`);
    if (element) element.textContent = values[index];
  });
}

function updateContent(field, value) {
  if (!state.currentContent) return;
  if (field === "scheduleText") {
    state.currentContent.schedule = String(value).split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 8);
    const timeline = templateDialog.querySelector(".invite-timeline .timeline-list");
    if (timeline) timeline.outerHTML = renderSchedule(state.currentTemplate, state.currentContent, languageCodeFor(state.currentContent.language));
    return;
  }
  state.currentContent[field] = value;
  if (field === "showUrduWordmark") {
    const stage = templateDialog.querySelector("[data-stage]");
    const art = stage?.querySelector(".stage-art");
    const existing = art?.querySelector(".approved-urdu");
    if (value && art && !existing) {
      art.insertAdjacentHTML("beforeend", `<div class="approved-urdu" lang="ur" dir="rtl" aria-label="Typeset Urdu word for Nikah; have the text checked by a fluent Urdu reader before sharing">نکاح</div>`);
    } else if (!value) existing?.remove();
    return;
  }
  if (field === "language") {
    const currentMode = state.sideMode;
    renderDialog();
    state.sideMode = currentMode;
    templateDialog.querySelector("#edit-language")?.focus();
    return;
  }
  if (field === "message") {
    const count = templateDialog.querySelector("#message-count");
    if (count) count.textContent = String(value.length);
  }
  if (field === "story") {
    const storyContainer = templateDialog.querySelector("#couple-story-container");
    const storyCopy = storyContainer?.querySelector("#couple-story-copy");
    if (storyCopy && String(value || "").trim()) storyCopy.textContent = String(value).trim();
    else if (storyContainer) storyContainer.innerHTML = renderCoupleStory(state.currentContent, state.currentTemplate);
  }
  updatePreviewText();
}

function setStageState(nextState) {
  state.stageState = nextState;
  const stage = templateDialog.querySelector("[data-stage]");
  if (!stage) return;
  if (nextState === "open" && state.currentTemplate?.id === "MW07" && !state.lanternTouched) state.lanternLit = true;
  const hotspot = stage.querySelector(".scene-hotspot");
  if (hotspot) hotspot.disabled = nextState !== "open";
  stage.querySelectorAll("[data-motif-control]").forEach((control) => {
    control.setAttribute("tabindex", nextState === "open" ? "0" : "-1");
    control.setAttribute("aria-disabled", String(nextState !== "open"));
  });
  stage.classList.remove("is-playing", "is-open");
  stage.classList.toggle("lantern-lit", Boolean(state.lanternLit));
  stage.classList.toggle("geometry-highlighted", Boolean(state.geometryHighlighted));
  if (nextState === "playing") stage.classList.add("is-playing");
  if (nextState === "open") stage.classList.add("is-open");
  stage.querySelectorAll(".mirror-hotspot").forEach((control) => {
    control.setAttribute("aria-pressed", String(Number(control.dataset.index) === state.mirrorIndex));
  });
  stage.querySelector("[data-action='lantern-toggle']")?.setAttribute("aria-pressed", String(state.lanternLit));
  const sceneButton = stage.querySelector(".scene-hotspot");
  if (sceneButton?.dataset.action === "geometry-toggle") sceneButton.setAttribute("aria-pressed", String(state.geometryHighlighted));
  if (sceneButton?.dataset.action === "mirror-cycle") sceneButton.setAttribute("aria-pressed", String(state.mirrorIndex >= 0));
  const primary = stage.querySelector('[data-action="stage-primary"]');
  const secondary = stage.querySelector('[data-action="skip-stage"]');
  const continueAction = stage.querySelector('[data-action="continue-invitation"]');
  if (continueAction) continueAction.hidden = nextState !== "open";
  if (nextState === "closed") {
    if (primary) { primary.textContent = "Tap to open"; primary.disabled = false; }
    if (secondary) { secondary.hidden = false; secondary.textContent = "Skip intro"; }
  } else if (nextState === "playing") {
    if (primary) { primary.textContent = "Skip opening"; primary.disabled = false; }
    if (secondary) secondary.hidden = true;
  } else {
    if (primary) { primary.textContent = "Replay opening"; primary.disabled = false; }
    if (secondary) secondary.hidden = true;
  }
}

function playSequence() {
  if (state.stageState === "playing") {
    skipSequence();
    return;
  }
  clearTimeout(state.stageTimer);
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    setStageState("open");
    return;
  }
  setStageState("closed");
  requestAnimationFrame(() => {
    setStageState("playing");
    if (state.soundEnabled) playChime();
    const duration = 9000;
    state.stageTimer = window.setTimeout(() => setStageState("open"), duration);
  });
}

function skipSequence() {
  clearTimeout(state.stageTimer);
  setStageState("open");
}

function playChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const now = context.currentTime;
    [659.25, 783.99, 987.77].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now + index * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.045, now + index * 0.13 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.13 + 0.42);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now + index * 0.13);
      oscillator.stop(now + index * 0.13 + 0.45);
    });
    window.setTimeout(() => context.close(), 1000);
  } catch (error) {
    console.info("Optional preview sound is unavailable", error);
  }
}

function currentStoreInvite() {
  return readStore().invitations.find((invitation) => invitation.id === state.currentInvitation?.id) || null;
}

function ensureSavedInvitation() {
  if (!state.currentTemplate || !state.currentContent) return null;
  const store = readStore();
  let invitation = state.currentInvitation ? store.invitations.find((entry) => entry.id === state.currentInvitation.id) : null;
  if (!invitation) {
    invitation = {
      id: makeId(),
      templateId: state.currentTemplate.id,
      templateVersion: 1,
      customerId: "local-demo-customer",
      status: "draft",
      slug: "",
      content: clone(state.currentContent),
      language: languageCodeFor(state.currentContent.language),
      rsvps: [],
      views: 0,
      createdAt: new Date().toISOString(),
      publishedAt: null,
    };
    store.invitations.unshift(invitation);
  } else {
    invitation.content = clone(state.currentContent);
    invitation.language = languageCodeFor(state.currentContent.language);
    invitation.templateId = state.currentTemplate.id;
  }
  invitation.slug = invitation.slug || `${slugify(`${state.currentContent.firstName}-${state.currentContent.secondName}`)}-${state.currentTemplate.id.toLowerCase()}`;
  state.currentInvitation = clone(invitation);
  writeStore(store);
  return invitation;
}

function saveDraft() {
  const invitation = ensureSavedInvitation();
  if (!invitation) return;
  invitation.status = invitation.status === "published" ? "published" : "draft";
  const store = readStore();
  const index = store.invitations.findIndex((entry) => entry.id === invitation.id);
  if (index >= 0) store.invitations[index] = clone(invitation);
  else store.invitations.unshift(clone(invitation));
  writeStore(store);
  state.currentInvitation = clone(invitation);
  const status = templateDialog.querySelector("#save-status");
  if (status) status.textContent = "Draft saved on this device.";
  showToast("Draft saved in this browser.");
}

function publishPreview() {
  const photos = Array.isArray(state.currentContent?.gallery) ? state.currentContent.gallery : [];
  const descriptions = Array.isArray(state.currentContent?.galleryAltText) ? state.currentContent.galleryAltText : [];
  const missingDescription = photos.findIndex((_photo, index) => !String(descriptions[index] || "").trim());
  if (missingDescription >= 0) {
    state.sideMode = "customize";
    renderDialog();
    showToast("Add a short description for each gallery photo before publishing.", true);
    templateDialog.querySelector(`#photo-alt-${missingDescription}`)?.focus();
    return;
  }
  const invitation = ensureSavedInvitation();
  if (!invitation) return;
  invitation.status = "published";
  invitation.publishedAt = new Date().toISOString();
  const store = readStore();
  const index = store.invitations.findIndex((entry) => entry.id === invitation.id);
  if (index >= 0) store.invitations[index] = clone(invitation);
  else store.invitations.unshift(clone(invitation));
  writeStore(store);
  state.currentInvitation = clone(invitation);
  showToast("Preview published on this device. It is not live on sajjva.in.");
  state.sideMode = "notes";
  renderDialog();
}

function getInvitationLink() {
  const invitation = ensureSavedInvitation();
  if (!invitation) return "";
  const store = readStore();
  const index = store.invitations.findIndex((entry) => entry.id === invitation.id);
  if (index >= 0) store.invitations[index] = clone(invitation);
  writeStore(store);
  return `${window.location.origin}${window.location.pathname}${window.location.search}#/i/${encodeURIComponent(invitation.slug)}`;
}

async function copyText(text) {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.append(textarea);
      textarea.select();
      const success = document.execCommand("copy");
      textarea.remove();
      return success;
    } catch {
      return false;
    }
  }
}

function shareWhatsApp() {
  const link = getInvitationLink();
  if (!link) return;
  const content = state.currentContent;
  const message = `You're warmly invited to ${content.firstName} & ${content.secondName}'s celebration. ${link}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

function openDirections() {
  const content = state.currentContent;
  const query = [content.venue, content.address, content.city].filter((part) => part && !/^Your venue|^Add the|^Your city/i.test(part)).join(", ");
  if (!query) {
    showToast("Add a venue or address to see directions.", true);
    return;
  }
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

function downloadCalendar() {
  const content = state.currentContent;
  const invitation = ensureSavedInvitation();
  const date = content.date || "2027-02-14";
  const time = (content.time || "18:00").replace(":", "") + "00";
  const [year, month, day] = date.split("-");
  const start = `${year}${month}${day}T${time}`;
  const title = `${content.firstName} & ${content.secondName} · SAJJVA celebration`;
  const location = [content.venue, content.address, content.city].filter(Boolean).join(", ");
  const escapeIcs = (value) => String(value || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SAJJVA//Invitation Preview//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${invitation?.id || makeId()}@sajjva.demo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`, `DTSTART:${start}`, `SUMMARY:${escapeIcs(title)}`, `LOCATION:${escapeIcs(location)}`, `DESCRIPTION:${escapeIcs(content.message)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  downloadBlob(new Blob([ics], { type: "text/calendar;charset=utf-8" }), `sajjva-${slugify(content.firstName)}-invitation.ics`);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function downloadPreview() {
  const template = state.currentTemplate;
  const content = state.currentContent;
  const [primary, secondary, accent, paper] = template.palette;
  const first = escapeXml(content.firstName || "Your name");
  const second = escapeXml(content.secondName || "Your name");
  const title = escapeXml(template.name);
  const date = escapeXml(formatDate(content.date, languageCodeFor(content.language)));
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${primary}"/><stop offset="1" stop-color="${secondary}"/></linearGradient><pattern id="p" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 12H48M0 36H48" stroke="${accent}" stroke-width="1" opacity=".24"/><path d="M12 0V48M36 0V48" stroke="${paper}" stroke-width="1" opacity=".13"/></pattern></defs><rect width="1200" height="630" fill="url(#bg)"/><rect width="1200" height="630" fill="url(#p)"/><path d="M345 565V260Q345 95 600 95t255 165v305" fill="none" stroke="${accent}" stroke-width="2" opacity=".72"/><path d="M386 565V269Q386 142 600 142t214 127v296" fill="none" stroke="${paper}" stroke-width="1" opacity=".35"/><circle cx="600" cy="288" r="110" fill="none" stroke="${accent}" stroke-width="1" opacity=".5"/><path d="M600 199c-70 70-70 112 0 176 70-64 70-106 0-176z" fill="none" stroke="${paper}" stroke-width="2" opacity=".75"/><text x="600" y="72" fill="${paper}" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" letter-spacing="6">SAJJVA · ${escapeXml(template.id)}</text><text x="600" y="433" fill="${paper}" text-anchor="middle" font-family="Georgia,serif" font-size="48">${first} <tspan fill="${accent}" font-style="italic">&amp;</tspan> ${second}</text><text x="600" y="482" fill="${paper}" opacity=".82" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" letter-spacing="3">${escapeXml(template.occasion.toUpperCase())} · ${escapeXml(template.region.toUpperCase())}</text><text x="600" y="526" fill="${paper}" opacity=".76" text-anchor="middle" font-family="Arial,sans-serif" font-size="15">${date}</text><text x="600" y="585" fill="${paper}" opacity=".7" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-style="italic">${title}</text></svg>`;
  downloadBlob(new Blob([artwork], { type: "image/svg+xml;charset=utf-8" }), `sajjva-${slugify(content.firstName)}-preview.svg`);
  showToast("Invitation preview image downloaded as SVG.");
}

/* Compact QR generator for the short links used in this local prototype.
   Model 2, byte mode, error-correction level L, versions 1–5. No network call. */
function qrMultiply(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function qrDivisor(degree) {
  const result = Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = qrMultiply(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = qrMultiply(root, 2);
  }
  return result;
}

function qrRemainder(data, divisor) {
  const result = Array(divisor.length).fill(0);
  for (const value of data) {
    const factor = value ^ result[0];
    result.shift();
    result.push(0);
    for (let i = 0; i < result.length; i++) result[i] ^= qrMultiply(divisor[i], factor);
  }
  return result;
}

function qrAppendBits(bits, value, count) {
  for (let i = count - 1; i >= 0; i--) bits.push((value >>> i) & 1);
}

function qrEncode(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const versions = [
    { version: 1, total: 26, data: 19 },
    { version: 2, total: 44, data: 34 },
    { version: 3, total: 70, data: 55 },
    { version: 4, total: 100, data: 80 },
    { version: 5, total: 134, data: 108 },
  ];
  const spec = versions.find((item) => 4 + 8 + bytes.length * 8 <= item.data * 8);
  if (!spec) throw new Error("This URL is too long for the local QR generator. Use a shorter invitation URL.");
  const bits = [];
  qrAppendBits(bits, 0b0100, 4);
  qrAppendBits(bits, bytes.length, 8);
  bytes.forEach((byte) => qrAppendBits(bits, byte, 8));
  const capacity = spec.data * 8;
  for (let i = 0; i < Math.min(4, capacity - bits.length); i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((sum, bit) => (sum << 1) | bit, 0));
  for (let pad = 0xec; data.length < spec.data; pad ^= 0xec ^ 0x11) data.push(pad);
  const ecc = qrRemainder(data, qrDivisor(spec.total - spec.data));
  const codewords = data.concat(ecc);
  const size = spec.version * 4 + 17;
  const matrix = Array.from({ length: size }, () => Array(size).fill(null));
  const set = (x, y, dark) => { if (x >= 0 && y >= 0 && x < size && y < size) matrix[y][x] = Boolean(dark); };

  const finder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const distance = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, distance !== 2 && distance !== 4);
    }
  };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const alignments = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30] }[spec.version];
  for (const cy of alignments) for (const cx of alignments) {
    if (matrix[cy][cx] !== null) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, dist !== 1);
    }
  }

  const mask = 0;
  const dataBits = (0b01 << 3) | mask; // level L
  let rem = dataBits;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const format = ((dataBits << 10) | rem) ^ 0x5412;
  const bitAt = (i) => ((format >>> i) & 1) !== 0;
  for (let i = 0; i <= 5; i++) set(8, i, bitAt(i));
  set(8, 7, bitAt(6)); set(8, 8, bitAt(7)); set(7, 8, bitAt(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bitAt(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bitAt(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bitAt(i));
  set(8, size - 8, true);

  const allBits = [];
  codewords.forEach((byte) => qrAppendBits(allBits, byte, 8));
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        if (matrix[y][x] !== null) continue;
        let dark = (allBits[bitIndex] || 0) === 1;
        bitIndex++;
        if ((x + y) % 2 === 0) dark = !dark;
        matrix[y][x] = dark;
      }
    }
  }
  return matrix;
}

function qrSvg(text) {
  const matrix = qrEncode(text);
  const size = matrix.length;
  const quiet = 4;
  let path = "";
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) path += `M${x + quiet},${y + quiet}h1v1h-1z`;
  }));
  const full = size + quiet * 2;
  return `<svg viewBox="0 0 ${full} ${full}" role="img" aria-label="QR code for this invitation link" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect width="${full}" height="${full}" fill="#fff"/><path d="${path}" fill="#172e25"/></svg>`;
}

function toggleQr() {
  const container = templateDialog.querySelector("#qr-code-container");
  if (!container) return;
  if (!container.hidden) {
    container.hidden = true;
    return;
  }
  const link = getInvitationLink();
  try {
    container.innerHTML = `<div class="qr-card"><div class="qr-copy"><strong>Scan to open this invitation</strong><span>This QR is generated in your browser; no invitation link is sent to a QR service.</span></div>${qrSvg(link)}<button class="share-action" type="button" data-action="download-qr">Download QR as SVG</button></div>`;
    container.hidden = false;
  } catch (error) {
    showToast(error.message || "Could not create a QR code for this link.", true);
  }
}

function downloadQr() {
  const svg = templateDialog.querySelector("#qr-code-container svg");
  if (!svg) return;
  const cloneSvg = svg.cloneNode(true);
  cloneSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  downloadBlob(new Blob([new XMLSerializer().serializeToString(cloneSvg)], { type: "image/svg+xml;charset=utf-8" }), "sajjva-invitation-qr.svg");
}

async function compressImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Please choose a photo under 8 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL("image/jpeg", 0.76);
}

async function uploadImages(input) {
  if (!input.files?.length || !state.currentContent) return;
  const current = state.currentContent.gallery || [];
  const capacity = Math.max(0, 3 - current.length);
  const files = Array.from(input.files).slice(0, capacity);
  if (!capacity) {
    showToast("The gallery supports up to three photos.", true);
    input.value = "";
    return;
  }
  try {
    const positions = Array.isArray(state.currentContent.galleryPositions) ? [...state.currentContent.galleryPositions] : [];
    const altText = Array.isArray(state.currentContent.galleryAltText) ? [...state.currentContent.galleryAltText] : [];
    for (const file of files) {
      current.push(await compressImage(file));
      positions.push("center");
      altText.push("");
    }
    state.currentContent.gallery = current.slice(0, 3);
    state.currentContent.galleryPositions = positions.slice(0, 3);
    state.currentContent.galleryAltText = altText.slice(0, 3);
    const mode = state.sideMode;
    renderDialog();
    state.sideMode = mode;
    showToast(`${files.length} photo${files.length === 1 ? "" : "s"} added to the local preview.`);
  } catch (error) {
    showToast(error.message || "That photo could not be added.", true);
  } finally {
    input.value = "";
  }
}

function setGalleryAltText(index, value) {
  const gallery = state.currentContent?.gallery || [];
  if (!Number.isInteger(index) || index < 0 || index >= gallery.length) return;
  if (!Array.isArray(state.currentContent.galleryAltText)) state.currentContent.galleryAltText = [];
  while (state.currentContent.galleryAltText.length < gallery.length) state.currentContent.galleryAltText.push("");
  state.currentContent.galleryAltText[index] = String(value || "").slice(0, 120);
  const image = templateDialog.querySelectorAll(".invite-gallery img")[index];
  if (image) image.alt = state.currentContent.galleryAltText[index].trim();
}

function setGalleryPosition(index, value) {
  const gallery = state.currentContent?.gallery || [];
  if (!Number.isInteger(index) || index < 0 || index >= gallery.length) return;
  if (!Array.isArray(state.currentContent.galleryPositions)) state.currentContent.galleryPositions = [];
  while (state.currentContent.galleryPositions.length < gallery.length) state.currentContent.galleryPositions.push("center");
  const position = Object.prototype.hasOwnProperty.call(GALLERY_CROP_VALUES, value) ? value : "center";
  state.currentContent.galleryPositions[index] = position;
  const objectPosition = cropPosition(position);
  const previewImage = templateDialog.querySelectorAll(".invite-gallery img")[index];
  const thumbImage = templateDialog.querySelector(`[data-upload-index="${index}"] .upload-thumb-frame img`);
  if (previewImage) previewImage.style.objectPosition = objectPosition;
  if (thumbImage) thumbImage.style.objectPosition = objectPosition;
}

function submitRsvp(form) {
  const formData = new FormData(form);
  const guestName = String(formData.get("guestName") || "").trim();
  if (!guestName) {
    form.querySelector("[name=guestName]")?.focus();
    return;
  }
  const invitation = ensureSavedInvitation();
  if (!invitation) return;
  const response = {
    id: makeId(),
    invitationId: invitation.id,
    guestName,
    response: formData.get("response") === "no" ? "no" : "yes",
    guestCount: Math.max(1, Math.min(20, Number(formData.get("guestCount") || 1))),
    note: String(formData.get("note") || "").trim().slice(0, 240),
    createdAt: new Date().toISOString(),
  };
  const store = readStore();
  invitation.rsvps = [...(invitation.rsvps || []), response];
  const index = store.invitations.findIndex((entry) => entry.id === invitation.id);
  if (index >= 0) store.invitations[index] = clone(invitation);
  else store.invitations.unshift(clone(invitation));
  store.guestResponses.unshift(response);
  writeStore(store);
  state.currentInvitation = clone(invitation);
  const locale = defaultLocale();
  form.outerHTML = `<div class="rsvp-confirmation" role="status"><span aria-hidden="true">✦</span><strong>${escapeHtml(locale.thankYou)}</strong><small>Your response is stored in this browser's demo dashboard.</small></div>`;
  showToast("RSVP recorded in this browser.");
}

function renderStudio() {
  const store = readStore();
  const invitations = store.invitations;
  const totalViews = invitations.reduce((sum, invitation) => sum + (Number(invitation.views) || 0), 0);
  const allRsvps = invitations.flatMap((invitation) => (invitation.rsvps || []).map((rsvp) => ({ ...rsvp, invitation })));
  const yesGuests = allRsvps.filter((rsvp) => rsvp.response === "yes").reduce((sum, rsvp) => sum + (Number(rsvp.guestCount) || 1), 0);
  const pending = invitations.reduce((sum, invitation) => sum + Math.max(0, (Number(invitation.views) || 0) - (invitation.rsvps || []).length), 0);
  const tabContent = state.studioTab === "guests" ? renderGuestList(allRsvps) : renderInvitationList(invitations);
  landingView.hidden = true;
  studioView.hidden = false;
  studioFooter.hidden = true;
  document.querySelectorAll(".primary-nav a").forEach((link) => { link.setAttribute("aria-hidden", "true"); });
  const studioButton = document.querySelector('[data-action="open-studio"]');
  if (studioButton) { studioButton.dataset.action = "close-studio"; studioButton.textContent = "Back to atelier"; }
  const headerCta = document.querySelector('.header-actions a');
  if (headerCta) { headerCta.textContent = "Explore designs ↗"; headerCta.href = "#collection"; headerCta.onclick = () => closeStudioToCollection(); }
  studioView.innerHTML = `<div class="studio-shell">
    <div class="studio-top"><div><p class="eyebrow"><span class="eyebrow-line"></span> YOUR PRIVATE ATELIER</p><h1>My invitations.</h1><p>Draft, preview and manage your celebration pages. This local prototype stores information only in this browser.</p></div><div class="studio-top-actions"><span class="studio-demo-pill">Local demo</span><button class="button button-ink button-small" type="button" data-action="back-collection">+ Start a new invitation</button></div></div>
    <div class="studio-stats"><div class="studio-stat"><span>My invitations</span><strong>${invitations.length}</strong><small>Draft and published</small></div><div class="studio-stat"><span>Invitation views</span><strong>${totalViews}</strong><small>Recorded in this browser</small></div><div class="studio-stat"><span>Confirmed guests</span><strong>${yesGuests}</strong><small>Across RSVP replies</small></div><div class="studio-stat"><span>Pending replies</span><strong>${pending}</strong><small>Approximate demo count</small></div></div>
    <div class="studio-tabs" role="tablist" aria-label="Studio sections"><button class="studio-tab${state.studioTab === "invitations" ? " is-active" : ""}" type="button" role="tab" aria-selected="${state.studioTab === "invitations"}" data-action="studio-tab" data-tab="invitations">My invitations</button><button class="studio-tab${state.studioTab === "guests" ? " is-active" : ""}" type="button" role="tab" aria-selected="${state.studioTab === "guests"}" data-action="studio-tab" data-tab="guests">Guest replies · ${allRsvps.length}</button></div>
    ${tabContent}
    <div class="studio-footnote"><strong>Prototype boundary:</strong> edits, invitation links, views and RSVP replies are browser-local. Public invitations, account access, real analytics, guest exports with personal data, secure publishing, payments and server-side sharing are not connected in this preview.</div>
  </div>`;
}

function renderInvitationList(invitations) {
  if (!invitations.length) {
    return `<div class="studio-empty"><span class="empty-seal" aria-hidden="true">✦</span><h3>Your first story starts here.</h3><p>Choose one of the four fully interactive flagship designs, or explore all 60 art directions.</p><button class="button button-ink" type="button" data-action="back-collection">Explore the collection</button></div>`;
  }
  const rows = invitations.map((invitation) => {
    const template = TEMPLATE_BY_ID.get(invitation.templateId);
    if (!template) return "";
    const first = invitation.content?.firstName || "Your name";
    const second = invitation.content?.secondName || "Your name";
    const date = formatDate(invitation.content?.date, languageCodeFor(invitation.language || "en"));
    const status = invitation.status === "published" ? "published" : "draft";
    return `<article class="studio-invitation" data-invitation-id="${escapeHtml(invitation.id)}">
      <div class="studio-thumb" style="--thumb-bg:${template.palette[0]}">${artworkFor(template, true, `studio-${invitation.id}`)}</div>
      <div class="studio-invitation-main"><div class="studio-invitation-meta"><span class="status-pill ${status}">${status}</span><span class="card-tag">${escapeHtml(template.id)}</span><span class="card-tag">${escapeHtml(template.occasion)}</span></div><h3>${escapeHtml(first)} &amp; ${escapeHtml(second)}</h3><p>${escapeHtml(template.name)} · ${escapeHtml(date)} · ${(invitation.rsvps || []).length} RSVP${(invitation.rsvps || []).length === 1 ? "" : "s"}</p></div>
      <div class="studio-invitation-actions"><button class="studio-action" type="button" data-action="studio-preview" data-id="${escapeHtml(invitation.id)}">Preview</button><button class="studio-action" type="button" data-action="studio-edit" data-id="${escapeHtml(invitation.id)}">Edit</button><button class="studio-action" type="button" data-action="studio-duplicate" data-id="${escapeHtml(invitation.id)}">Duplicate</button><button class="studio-action" type="button" data-action="studio-copy-link" data-id="${escapeHtml(invitation.id)}">Copy URL</button><button class="studio-action danger" type="button" data-action="studio-delete" data-id="${escapeHtml(invitation.id)}">Delete</button></div>
    </article>`;
  }).join("");
  return `<div class="studio-toolbar"><div><h2>All invitations</h2><p>Choose an invitation to preview, edit or share.</p></div><button class="button button-outline button-small" type="button" data-action="export-rsvps">Export guest replies</button></div><div class="studio-list">${rows}</div>`;
}

function renderGuestList(responses) {
  if (!responses.length) return `<div class="studio-toolbar"><div><h2>Guest replies</h2><p>Responses appear here after someone submits an RSVP in this browser preview.</p></div><button class="button button-outline button-small" type="button" data-action="export-rsvps">Export CSV</button></div><div class="guest-table-wrap"><div class="guest-empty">No replies yet. Open an invitation preview and send a test RSVP.</div></div>`;
  const rows = responses.map((rsvp) => {
    const template = TEMPLATE_BY_ID.get(rsvp.invitation?.templateId);
    const name = `${rsvp.invitation?.content?.firstName || ""} & ${rsvp.invitation?.content?.secondName || ""}`.trim();
    return `<tr><td>${escapeHtml(rsvp.guestName)}</td><td class="${rsvp.response === "yes" ? "rsvp-status-yes" : "rsvp-status-no"}">${rsvp.response === "yes" ? "Attending" : "Unable"}</td><td>${Number(rsvp.guestCount) || 1}</td><td>${escapeHtml(name)}</td><td>${escapeHtml(template?.id || "—")}</td><td>${escapeHtml(rsvp.note || "—")}</td></tr>`;
  }).join("");
  return `<div class="studio-toolbar"><div><h2>Guest replies</h2><p>${responses.length} response${responses.length === 1 ? "" : "s"} · export stays on this device.</p></div><button class="button button-outline button-small" type="button" data-action="export-rsvps">Export CSV</button></div><div class="guest-table-wrap"><table class="guest-table"><thead><tr><th>Guest</th><th>Response</th><th>Count</th><th>Invitation</th><th>Template</th><th>Note</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function openStudio() {
  renderStudio();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeStudioToCollection() {
  studioView.hidden = true;
  landingView.hidden = false;
  studioFooter.hidden = false;
  document.querySelectorAll(".primary-nav a").forEach((link) => link.removeAttribute("aria-hidden"));
  const studioButton = document.querySelector('[data-action="close-studio"]');
  if (studioButton) { studioButton.dataset.action = "open-studio"; studioButton.textContent = "My studio"; }
  const headerCta = document.querySelector('.header-actions a');
  if (headerCta) { headerCta.textContent = "Explore designs ↗"; headerCta.href = "#collection"; headerCta.onclick = null; }
  window.setTimeout(() => document.querySelector("#collection")?.scrollIntoView({ behavior: "smooth" }), 30);
}

function duplicateInvitation(id) {
  const store = readStore();
  const original = store.invitations.find((invitation) => invitation.id === id);
  if (!original) return;
  const duplicate = clone(original);
  duplicate.id = makeId();
  duplicate.status = "draft";
  duplicate.slug = `${slugify(`${duplicate.content?.firstName}-${duplicate.content?.secondName}`)}-copy-${TEMPLATE_BY_ID.get(duplicate.templateId)?.id.toLowerCase() || "draft"}`;
  duplicate.rsvps = [];
  duplicate.views = 0;
  duplicate.createdAt = new Date().toISOString();
  duplicate.publishedAt = null;
  store.invitations.unshift(duplicate);
  writeStore(store);
  renderStudio();
  showToast("A new draft copy has been created.");
}

function deleteInvitation(id) {
  const store = readStore();
  const invitation = store.invitations.find((entry) => entry.id === id);
  if (!invitation) return;
  if (!window.confirm("Delete this local demo invitation and its RSVP replies?")) return;
  store.invitations = store.invitations.filter((entry) => entry.id !== id);
  store.guestResponses = store.guestResponses.filter((entry) => entry.invitationId !== id);
  writeStore(store);
  renderStudio();
  showToast("Invitation deleted from this browser.");
}

function studioLink(invitation) {
  const template = TEMPLATE_BY_ID.get(invitation.templateId);
  if (!template) return "";
  state.currentTemplate = template;
  state.currentInvitation = clone(invitation);
  state.currentContent = { ...newContent(template), ...clone(invitation.content || {}) };
  return getInvitationLink();
}

function exportCsv() {
  const store = readStore();
  const responses = store.guestResponses || [];
  if (!responses.length) {
    showToast("There are no RSVP replies to export yet.", true);
    return;
  }
  const rows = [["Guest name", "Response", "Guest count", "Note", "Invitation ID", "Created at"]];
  for (const response of responses) rows.push([response.guestName, response.response, response.guestCount, response.note, response.invitationId, response.createdAt]);
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  downloadBlob(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }), "sajjva-guest-replies.csv");
}

function handleRoute() {
  if (state.routeOpened) return;
  const match = window.location.hash.match(/^#\/i\/([^/?#]+)/);
  if (!match) return;
  const slug = decodeURIComponent(match[1]);
  const invitation = readStore().invitations.find((entry) => entry.slug === slug && entry.status === "published");
  if (!invitation) {
    showToast("This demo invitation is not available in this browser. Published links are local-only in this prototype.", true);
    return;
  }
  state.routeOpened = true;
  const store = readStore();
  const index = store.invitations.findIndex((entry) => entry.id === invitation.id);
  if (index >= 0) {
    store.invitations[index].views = (Number(store.invitations[index].views) || 0) + 1;
    writeStore(store);
  }
  openTemplate(invitation.templateId, { ...invitation, views: (invitation.views || 0) + 1 }, { publicView: true });
}

function closeDialog() {
  clearTimeout(state.stageTimer);
  clearInterval(state.countdownTimer);
  if (templateDialog.open) templateDialog.close();
}

templateDialog.addEventListener("close", () => {
  if (galleryViewer?.open) galleryViewer.close();
  document.body.classList.remove("has-dialog");
  clearTimeout(state.stageTimer);
  clearInterval(state.countdownTimer);
  if (state.lastFocus && typeof state.lastFocus.focus === "function") state.lastFocus.focus();
  state.currentTemplate = null;
  state.currentInvitation = null;
  state.currentContent = null;
  state.publicView = false;
});

function announceSceneDetail(message) {
  const note = templateDialog.querySelector("#scene-detail-note");
  if (!note) return;
  note.textContent = message;
  note.hidden = false;
}

function familyAuthoredNote(prefix) {
  const story = String(state.currentContent?.story || "").trim();
  return story ? `${prefix}: ${story}` : `${prefix}: Add a family-authored message in Customize; no Dhamma quotation or ritual text is prefilled.`;
}

function selectMirrorDetail(index) {
  const targets = [...templateDialog.querySelectorAll(".mirror-hotspot")];
  if (!targets.length) return;
  state.mirrorIndex = ((index % targets.length) + targets.length) % targets.length;
  targets.forEach((target, targetIndex) => {
    const selected = targetIndex === state.mirrorIndex;
    target.classList.toggle("is-selected", selected);
    target.setAttribute("aria-pressed", String(selected));
  });
  templateDialog.querySelector('.scene-hotspot[data-action="mirror-cycle"]')?.setAttribute("aria-pressed", "true");
  const labels = [
    "Detail 1 of 3 — an original double-ikat-inspired crossing; this is digital artwork, not an authentic textile reproduction.",
    "Detail 2 of 3 — a new warp-and-weft color junction; no living artisan's pattern is copied.",
    "Detail 3 of 3 — a border transition that leaves the invitation centre open; Patola is a place-specific living craft.",
  ];
  announceSceneDetail(labels[state.mirrorIndex]);
}

document.addEventListener("keydown", (event) => {
  const control = event.target.closest?.('[data-motif-control][role="button"]');
  if (!control || control.getAttribute("aria-disabled") === "true") return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    control.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  }
});

document.addEventListener("click", async (event) => {
  const filterPill = event.target.closest("[data-occasion]");
  if (filterPill && filterPill.classList.contains("filter-pill")) {
    state.filters.occasion = filterPill.dataset.occasion;
    renderCollection();
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (button.matches("[data-motif-control]") && (state.stageState !== "open" || button.getAttribute("aria-disabled") === "true")) return;
  if (action === "toggle-menu") {
    const nav = document.querySelector(".primary-nav");
    const open = nav.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  } else if (action === "open-studio") {
    openStudio();
  } else if (action === "close-studio") {
    closeStudioToCollection();
  } else if (action === "back-collection") {
    closeStudioToCollection();
  } else if (action === "open-template") {
    openTemplate(button.dataset.template);
  } else if (action === "customize-template") {
    openTemplate(button.dataset.template, null, { mode: "customize" });
  } else if (action === "close-dialog") {
    closeDialog();
  } else if (action === "continue-invitation") {
    const content = templateDialog.querySelector(".invite-content");
    const heading = content?.querySelector(".invite-names");
    const behavior = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    content?.scrollIntoView({ behavior, block: "start" });
    window.setTimeout(() => heading?.focus({ preventScroll: true }), behavior === "smooth" ? 350 : 0);
  } else if (action === "stage-primary") {
    if (state.stageState === "playing") skipSequence();
    else if (state.stageState === "open") playSequence();
    else playSequence();
  } else if (action === "replay-invitation") {
    const scroller = templateDialog.querySelector(".dialog-scroll");
    const primary = templateDialog.querySelector('[data-action="stage-primary"]');
    const behavior = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    scroller?.scrollTo({ top: 0, behavior });
    primary?.focus({ preventScroll: true });
    playSequence();
  } else if (action === "gallery-view") {
    openGalleryViewer(Number(button.dataset.index), button);
  } else if (action === "gallery-close") {
    if (galleryViewer?.open) galleryViewer.close();
  } else if (action === "gallery-previous") {
    moveGalleryViewer(-1);
  } else if (action === "gallery-next") {
    moveGalleryViewer(1);
  } else if (action === "skip-stage") {
    skipSequence();
  } else if (action === "scene-detail") {
    const detail = templateDialog.querySelector(".scene-detail");
    if (detail) {
      detail.hidden = !detail.hidden;
      button.setAttribute("aria-pressed", String(!detail.hidden));
    }
  } else if (action === "sakharpuda-note") {
    const selected = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(selected));
    if (selected) announceSceneDetail("This sugar-bowl illustration is decorative. Gift details and ceremony wording are family-selected; a ring exchange is optional.");
    else templateDialog.querySelector("#scene-detail-note").hidden = true;
  } else if (action === "mirror-detail") {
    selectMirrorDetail(Number(button.dataset.index) || 0);
  } else if (action === "mirror-cycle") {
    selectMirrorDetail(state.mirrorIndex + 1);
  } else if (action === "lotus-reveal") {
    const selected = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(selected));
    button.classList.toggle("is-selected", selected);
    if (selected) announceSceneDetail(familyAuthoredNote("Lotus note"));
    else templateDialog.querySelector("#scene-detail-note").hidden = true;
  } else if (action === "bodhi-note") {
    const selected = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(selected));
    button.classList.toggle("is-selected", selected);
    if (selected) announceSceneDetail(familyAuthoredNote(`Bodhi leaf ${Number(button.dataset.index) + 1}`));
    else templateDialog.querySelector("#scene-detail-note").hidden = true;
  } else if (action === "lantern-toggle") {
    state.lanternLit = !state.lanternLit;
    state.lanternTouched = true;
    templateDialog.querySelector("[data-stage]")?.classList.toggle("lantern-lit", state.lanternLit);
    button.setAttribute("aria-pressed", String(state.lanternLit));
    announceSceneDetail(state.lanternLit ? "Lantern illuminated. Religious wording and calligraphy are not generated; family-supplied text needs qualified proof." : "Lantern dimmed. The invitation remains readable without the lighting effect.");
  } else if (action === "geometry-toggle") {
    state.geometryHighlighted = !state.geometryHighlighted;
    templateDialog.querySelector("[data-stage]")?.classList.toggle("geometry-highlighted", state.geometryHighlighted);
    button.setAttribute("aria-pressed", String(state.geometryHighlighted));
    announceSceneDetail(state.geometryHighlighted ? "The original non-sacred geometric arch is highlighted." : "The geometric arch returns to its quieter lighting.");
  } else if (action === "toggle-story") {
    const story = templateDialog.querySelector("#couple-story-copy");
    if (story) {
      story.hidden = !story.hidden;
      button.setAttribute("aria-expanded", String(!story.hidden));
    }
  } else if (action === "toggle-sound") {
    state.soundEnabled = !state.soundEnabled;
    const current = state.stageState;
    renderDialog();
    if (current !== "closed") setStageState(current);
    templateDialog.querySelector('[data-action="toggle-sound"]')?.focus();
  } else if (action === "side-mode") {
    state.sideMode = button.dataset.mode || "notes";
    renderDialog();
    if (state.stageState !== "closed") setStageState(state.stageState);
    templateDialog.querySelector(`[data-action="side-mode"][data-mode="${state.sideMode}"]`)?.focus();
  } else if (action === "save-draft") {
    saveDraft();
  } else if (action === "publish-preview") {
    publishPreview();
  } else if (action === "open-current-studio") {
    closeDialog();
    window.setTimeout(openStudio, 20);
  } else if (action === "copy-link") {
    const link = getInvitationLink();
    if (await copyText(link)) showToast("Demo invitation URL copied.");
    else showToast("Copy failed; your browser may block clipboard access.", true);
  } else if (action === "share-whatsapp") {
    shareWhatsApp();
  } else if (action === "open-map") {
    openDirections();
  } else if (action === "download-ics") {
    downloadCalendar();
  } else if (action === "toggle-qr") {
    toggleQr();
  } else if (action === "download-qr") {
    downloadQr();
  } else if (action === "download-preview") {
    downloadPreview();
  } else if (action === "remove-upload") {
    const index = Number(button.dataset.index);
    state.currentContent.gallery.splice(index, 1);
    state.currentContent.galleryPositions?.splice(index, 1);
    state.currentContent.galleryAltText?.splice(index, 1);
    renderDialog();
  } else if (action === "move-upload") {
    const index = Number(button.dataset.index);
    const direction = button.dataset.direction === "up" ? -1 : 1;
    const nextIndex = index + direction;
    const gallery = state.currentContent.gallery || [];
    if (nextIndex < 0 || nextIndex >= gallery.length) return;
    const positions = Array.isArray(state.currentContent.galleryPositions) ? state.currentContent.galleryPositions : [];
    const altText = Array.isArray(state.currentContent.galleryAltText) ? state.currentContent.galleryAltText : [];
    while (positions.length < gallery.length) positions.push("center");
    while (altText.length < gallery.length) altText.push("");
    [gallery[index], gallery[nextIndex]] = [gallery[nextIndex], gallery[index]];
    [positions[index], positions[nextIndex]] = [positions[nextIndex], positions[index]];
    [altText[index], altText[nextIndex]] = [altText[nextIndex], altText[index]];
    state.currentContent.gallery = gallery;
    state.currentContent.galleryPositions = positions;
    state.currentContent.galleryAltText = altText;
    renderDialog();
    templateDialog.querySelector(`[data-upload-index="${nextIndex}"]`)?.focus();
  } else if (action === "reset-filters") {
    state.filters = { occasion: "all", region: "all", religion: "all", query: "" };
    document.querySelector("#region-filter").value = "all";
    document.querySelector("#religion-filter").value = "all";
    document.querySelector("#template-search").value = "";
    renderCollection();
  } else if (action === "studio-tab") {
    state.studioTab = button.dataset.tab || "invitations";
    renderStudio();
  } else if (action === "studio-preview" || action === "studio-edit") {
    const invitation = readStore().invitations.find((entry) => entry.id === button.dataset.id);
    if (invitation) openTemplate(invitation.templateId, invitation, { mode: action === "studio-edit" ? "customize" : "notes" });
  } else if (action === "studio-duplicate") {
    duplicateInvitation(button.dataset.id);
  } else if (action === "studio-delete") {
    deleteInvitation(button.dataset.id);
  } else if (action === "studio-copy-link") {
    const invitation = readStore().invitations.find((entry) => entry.id === button.dataset.id);
    if (!invitation) return;
    const link = studioLink(invitation);
    if (await copyText(link)) showToast("Demo invitation URL copied.");
    else showToast("Copy failed; your browser may block clipboard access.", true);
  } else if (action === "export-rsvps") {
    exportCsv();
  }
});

document.addEventListener("input", (event) => {
  if (event.target.matches("[data-upload-alt]")) {
    setGalleryAltText(Number(event.target.dataset.index), event.target.value);
  } else if (event.target.matches("[data-content-field]") && event.target.tagName !== "SELECT" && event.target.type !== "date" && event.target.type !== "time") {
    updateContent(event.target.dataset.contentField, event.target.type === "checkbox" ? event.target.checked : event.target.value);
  }
});

document.addEventListener("change", (event) => {
  if (event.target.id === "gallery-upload") {
    uploadImages(event.target);
  } else if (event.target.matches("[data-upload-position]")) {
    setGalleryPosition(Number(event.target.dataset.index), event.target.value);
  } else if (event.target.matches("[data-upload-alt]")) {
    setGalleryAltText(Number(event.target.dataset.index), event.target.value);
  } else if (event.target.matches("[data-content-field]")) {
    updateContent(event.target.dataset.contentField, event.target.type === "checkbox" ? event.target.checked : event.target.value);
  }
});

document.addEventListener("submit", (event) => {
  if (event.target.id === "rsvp-form") {
    event.preventDefault();
    submitRsvp(event.target);
  } else if (event.target.id === "customizer-form") {
    event.preventDefault();
  }
});

document.querySelectorAll(".primary-nav a").forEach((link) => link.addEventListener("click", () => {
  document.querySelector(".primary-nav")?.classList.remove("is-open");
  const menu = document.querySelector(".mobile-menu-toggle");
  if (menu) menu.setAttribute("aria-expanded", "false");
}));

document.querySelector("#template-search").addEventListener("input", (event) => {
  state.filters.query = event.target.value;
  const selectionStart = event.target.selectionStart;
  renderCollection();
  const input = document.querySelector("#template-search");
  input?.focus();
  if (input && selectionStart != null) input.setSelectionRange(selectionStart, selectionStart);
});

document.querySelector("#region-filter").addEventListener("change", (event) => {
  state.filters.region = event.target.value;
  renderCollection();
});
document.querySelector("#religion-filter").addEventListener("change", (event) => {
  state.filters.religion = event.target.value;
  renderCollection();
});

templateDialog.addEventListener("click", (event) => {
  if (event.target === templateDialog) closeDialog();
});

function init() {
  renderCollection();
  renderFlagshipStrip();
  handleRoute();
}

init();
