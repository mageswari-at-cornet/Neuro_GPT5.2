const themeToggle = document.getElementById("themeToggle");
const body = document.body;
const scenarioGroup = document.getElementById("scenarioGroup");
const scenarioPill = document.getElementById("scenarioPill");
const controlsPanel = document.getElementById("controlsPanel");
const warnings = document.getElementById("warnings");
const toast = document.getElementById("toast");
const mcToggle = document.getElementById("mcToggle");
const mcBody = document.getElementById("mcBody");

const baseline = {
  transferDelay: 25,
  doorToGroin: 45,
  ivtDelay: 5,
  bridgingIvt: 8,
  sbpTarget: 150
};

const collateralScore = 1.0;

const sliders = [
  "transferDelay",
  "doorToGroin",
  "ivtDelay",
  "bridgingIvt",
  "sbpTarget"
];

sliders.forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  const valueEl = document.getElementById(`${id}Val`);
  const update = () => {
    if (valueEl) valueEl.textContent = el.value;
    recalc();
  };
  el.addEventListener("input", update);
  update();
});

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const isDark = body.classList.contains("theme-dark");
    body.classList.toggle("theme-dark", !isDark);
    body.classList.toggle("theme-light", isDark);
    themeToggle.textContent = isDark ? "Light" : "Dark";
    themeToggle.setAttribute("aria-pressed", String(!isDark));
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toast.style.display = "none";
  }, 3200);
}

function updateScenarioControls(value) {
  const all = controlsPanel.querySelectorAll(".scenario-controls");
  all.forEach((el) => {
    el.classList.toggle("hidden", el.dataset.scenario !== value);
  });
  const labels = {
    routing: "Scenario: Patient Routing",
    bridging: "Scenario: Bridging Therapy",
    imaging: "Scenario: Imaging Pathway",
    tandem: "Scenario: Tandem Lesion",
    largecore: "Scenario: Large Core Stroke",
    wakeup: "Scenario: Wake-Up Stroke"
  };
  scenarioPill.textContent = labels[value] || "Scenario";
}

scenarioGroup.addEventListener("change", (e) => {
  if (e.target && e.target.name === "scenario") {
    updateScenarioControls(e.target.value);
    recalc();
  }
});

const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".image-panel");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    panels.forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});

const resetBtn = document.getElementById("resetBtn");
resetBtn.addEventListener("click", () => {
  sliders.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = baseline[id];
    const valueEl = document.getElementById(`${id}Val`);
    if (valueEl) valueEl.textContent = baseline[id];
  });
  recalc();
});

mcToggle.addEventListener("click", () => {
  const isOn = mcToggle.getAttribute("aria-pressed") === "true";
  mcToggle.setAttribute("aria-pressed", String(!isOn));
  mcToggle.textContent = isOn ? "Off" : "On";
  mcBody.classList.toggle("hidden", isOn);
});

function recalc() {
  const transferDelay = Number(document.getElementById("transferDelay")?.value || 25);
  const doorToGroin = Number(document.getElementById("doorToGroin")?.value || 45);
  const ivtDelay = Number(document.getElementById("ivtDelay")?.value || 5);
  const sbpTarget = Number(document.getElementById("sbpTarget")?.value || 150);

  const timeToReperfusion = 48 + transferDelay + doorToGroin + ivtDelay;
  const timeDelta = baseline.transferDelay + baseline.doorToGroin + baseline.ivtDelay - (transferDelay + doorToGroin + ivtDelay);

  const mrs = Math.max(22, Math.min(55, 41 + Math.round(timeDelta / 6)));
  const rep = Math.max(50, Math.min(80, 67 + Math.round(timeDelta / 10)));
  const sich = Math.max(4, Math.min(12, 7 + (sbpTarget > 180 ? 2 : 0)));
  const mortality = Math.max(10, Math.min(30, 20 - Math.round(timeDelta / 12)));
  const core = Math.max(60, Math.min(120, 85 - Math.round(timeDelta / 2)));
  const pen = Math.max(40, Math.min(110, 60 + Math.round(timeDelta / 2)));

  document.getElementById("mrsPrimary").textContent = `${mrs}%`;
  document.getElementById("mrsMetric").textContent = `${mrs}%`;
  document.getElementById("mrsTable").textContent = `${mrs}%`;

  document.getElementById("repMetric").textContent = `${rep}%`;
  document.getElementById("repTable").textContent = `${rep}%`;

  document.getElementById("sichMetric").textContent = `${sich}%`;
  document.getElementById("sichTable").textContent = `${sich}%`;

  document.getElementById("mortMetric").textContent = `${mortality}%`;
  document.getElementById("mortTable").textContent = `${mortality}%`;

  document.getElementById("coreMetric").textContent = `${core} cc`;
  document.getElementById("coreTable").textContent = `${core} cc`;

  document.getElementById("penMetric").textContent = `${pen} cc`;
  document.getElementById("timeMetric").textContent = `${timeToReperfusion} min`;

  document.getElementById("mrsDelta").textContent = `${mrs - 37 >= 0 ? "+" : ""}${mrs - 37}%`;
  document.getElementById("mrsMetricDelta").textContent = `${mrs - 37 >= 0 ? "+" : ""}${mrs - 37}%`;
  document.getElementById("mrsTableDelta").textContent = `${mrs - 37 >= 0 ? "+" : ""}${mrs - 37}%`;

  document.getElementById("actionSummary").textContent = `Transfer Delay ${transferDelay} min`;
  document.getElementById("mediatorSummary").textContent = `Time-to-Reperfusion ${timeDelta >= 0 ? "−" : "+"}${Math.abs(timeDelta)} min`;
  document.getElementById("outcomeSummary").textContent = `mRS 0–2 ${mrs - 37 >= 0 ? "+" : ""}${mrs - 37}%`;

  warnings.innerHTML = "";
  if (sbpTarget <= 110 && collateralScore <= 1.0) {
    warnings.innerHTML += `<div class="alert">Hypoperfusion warning: low SBP with poor collaterals.</div>`;
    showToast("Safety alert: Hypoperfusion risk detected.");
  }
  if (sbpTarget >= 185) {
    warnings.innerHTML += `<div class="alert">Hemorrhage warning: high SBP target.</div>`;
    showToast("Safety alert: Hemorrhage risk detected.");
  }
}

updateScenarioControls("routing");
recalc();
