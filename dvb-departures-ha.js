const API = "https://webapi.vvo-online.de/dm"; // VVO departure monitor endpoint, CORS-enabled
const MOTS = ["Tram", "CityBus", "IntercityBus", "SuburbanRailway", "Train", "Cableway", "Ferry", "HailedSharedTaxi"]; // all modes of transport
const FADE_MS = 600; // row enter and leave animation duration, matches the flight card
const SBAHN_GREEN = "#008D36"; // S-Bahn badge colour
const BUS_VIOLET = "#6E2585"; // fallback colour for unlisted buses
const LINE_STYLES = {
  1: ["#E4002C", "#FFF", "rect"], 2: ["#EB5B2D", "#FFF", "rect"], 3: ["#E5005A", "#FFF", "rect"],
  4: ["#92C255", "#000", "rect"], 6: ["#FFDD00", "#000", "rect"], 7: ["#9E0234", "#FFF", "rect"],
  8: ["#229133", "#FFF", "rect"], 9: ["#C9061A", "#FFF", "rect"], 10: ["#F9B000", "#000", "rect"],
  11: ["#C2DDAF", "#000", "rect"], 12: ["#006B42", "#FFF", "rect"], 13: ["#FDC300", "#000", "rect"],
  20: ["#F9B000", "#000", "rect"],
  61: ["#0069B4", "#FFF", "circle"], 62: ["#008ACE", "#FFF", "circle"], 63: ["#224193", "#FFF", "circle"],
  64: ["#35A9E1", "#000", "circle"], 65: ["#1A70B8", "#FFF", "circle"], 66: ["#35A9E1", "#000", "circle"],
  166: ["#35A9E1", "#000", "circle"], 68: ["#008FBA", "#FFF", "circle"], 70: ["#C99D66", "#000", "circle"],
  72: ["#A4897A", "#000", "circle"], 73: ["#DBD186", "#000", "circle"], 74: ["#935E36", "#FFF", "circle"],
  76: ["#A4897A", "#000", "circle"], 77: ["#AD9F82", "#000", "circle"], 78: ["#A4897A", "#000", "circle"],
  79: ["#BCAE94", "#000", "circle"], 80: ["#683B0C", "#FFF", "circle"], 81: ["#935E36", "#FFF", "circle"],
  84: ["#BCAE94", "#000", "circle"], 85: ["#C99D66", "#000", "circle"], 86: ["#935E36", "#FFF", "circle"],
  87: ["#A4897A", "#000", "circle"], 88: ["#A4897A", "#000", "circle"], 89: ["#BCAE94", "#000", "circle"],
  90: ["#BCAE94", "#000", "circle"], 92: ["#BCAE94", "#000", "circle"],
}; // official DVB line colours as [background, text, shape]
const CSS = `
  :host { display: block; height: 100%; }
  ha-card { display: flex; flex-direction: column; height: var(--dd-height); overflow: hidden; }
  .tabs {
    display: flex; gap: 8px; padding: 12px 16px; overflow-x: auto; scrollbar-width: none; flex: none;
    touch-action: pan-x; overscroll-behavior-x: contain; cursor: grab; user-select: none;
    mask-image: linear-gradient(to right, transparent, #000 16px, #000 calc(100% - 16px), transparent);
  }
  .tabs:active { cursor: grabbing; }
  .tabs::-webkit-scrollbar { display: none; }
  .tab {
    flex: none; height: 32px; padding: 0 14px; border: none; border-radius: 16px; cursor: pointer;
    font: 500 14px var(--ha-font-family-body, Roboto, sans-serif); color: var(--primary-text-color);
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
    transition: background 0.2s ease, color 0.2s ease;
  }
  .tab.active { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .list { position: relative; flex: 1; overflow-y: auto; border-top: 1px solid var(--divider-color); }
  .status {
    position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 8px;
    color: var(--secondary-text-color); font-size: 14px;
  }
  .status[hidden] { display: none; }
  .status ha-icon { --mdc-icon-size: 20px; display: flex; }
  .row {
    display: flex; align-items: center; gap: calc(12px * var(--dd-scale)); height: calc(56px * var(--dd-scale)); padding: 0 16px;
    box-sizing: border-box; overflow: hidden;
    transition: opacity ${FADE_MS}ms ease, height ${FADE_MS}ms ease, filter 0.3s ease, background 0.3s ease;
  }
  .row + .row { border-top: 1px solid var(--divider-color); }
  .row.hidden { opacity: 0; height: 0; border-top-width: 0; }
  .row.leaving { pointer-events: none; }
  @media (prefers-reduced-motion: reduce) { .row { transition: none; } }
  .list.has-highlights .row:not(.highlight):not(.hidden) { opacity: 0.45; filter: saturate(0.2); }
  .row.highlight { background: color-mix(in srgb, var(--primary-color) 14%, transparent); }
  .row.highlight .dir { font-weight: 600; }
  .badge {
    flex: none; width: calc(36px * var(--dd-scale)); height: calc(36px * var(--dd-scale)); display: flex; align-items: center;
    justify-content: center; border-radius: calc(8px * var(--dd-scale));
    font: 700 calc(17px * var(--dd-scale))/1 var(--ha-font-family-body, Roboto, sans-serif);
  }
  .badge.circle { border-radius: 50%; }
  .badge.len-3 { font-size: calc(13px * var(--dd-scale)); }
  .badge.len-4 { font-size: calc(10px * var(--dd-scale)); }
  .info, .right { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .info { flex: 1; }
  .right { align-items: flex-end; flex: none; }
  .dir { font-size: calc(14px * var(--dd-scale)); font-weight: 500; color: var(--primary-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sub { font-size: calc(12px * var(--dd-scale)); color: var(--secondary-text-color); white-space: nowrap; }
  .mins { font-size: calc(16px * var(--dd-scale)); font-weight: 600; color: var(--primary-text-color); font-variant-numeric: tabular-nums; }
  .mins small { font-size: calc(11px * var(--dd-scale)); font-weight: 500; margin-left: 2px; color: var(--secondary-text-color); }
  .mins.now { color: var(--success-color, #43a047); }
  .delay { font-size: calc(12px * var(--dd-scale)); font-weight: 600; font-variant-numeric: tabular-nums; }
  .delay.late, .delay.cancelled { color: var(--error-color, #db4437); }
  .delay.early { color: var(--info-color, #039be5); }
  .delay.ontime { color: var(--success-color, #43a047); }
  .row.cancelled .dir, .row.cancelled .mins { text-decoration: line-through; color: var(--secondary-text-color); }
`; // card styles, themed via HA CSS variables

/** Runs a callback after the browser has painted the current frame. */
function afterPaint(fn) {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

/** Escapes text for safe use inside HTML markup and attributes. */
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

/** Normalises a line name for comparisons. */
function normLine(line) {
  return String(line ?? "").trim().toUpperCase().replace(/\s+/g, "");
}

/** Normalises a destination name for comparisons. */
function normDest(dest) {
  return String(dest ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/** Extracts epoch milliseconds from a VVO "/Date(…)/" string. */
function toMs(value) {
  const match = /Date\((-?\d+)/.exec(value || "");
  return match ? Number(match[1]) : null;
}

/** Resolves badge colours and shape for a line, falling back by mode of transport. */
function lineStyle(line, mot) {
  const key = normLine(line);
  if (LINE_STYLES[key]) return LINE_STYLES[key];
  if (mot === "SuburbanRailway" || /^S\d/.test(key)) return [SBAHN_GREEN, "#FFF", "circle"];
  if (/^RB\d/.test(key)) return ["#6B7280", "#FFF", "rect"];
  if (/^(RE|IC|EC|TL)\d/.test(key) || mot === "Train") return ["#EC0016", "#FFF", "rect"];
  if (mot === "Ferry") return ["#0080C8", "#FFF", "rect"];
  if (/Bus|Taxi/.test(mot || "") || /^\d{2,3}[A-Z]?$/.test(key)) return [BUS_VIOLET, "#FFF", "circle"];
  return ["#4B5563", "#FFF", "circle"];
}

/** Converts a raw VVO departure into the card's departure shape. */
function parseDeparture(raw) {
  const scheduled = toMs(raw.ScheduledTime);
  const real = toMs(raw.RealTime) ?? scheduled;
  return {
    key: `${raw.LineName}|${raw.Direction}|${scheduled}`,
    line: raw.LineName,
    direction: raw.Direction,
    mot: raw.Mot,
    platform: raw.Platform?.Name,
    scheduled,
    real,
    delay: Math.round((real - scheduled) / 60000),
    cancelled: raw.State === "Cancelled",
  };
}

class DvbDeparturesCard extends HTMLElement {
  /** Validates and stores the card config merged with defaults. */
  setConfig(config) {
    if (!Array.isArray(config.stops) || !config.stops.length || config.stops.some((s) => !s.id)) {
      throw new Error("stops must be a list of { id, name } entries");
    }
    this._config = { limit: 10, refresh: 30, scale: 1, ...config };
    this.style.setProperty("--dd-scale", Number(this._config.scale) || 1);
    const rows = Number(this._config.grid_options?.rows) || this.getGridOptions().rows;
    this.style.setProperty("--dd-height", `calc(${rows} * var(--row-height, 56px) + ${rows - 1} * var(--row-gap, 8px))`);
    this._index = Math.min(this._index ?? 0, config.stops.length - 1);
    if (this.shadowRoot) this._renderTabs();
  }

  /** Builds the card DOM once and starts polling while attached. */
  connectedCallback() {
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${CSS}</style><ha-card><div class="tabs" role="tablist"></div><div class="list"><div class="status" hidden></div></div></ha-card>`;
      this._tabs = root.querySelector(".tabs");
      this._list = root.querySelector(".list");
      this._status = root.querySelector(".status");
      this._renderTabs();
      this._enableTabScroll();
    }
    this._load();
    this._timer = setInterval(() => this._load(), this._config.refresh * 1000);
  }

  /** Stops polling when the card leaves the page. */
  disconnectedCallback() {
    clearInterval(this._timer);
  }

  /** Renders one tab per configured stop and wires up switching. */
  _renderTabs() {
    this._tabs.innerHTML = this._config.stops
      .map((s, i) => `<button class="tab${i === this._index ? " active" : ""}" role="tab" aria-selected="${i === this._index}" data-i="${i}">${esc(s.name || s.id)}</button>`)
      .join("");
    this._tabs.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => this._select(Number(tab.dataset.i))));
  }

  /** Lets the tab bar scroll sideways by mouse wheel and mouse drag; touch scrolls natively. */
  _enableTabScroll() {
    const bar = this._tabs;
    let pointer = null;
    let startX = 0;
    let startLeft = 0;
    let dragged = false;
    bar.addEventListener(
      "wheel",
      (e) => {
        if (bar.scrollWidth <= bar.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        bar.scrollLeft += e.deltaY;
        e.preventDefault();
      },
      { passive: false }
    );
    bar.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      pointer = e.pointerId;
      startX = e.clientX;
      startLeft = bar.scrollLeft;
      dragged = false;
    });
    bar.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pointer) return;
      const dx = e.clientX - startX;
      if (!dragged && Math.abs(dx) < 5) return;
      if (!dragged) bar.setPointerCapture(pointer);
      dragged = true;
      bar.scrollLeft = startLeft - dx;
    });
    const release = (e) => {
      if (e.pointerId === pointer) pointer = null;
    };
    bar.addEventListener("pointerup", release);
    bar.addEventListener("pointercancel", release);
    bar.addEventListener(
      "click",
      (e) => {
        if (!dragged) return;
        dragged = false;
        e.stopPropagation();
        e.preventDefault();
      },
      true
    );
  }

  /** Switches to another stop, clears its rows and loads fresh departures. */
  _select(index) {
    if (index === this._index) return;
    this._index = index;
    this._renderTabs();
    this._tabs.querySelector(".active").scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    this._list.querySelectorAll(".row").forEach((row) => row.remove());
    this._showStatus("mdi:timer-sand", "Loading departures");
    this._load();
  }

  /** Fetches departures for the active stop and ignores responses that arrive after a stop switch. */
  async _load() {
    const stop = this._config.stops[this._index];
    const request = (this._request = (this._request || 0) + 1);
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stopid: String(stop.id), limit: this._config.limit, mot: MOTS }),
      });
      const data = await res.json();
      if (request !== this._request) return;
      if (!res.ok || data.Status?.Code !== "Ok") throw new Error(data.Status?.Message || res.statusText);
      this._render(stop, (data.Departures || []).map(parseDeparture));
    } catch (err) {
      if (request !== this._request) return;
      if (!this._list.querySelector(".row:not(.leaving)")) this._showStatus("mdi:alert-circle-outline", "Couldn't load departures");
    }
  }

  /** Shows a centred status message with an icon, or hides it when no icon is given. */
  _showStatus(icon, text) {
    this._status.hidden = !icon;
    if (icon) this._status.innerHTML = `<ha-icon icon="${icon}"></ha-icon><span>${esc(text)}</span>`;
  }

  /** Returns the stop's highlighted lines, including every line that has directions configured. */
  _lines(stop) {
    return new Set([...(stop.lines || []), ...Object.keys(stop.directions || {})].map(normLine));
  }

  /** Returns true when a departure matches the stop's highlighted lines and destinations. */
  _isHighlighted(stop, dep, hasOtherLines) {
    const lines = this._lines(stop);
    const line = normLine(dep.line);
    if (!lines.has(line)) return false;
    const spec = stop.directions?.[dep.line] ?? stop.directions?.[line];
    if (spec != null) return [].concat(spec).map(normDest).includes(normDest(dep.direction));
    return hasOtherLines;
  }

  /** Updates rows in place, animating new departures in and departed ones out. */
  _render(stop, deps) {
    const lines = this._lines(stop);
    const hasOtherLines = deps.some((d) => !lines.has(normLine(d.line)));
    const highlighted = deps.map((d) => this._isHighlighted(stop, d, hasOtherLines));
    this._list.classList.toggle("has-highlights", highlighted.some(Boolean));
    this._showStatus(deps.length ? null : "mdi:bus-clock", "No departures");

    const existing = new Map();
    this._list.querySelectorAll(".row:not(.leaving)").forEach((row) => existing.set(row.dataset.key, row));
    const keys = new Set(deps.map((d) => d.key));
    for (const [key, row] of existing) {
      if (keys.has(key)) continue;
      row.classList.add("hidden", "leaving");
      setTimeout(() => row.remove(), FADE_MS);
    }

    let prev = null;
    deps.forEach((dep, i) => {
      let row = existing.get(dep.key);
      if (!row) {
        row = document.createElement("div");
        row.className = "row hidden";
        row.dataset.key = dep.key;
        afterPaint(() => row.classList.remove("hidden"));
      }
      const html = this._rowHtml(dep);
      if (row._html !== html) {
        row._html = html;
        row.innerHTML = html;
      }
      row.classList.toggle("highlight", highlighted[i]);
      row.classList.toggle("cancelled", dep.cancelled);
      const ref = prev ? prev.nextSibling : this._list.firstChild;
      if (ref !== row) this._list.insertBefore(row, ref);
      prev = row;
    });
  }

  /** Builds the inner markup of one departure row. */
  _rowHtml(dep) {
    const [bg, fg, shape] = lineStyle(dep.line, dep.mot);
    const lineText = String(dep.line ?? "");
    const mins = Math.max(0, Math.round((dep.real - Date.now()) / 60000));
    const time = new Date(dep.scheduled).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const sub = dep.platform ? `${time} · Platform ${dep.platform}` : time;
    const delay = dep.cancelled
      ? `<span class="delay cancelled">Cancelled</span>`
      : dep.delay > 0
        ? `<span class="delay late">+${dep.delay} min</span>`
        : dep.delay < 0
          ? `<span class="delay early">${dep.delay} min</span>`
          : `<span class="delay ontime">on time</span>`;
    return `
      <div class="badge ${shape} len-${Math.min(lineText.length || 1, 4)}" style="background:${bg};color:${fg}">${esc(lineText)}</div>
      <div class="info"><span class="dir">${esc(dep.direction)}</span><span class="sub">${esc(sub)}</span></div>
      <div class="right"><span class="mins${mins === 0 ? " now" : ""}">${mins === 0 ? "now" : `${mins}<small>min</small>`}</span>${delay}</div>`;
  }

  /** Returns the default card height in masonry rows. */
  getCardSize() {
    return 8;
  }

  /** Returns the default size in the sections grid. */
  getGridOptions() {
    return { columns: 12, rows: 8, min_rows: 4 };
  }

  /** Returns the starter config used when the card is added from the card picker. */
  static getStubConfig() {
    return { stops: [{ id: "33000028", name: "Hauptbahnhof" }] };
  }
}

customElements.define("dvb-departures-card", DvbDeparturesCard);
(window.customCards ??= []).push({ type: "dvb-departures-card", name: "DVB Departures Card", description: "Live departures for Dresden (DVB/VVO) stops." }); // lists the card in the dashboard card picker
