"use strict";

const exploreGet = (id) => document.getElementById(id);
const EXPLORE_PRICE_MIN = 10000;
const EXPLORE_PRICE_MAX = 5000000;
const EXPLORE_PAGE_SIZE = 25;
const exploreCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const exploreInteger = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const exploreSortKeys = ["city", "saleDate", "salePrice", "beds", "livingArea"];
const exploreFeatureKeys = ["garage", "basement", "fireplace"];
let exploreRecords = [];
let exploreCities = [];
let exploreYears = [];
let exploreLivingBounds = { min: 0, max: 0 };
let exploreState;
let exploreMap = null;
let exploreMarkers = new Map();

function exploreMedian(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function exploreEscape(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function exploreClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function exploreFeatureValue(value) {
  return value === 1 ? "yes" : value === 0 ? "no" : "unknown";
}

function exploreDefaultState() {
  return {
    city: "",
    year: "",
    beds: "",
    priceMin: EXPLORE_PRICE_MIN,
    priceMax: EXPLORE_PRICE_MAX,
    livingMin: exploreLivingBounds.min,
    livingMax: exploreLivingBounds.max,
    garage: "any",
    basement: "any",
    fireplace: "any",
    compareA: exploreCities[0] || "",
    compareB: exploreCities[1] || exploreCities[0] || "",
    sort: "saleDate",
    direction: "desc",
    page: 0
  };
}

function readExploreUrlState() {
  const params = new URLSearchParams(window.location.search);
  const defaults = exploreDefaultState();
  const city = params.get("explore_city");
  const year = params.get("explore_year");
  const beds = params.get("explore_beds");
  const urlNumber = (key) => {
    const value = params.get(key);
    return value === null || value === "" ? null : Number(value);
  };
  const priceMin = urlNumber("explore_price_min");
  const priceMax = urlNumber("explore_price_max");
  const livingMin = urlNumber("explore_living_min");
  const livingMax = urlNumber("explore_living_max");
  const compareA = params.get("explore_compare_a");
  const compareB = params.get("explore_compare_b");
  const sort = params.get("explore_sort");
  const direction = params.get("explore_direction");
  const page = Number(params.get("explore_page"));
  const selected = {
    ...defaults,
    city: exploreCities.includes(city) ? city : "",
    year: year === "unknown" || exploreYears.includes(Number(year)) ? year : "",
    beds: beds === "unknown" || exploreRecords.some((row) => row.beds !== null && String(row.beds) === beds) ? beds : "",
    priceMin: Number.isFinite(priceMin) ? exploreClamp(priceMin, EXPLORE_PRICE_MIN, EXPLORE_PRICE_MAX) : defaults.priceMin,
    priceMax: Number.isFinite(priceMax) ? exploreClamp(priceMax, EXPLORE_PRICE_MIN, EXPLORE_PRICE_MAX) : defaults.priceMax,
    livingMin: Number.isFinite(livingMin) ? exploreClamp(livingMin, exploreLivingBounds.min, exploreLivingBounds.max) : defaults.livingMin,
    livingMax: Number.isFinite(livingMax) ? exploreClamp(livingMax, exploreLivingBounds.min, exploreLivingBounds.max) : defaults.livingMax,
    garage: ["any", "yes", "no", "unknown"].includes(params.get("explore_garage")) ? params.get("explore_garage") : defaults.garage,
    basement: ["any", "yes", "no", "unknown"].includes(params.get("explore_basement")) ? params.get("explore_basement") : defaults.basement,
    fireplace: ["any", "yes", "no", "unknown"].includes(params.get("explore_fireplace")) ? params.get("explore_fireplace") : defaults.fireplace,
    compareA: exploreCities.includes(compareA) ? compareA : defaults.compareA,
    compareB: exploreCities.includes(compareB) ? compareB : defaults.compareB,
    sort: exploreSortKeys.includes(sort) ? sort : defaults.sort,
    direction: direction === "asc" || direction === "desc" ? direction : defaults.direction,
    page: Number.isInteger(page) && page >= 0 ? page : defaults.page
  };
  if (selected.priceMin > selected.priceMax) selected.priceMin = selected.priceMax;
  if (selected.livingMin > selected.livingMax) selected.livingMin = selected.livingMax;
  if (selected.compareA === selected.compareB && exploreCities.length > 1) {
    selected.compareB = exploreCities.find((cityName) => cityName !== selected.compareA) || selected.compareA;
  }
  return selected;
}

function saveExploreUrlState() {
  const url = new URL(window.location.href);
  const query = {
    explore_city: exploreState.city,
    explore_year: exploreState.year,
    explore_beds: exploreState.beds,
    explore_price_min: exploreState.priceMin,
    explore_price_max: exploreState.priceMax,
    explore_living_min: exploreState.livingMin,
    explore_living_max: exploreState.livingMax,
    explore_garage: exploreState.garage,
    explore_basement: exploreState.basement,
    explore_fireplace: exploreState.fireplace,
    explore_compare_a: exploreState.compareA,
    explore_compare_b: exploreState.compareB,
    explore_sort: exploreState.sort,
    explore_direction: exploreState.direction,
    explore_page: exploreState.page
  };
  Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  window.history.replaceState(window.history.state, "", url);
}

function fillExploreSelect(id, values, placeholder, format = String) {
  const select = exploreGet(id);
  select.replaceChildren();
  const first = document.createElement("option");
  first.value = "";
  first.textContent = placeholder;
  select.append(first);
  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = format(value);
    select.append(option);
  });
}

function fillFeatureSelect(id) {
  const select = exploreGet(id);
  select.replaceChildren();
  [["any", "Any"], ["yes", "Yes"], ["no", "No"], ["unknown", "Unknown"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
}

function syncExploreControls() {
  exploreGet("explore-city").value = exploreState.city;
  exploreGet("explore-year").value = exploreState.year;
  exploreGet("explore-beds").value = exploreState.beds;
  exploreGet("explore-price-min").value = String(exploreState.priceMin);
  exploreGet("explore-price-max").value = String(exploreState.priceMax);
  exploreGet("explore-garage").value = exploreState.garage;
  exploreGet("explore-basement").value = exploreState.basement;
  exploreGet("explore-fireplace").value = exploreState.fireplace;
  exploreGet("compare-city-a").value = exploreState.compareA;
  exploreGet("compare-city-b").value = exploreState.compareB;
  ["min", "max"].forEach((side) => {
    const value = exploreState[`living${side[0].toUpperCase()}${side.slice(1)}`];
    exploreGet(`living-${side}-range`).value = String(value);
    exploreGet(`living-${side}-number`).value = String(value);
  });
}

function filteredExploreRows() {
  const fullLivingRange = exploreState.livingMin <= exploreLivingBounds.min && exploreState.livingMax >= exploreLivingBounds.max;
  return exploreRecords.filter((row) => {
    if (!Number.isFinite(row.salePrice) || row.salePrice < exploreState.priceMin || row.salePrice > exploreState.priceMax) return false;
    if (exploreState.city && row.city !== exploreState.city) return false;
    if (exploreState.year === "unknown" && row.saleDate) return false;
    if (exploreState.year && exploreState.year !== "unknown" && (!row.saleDate || Number(row.saleDate.slice(0, 4)) !== Number(exploreState.year))) return false;
    if (exploreState.beds === "unknown" && row.beds !== null) return false;
    if (exploreState.beds && exploreState.beds !== "unknown" && row.beds !== Number(exploreState.beds)) return false;
    if (row.livingArea === null) {
      if (!fullLivingRange) return false;
    } else if (row.livingArea < exploreState.livingMin || row.livingArea > exploreState.livingMax) return false;
    for (const feature of exploreFeatureKeys) {
      const selected = exploreState[feature];
      if (selected !== "any" && exploreFeatureValue(row[`has${feature[0].toUpperCase()}${feature.slice(1)}`]) !== selected) return false;
    }
    return true;
  });
}

function updateMapSelection() {
  exploreMarkers.forEach((marker, city) => {
    marker.classList.toggle("selected", city === exploreState.city);
  });
  exploreGet("explore-map-legend").querySelectorAll("[data-map-city]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.mapCity === exploreState.city));
  });
}

function renderExploreKpis(rows) {
  const medianPrice = exploreMedian(rows.map((row) => row.salePrice).filter(Number.isFinite));
  exploreGet("explore-median").textContent = medianPrice === null ? "No matching sales" : exploreCurrency.format(medianPrice);
  exploreGet("explore-count").textContent = exploreInteger.format(rows.length);
}

function renderExploreYearChart(rows) {
  const svg = exploreGet("explore-year-chart");
  svg.replaceChildren();
  svg.setAttribute("viewBox", "0 0 860 280");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const groups = new Map();
  rows.forEach((row) => {
    const year = row.saleDate ? row.saleDate.slice(0, 4) : "Unknown";
    groups.set(year, (groups.get(year) || 0) + 1);
  });
  const entries = [...groups.entries()].sort(([a], [b]) => {
    if (a === "Unknown") return 1;
    if (b === "Unknown") return -1;
    return Number(a) - Number(b);
  });
  const title = exploreSvgNode("title", {}, "Matching sales by year");
  const description = exploreSvgNode("desc", {}, entries.length
    ? `Sales matching the active Explore filters, grouped by sale year. ${rows.length} matching sales across ${entries.length} year categories.`
    : "No sales match the active Explore filters.");
  svg.setAttribute("aria-label", description.textContent);
  svg.append(title, description);
  if (!entries.length) {
    svg.append(exploreSvgNode("text", { x: 24, y: 48, class: "label" }, "No matching sales for this selection."));
    return;
  }
  const width = 860, height = 280, left = 58, right = 18, top = 24, bottom = 48;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxCount = Math.max(...entries.map(([, count]) => count), 1);
  for (let tick = 0; tick <= 4; tick += 1) {
    const count = maxCount * tick / 4;
    const y = top + plotHeight * (1 - tick / 4);
    svg.append(
      exploreSvgNode("line", { x1: left, y1: y, x2: width - right, y2: y, class: "grid" }),
      exploreSvgNode("text", { x: left - 8, y: y + 4, "text-anchor": "end", class: "tick" }, exploreInteger.format(count))
    );
  }
  const slot = plotWidth / entries.length;
  entries.forEach(([year, count], index) => {
    const barWidth = Math.max(2, slot * .68);
    const barHeight = count / maxCount * plotHeight;
    const x = left + index * slot + (slot - barWidth) / 2;
    const y = top + plotHeight - barHeight;
    const bar = exploreSvgNode("rect", { x, y, width: barWidth, height: barHeight, rx: 3, fill: getComputedStyle(document.documentElement).getPropertyValue("--blue").trim() });
    bar.append(exploreSvgNode("title", {}, `${year}: ${exploreInteger.format(count)} matching sales`));
    svg.append(
      bar,
      exploreSvgNode("text", { x: x + barWidth / 2, y: Math.max(top + 10, y - 5), "text-anchor": "middle", class: "value" }, exploreInteger.format(count)),
      exploreSvgNode("text", { x: x + barWidth / 2, y: height - 23, "text-anchor": "middle", class: "tick" }, year)
    );
  });
  svg.append(exploreSvgNode("text", { x: left + plotWidth / 2, y: height - 5, "text-anchor": "middle", class: "tick" }, "Sale year"));
}

function renderEmptyMessage(rows) {
  const empty = exploreGet("explore-empty");
  empty.hidden = rows.length > 0;
  if (!rows.length) {
    empty.textContent = "No sales match these filters. Try widening the price or living-area range, choosing Any for a feature, or clearing the city selection.";
  }
}

function exploreSortValue(row, key) {
  if (key === "city") return row.city || "";
  if (key === "saleDate") return row.saleDate || "";
  return row[key];
}

function sortIcon(direction, active) {
  const path = active
    ? direction === "asc" ? "M8 17V5 M4 9l4-4 4 4" : "M8 5v12 M4 13l4 4 4-4"
    : "M5 8l3-3 3 3 M5 16l3 3 3-3";
  return `<svg class="sort-icon" viewBox="0 0 16 24" aria-hidden="true"><path d="${path}"></path></svg>`;
}

function renderExploreTable(rows) {
  const columns = [
    { key: "city", label: "City" },
    { key: "saleDate", label: "Sale date" },
    { key: "salePrice", label: "Sale price" },
    { key: "beds", label: "Bedrooms" },
    { key: "livingArea", label: "Living area" }
  ];
  const sorted = rows.slice().sort((left, right) => {
    const a = exploreSortValue(left, exploreState.sort);
    const b = exploreSortValue(right, exploreState.sort);
    if (a === null || a === undefined || a === "") return b === null || b === undefined || b === "" ? 0 : 1;
    if (b === null || b === undefined || b === "") return -1;
    const order = typeof a === "string" ? a.localeCompare(b) : a - b;
    return exploreState.direction === "asc" ? order : -order;
  });
  const pages = Math.max(1, Math.ceil(sorted.length / EXPLORE_PAGE_SIZE));
  exploreState.page = Math.min(exploreState.page, pages - 1);
  const visible = sorted.slice(exploreState.page * EXPLORE_PAGE_SIZE, (exploreState.page + 1) * EXPLORE_PAGE_SIZE);
  const head = columns.map((column) => {
    const active = exploreState.sort === column.key;
    const ariaSort = active ? (exploreState.direction === "asc" ? "ascending" : "descending") : "none";
    const nextDirection = active && exploreState.direction === "asc" ? "descending" : "ascending";
    return `<th scope="col" aria-sort="${ariaSort}"><button type="button" class="sort-button" data-sort="${column.key}" aria-label="Sort by ${column.label}, ${nextDirection}">${exploreEscape(column.label)}${sortIcon(exploreState.direction, active)}</button></th>`;
  }).join("");
  const body = visible.map((row) => `<tr><td>${exploreEscape(row.city)}</td><td>${exploreEscape(row.saleDate || "Unknown")}</td><td>${exploreCurrency.format(row.salePrice)}</td><td>${row.beds === null ? "Unknown" : exploreInteger.format(row.beds)}</td><td>${row.livingArea === null ? "Unknown" : exploreInteger.format(row.livingArea)}</td></tr>`).join("");
  exploreGet("explore-results-table").innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  exploreGet("explore-results-table").querySelectorAll("[data-sort]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.sort;
      exploreState.direction = exploreState.sort === key && exploreState.direction === "asc" ? "desc" : "asc";
      exploreState.sort = key;
      exploreState.page = 0;
      renderExplore();
    });
  });
  const start = sorted.length ? exploreState.page * EXPLORE_PAGE_SIZE + 1 : 0;
  const end = Math.min(sorted.length, (exploreState.page + 1) * EXPLORE_PAGE_SIZE);
  exploreGet("explore-pagination").innerHTML = `<span class="note">Showing ${exploreInteger.format(start)}–${exploreInteger.format(end)} of ${exploreInteger.format(sorted.length)} matching sales</span><div class="explore-actions"><button class="explore-button" type="button" id="explore-prev" ${exploreState.page === 0 ? "disabled" : ""}>Previous</button><button class="explore-button" type="button" id="explore-next" ${exploreState.page >= pages - 1 ? "disabled" : ""}>Next</button></div>`;
  exploreGet("explore-prev").addEventListener("click", () => { exploreState.page -= 1; renderExplore(); });
  exploreGet("explore-next").addEventListener("click", () => { exploreState.page += 1; renderExplore(); });
}

function renderComparison() {
  const cityStats = [exploreState.compareA, exploreState.compareB].map((city) => {
    const prices = exploreRecords
      .filter((row) => row.city === city && Number.isFinite(row.salePrice) && row.salePrice >= EXPLORE_PRICE_MIN && row.salePrice <= EXPLORE_PRICE_MAX)
      .map((row) => row.salePrice);
    return { city, count: prices.length, median: exploreMedian(prices) };
  });
  exploreGet("comparison-summary").innerHTML = cityStats.map((item) => `<div class="comparison-stat"><h4>${exploreEscape(item.city)}</h4><p>Median sale price: <strong>${item.median === null ? "No sales" : exploreCurrency.format(item.median)}</strong></p><p>Number of sales: <strong>${exploreInteger.format(item.count)}</strong></p></div>`).join("");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 860 205");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("aria-label", `Comparison of median sale price and number of sales: ${cityStats.map((item) => `${item.city}, median ${item.median === null ? "not available" : exploreCurrency.format(item.median)}, ${item.count} sales`).join("; ")}`);
  const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
  title.textContent = "Side-by-side city comparison";
  svg.append(title);
  const blue = getComputedStyle(document.documentElement).getPropertyValue("--blue").trim();
  const orange = getComputedStyle(document.documentElement).getPropertyValue("--orange").trim();
  const metrics = [
    { key: "median", title: "Median sale price", format: (value) => exploreCurrency.format(value), color: blue },
    { key: "count", title: "Number of sales", format: (value) => exploreInteger.format(value), color: orange }
  ];
  metrics.forEach((metric, panel) => {
    const x = panel * 430 + 8;
    const heading = document.createElementNS("http://www.w3.org/2000/svg", "text");
    heading.setAttribute("x", String(x + 190));
    heading.setAttribute("y", "20");
    heading.setAttribute("text-anchor", "middle");
    heading.setAttribute("class", "label");
    heading.textContent = metric.title;
    svg.append(heading);
    const values = cityStats.map((item) => item[metric.key] ?? 0);
    const max = Math.max(1, ...values);
    cityStats.forEach((item, index) => {
      const y = 62 + index * 64;
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", String(x + 100));
      label.setAttribute("y", String(y + 4));
      label.setAttribute("text-anchor", "end");
      label.setAttribute("class", "label");
      label.textContent = item.city.length > 15 ? `${item.city.slice(0, 14)}…` : item.city;
      const width = (item[metric.key] ?? 0) / max * 215;
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", String(x + 108));
      rect.setAttribute("y", String(y - 10));
      rect.setAttribute("width", String(width));
      rect.setAttribute("height", "18");
      rect.setAttribute("rx", "4");
      rect.setAttribute("fill", metric.color);
      const tip = document.createElementNS("http://www.w3.org/2000/svg", "title");
      tip.textContent = `${item.city}: ${item[metric.key] === null ? "No sales" : metric.format(item[metric.key])}`;
      rect.append(tip);
      const value = document.createElementNS("http://www.w3.org/2000/svg", "text");
      value.setAttribute("x", String(x + 114 + width));
      value.setAttribute("y", String(y + 4));
      value.setAttribute("class", "value");
      value.textContent = item[metric.key] === null ? "—" : metric.format(item[metric.key]);
      svg.append(label, rect, value);
    });
  });
  exploreGet("comparison-chart").replaceWith(svg);
  svg.id = "comparison-chart";
}

function renderExplore() {
  const rows = filteredExploreRows();
  renderExploreKpis(rows);
  renderExploreYearChart(rows);
  renderEmptyMessage(rows);
  renderExploreTable(rows);
  saveExploreUrlState();
  renderComparison();
  updateMapSelection();
}

function setLivingValue(side, value) {
  if (!Number.isFinite(value)) return;
  const normalized = Math.round(exploreClamp(value, exploreLivingBounds.min, exploreLivingBounds.max));
  if (side === "min") {
    exploreState.livingMin = normalized;
    if (normalized > exploreState.livingMax) exploreState.livingMax = normalized;
  } else {
    exploreState.livingMax = normalized;
    if (normalized < exploreState.livingMin) exploreState.livingMin = normalized;
  }
  exploreState.page = 0;
  syncExploreControls();
  renderExplore();
}

function updatePriceValue(side) {
  const id = side === "min" ? "explore-price-min" : "explore-price-max";
  const raw = exploreGet(id).value;
  if (raw !== "" && Number.isFinite(Number(raw))) {
    exploreState[side === "min" ? "priceMin" : "priceMax"] = exploreClamp(Number(raw), EXPLORE_PRICE_MIN, EXPLORE_PRICE_MAX);
  }
  if (exploreState.priceMin > exploreState.priceMax) {
    if (side === "min") exploreState.priceMax = exploreState.priceMin;
    else exploreState.priceMin = exploreState.priceMax;
  }
  exploreState.page = 0;
  syncExploreControls();
  renderExplore();
}

function exploreCoordinatesByCity() {
  return exploreCities.map((city) => {
    const cityRows = exploreRecords.filter((row) => row.city === city);
    return {
      city,
      count: cityRows.length,
      latitude: exploreMedian(cityRows.map((row) => row.latitude).filter(Number.isFinite)),
      longitude: exploreMedian(cityRows.map((row) => row.longitude).filter(Number.isFinite))
    };
  }).filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude));
}

function exploreSvgNode(name, attrs = {}, text = null) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  if (text !== null) node.textContent = text;
  return node;
}

function chooseExploreCity(city) {
  exploreState.city = city;
  exploreState.page = 0;
  syncExploreControls();
  renderExplore();
}

function initializeExploreMap() {
  exploreMap = exploreGet("explore-map");
  const locations = exploreCoordinatesByCity();
  exploreMap.replaceChildren();
  exploreMarkers.clear();
  exploreGet("explore-map-legend").replaceChildren();
  if (!locations.length) {
    exploreMap.append(exploreSvgNode("text", { x: 24, y: 40, class: "map-axis-text" }, "No city coordinates are available."));
    return;
  }
  const width = 640, height = 360, left = 54, right = 18, top = 20, bottom = 34;
  const minLongitude = Math.min(...locations.map((item) => item.longitude));
  const maxLongitude = Math.max(...locations.map((item) => item.longitude));
  const minLatitude = Math.min(...locations.map((item) => item.latitude));
  const maxLatitude = Math.max(...locations.map((item) => item.latitude));
  const longitudeSpan = Math.max(1, maxLongitude - minLongitude);
  const latitudeSpan = Math.max(1, maxLatitude - minLatitude);
  const plotLeft = left + 12, plotRight = width - right - 12, plotTop = top + 12, plotBottom = height - bottom - 12;
  const xFor = (longitude) => plotLeft + (longitude - minLongitude) / longitudeSpan * (plotRight - plotLeft);
  const yFor = (latitude) => plotTop + (maxLatitude - latitude) / latitudeSpan * (plotBottom - plotTop);
  exploreMap.append(
    exploreSvgNode("title", {}, "College-town cities by median latitude and longitude"),
    exploreSvgNode("desc", {}, "Click a numbered city marker or a city button below to filter the Explore results.")
  );
  exploreMap.append(exploreSvgNode("rect", { x: left, y: top, width: width - left - right, height: height - top - bottom, fill: "transparent" }));
  const longitudeTicks = [];
  for (let tick = Math.ceil(minLongitude / 10) * 10; tick <= maxLongitude; tick += 10) longitudeTicks.push(tick);
  longitudeTicks.forEach((longitude) => {
    const x = xFor(longitude);
    exploreMap.append(exploreSvgNode("line", { x1: x, y1: top, x2: x, y2: height - bottom, class: "map-grid-line" }));
    exploreMap.append(exploreSvgNode("text", { x, y: height - 12, "text-anchor": "middle", class: "map-axis-text" }, `${Math.abs(longitude)}°${longitude < 0 ? "W" : "E"}`));
  });
  const latitudeTicks = [];
  for (let tick = Math.ceil(minLatitude / 5) * 5; tick <= maxLatitude; tick += 5) latitudeTicks.push(tick);
  latitudeTicks.forEach((latitude) => {
    const y = yFor(latitude);
    exploreMap.append(exploreSvgNode("line", { x1: left, y1: y, x2: width - right, y2: y, class: "map-grid-line" }));
    exploreMap.append(exploreSvgNode("text", { x: left - 8, y: y + 3, "text-anchor": "end", class: "map-axis-text" }, `${latitude}°N`));
  });
  const placedMarkers = [];
  function findMarkerPosition(x, y) {
    const available = (point) => point.x >= plotLeft && point.x <= plotRight && point.y >= plotTop && point.y <= plotBottom
      && placedMarkers.every((placed) => Math.hypot(point.x - placed.x, point.y - placed.y) >= 18);
    const original = { x, y };
    if (available(original)) return original;
    for (let radius = 18; radius <= 54; radius += 6) {
      for (let step = 0; step < 24; step += 1) {
        const angle = step * Math.PI / 12;
        const candidate = { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius };
        if (available(candidate)) return candidate;
      }
    }
    return original;
  }
  locations.forEach((location, index) => {
    const x = xFor(location.longitude);
    const y = yFor(location.latitude);
    const position = findMarkerPosition(x, y);
    placedMarkers.push(position);
    if (Math.hypot(position.x - x, position.y - y) > 2) {
      exploreMap.append(exploreSvgNode("line", { x1: x, y1: y, x2: position.x, y2: position.y, class: "map-leader" }));
    }
    const group = exploreSvgNode("g", {
      class: "map-marker",
      tabindex: 0,
      role: "button",
      "aria-label": `Filter results to ${location.city}, ${exploreInteger.format(location.count)} sales`,
      "data-city": location.city
    });
    group.append(
      exploreSvgNode("title", {}, `${location.city} · ${exploreInteger.format(location.count)} sales`),
      exploreSvgNode("circle", { cx: position.x, cy: position.y, r: 8 }),
      exploreSvgNode("text", { x: position.x, y: position.y + 3, "text-anchor": "middle" }, index + 1)
    );
    group.addEventListener("click", () => chooseExploreCity(location.city));
    group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        chooseExploreCity(location.city);
      }
    });
    exploreMap.append(group);
    exploreMarkers.set(location.city, group);
    const cityButton = document.createElement("button");
    cityButton.type = "button";
    cityButton.className = "explore-button";
    cityButton.dataset.mapCity = location.city;
    cityButton.textContent = `${index + 1}. ${location.city} (${exploreInteger.format(location.count)})`;
    cityButton.addEventListener("click", () => chooseExploreCity(location.city));
    exploreGet("explore-map-legend").append(cityButton);
  });
}

function bindExploreControls() {
  ["city", "year", "beds", "garage", "basement", "fireplace"].forEach((key) => {
    const control = exploreGet(`explore-${key}`);
    control.addEventListener("change", () => {
      exploreState[key] = control.value;
      exploreState.page = 0;
      renderExplore();
    });
  });
  exploreGet("explore-price-min").addEventListener("change", () => updatePriceValue("min"));
  exploreGet("explore-price-max").addEventListener("change", () => updatePriceValue("max"));
  ["min", "max"].forEach((side) => {
    exploreGet(`living-${side}-range`).addEventListener("input", (event) => setLivingValue(side, Number(event.currentTarget.value)));
    exploreGet(`living-${side}-number`).addEventListener("change", (event) => setLivingValue(side, Number(event.currentTarget.value)));
  });
  exploreGet("compare-city-a").addEventListener("change", (event) => {
    exploreState.compareA = event.currentTarget.value;
    if (exploreState.compareA === exploreState.compareB) exploreState.compareB = exploreCities.find((city) => city !== exploreState.compareA) || exploreState.compareA;
    syncExploreControls();
    renderExplore();
  });
  exploreGet("compare-city-b").addEventListener("change", (event) => {
    exploreState.compareB = event.currentTarget.value;
    if (exploreState.compareA === exploreState.compareB) exploreState.compareA = exploreCities.find((city) => city !== exploreState.compareB) || exploreState.compareB;
    syncExploreControls();
    renderExplore();
  });
  exploreGet("explore-clear-city").addEventListener("click", () => {
    exploreState.city = "";
    exploreState.page = 0;
    syncExploreControls();
    renderExplore();
  });
  exploreGet("explore-reset").addEventListener("click", () => {
    exploreState = exploreDefaultState();
    syncExploreControls();
    renderExplore();
  });
  exploreGet("explore-copy-link").addEventListener("click", async () => {
    const status = exploreGet("explore-link-status");
    try {
      await navigator.clipboard.writeText(window.location.href);
      status.textContent = "Share link copied.";
    } catch (error) {
      status.textContent = `Could not copy the link. Copy the page URL from your browser address bar instead. (${error.message})`;
    }
  });
}

function initExplore(records, cities) {
  exploreRecords = records;
  exploreCities = cities.slice();
  exploreYears = [...new Set(records.map((row) => row.saleDate ? Number(row.saleDate.slice(0, 4)) : null).filter(Number.isFinite))].sort((a, b) => a - b);
  const livingValues = records.map((row) => row.livingArea).filter(Number.isFinite);
  exploreLivingBounds = livingValues.length
    ? { min: Math.floor(Math.min(...livingValues)), max: Math.ceil(Math.max(...livingValues)) }
    : { min: 0, max: 0 };
  ["min", "max"].forEach((side) => {
    const range = exploreGet(`living-${side}-range`);
    const number = exploreGet(`living-${side}-number`);
    [range, number].forEach((input) => {
      input.min = String(exploreLivingBounds.min);
      input.max = String(exploreLivingBounds.max);
    });
    range.step = "1";
  });
  fillExploreSelect("explore-city", exploreCities, "All cities");
  fillExploreSelect("explore-year", [...exploreYears, "unknown"], "All years", (value) => value === "unknown" ? "Unknown year" : String(value));
  fillExploreSelect("explore-beds", [...new Set(records.map((row) => row.beds).filter(Number.isFinite))].sort((a, b) => a - b).concat("unknown"), "Any bedrooms", (value) => value === "unknown" ? "Unknown" : String(value));
  fillExploreSelect("compare-city-a", exploreCities, "Choose a city");
  fillExploreSelect("compare-city-b", exploreCities, "Choose a city");
  exploreFeatureKeys.forEach((feature) => fillFeatureSelect(`explore-${feature}`));
  exploreState = readExploreUrlState();
  syncExploreControls();
  bindExploreControls();
  initializeExploreMap();
  renderExplore();
  const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
  if (colorScheme.addEventListener) colorScheme.addEventListener("change", () => renderExplore());
  else if (colorScheme.addListener) colorScheme.addListener(() => renderExplore());
}
