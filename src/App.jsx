import { useEffect, useMemo, useRef, useState } from "react";

const baseline = {
  transferDelay: 25,
  doorToGroin: 45,
  ivtDelay: 5,
  bridgingIvt: 8,
  sbpTarget: 150,
};

const scenarioLabels = {
  routing: "Scenario: Patient Routing",
  bridging: "Scenario: Bridging Therapy",
  imaging: "Scenario: Imaging Pathway",
  tandem: "Scenario: Tandem Lesion",
  largecore: "Scenario: Large Core Stroke",
  wakeup: "Scenario: Wake-Up Stroke",
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export default function App() {
  const [uncertaintyMode, setUncertaintyMode] = useState(false);
  const [scenario, setScenario] = useState("routing");
  const [activeTab, setActiveTab] = useState("ctp");
  const [toast, setToast] = useState("");

  const [transferDelay, setTransferDelay] = useState(baseline.transferDelay);
  const [doorToGroin, setDoorToGroin] = useState(baseline.doorToGroin);
  const [ivtDelay, setIvtDelay] = useState(baseline.ivtDelay);
  const [bridgingIvt, setBridgingIvt] = useState(baseline.bridgingIvt);
  const [sbpTarget, setSbpTarget] = useState(baseline.sbpTarget);
  const familyRef = useRef(null);

  const collateralScore = 1.0;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!familyRef.current) return;
    const el = familyRef.current;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  const computed = useMemo(() => {
    const timeToReperfusion = 48 + transferDelay + doorToGroin + ivtDelay;
    const timeDelta =
      baseline.transferDelay + baseline.doorToGroin + baseline.ivtDelay -
      (transferDelay + doorToGroin + ivtDelay);
    const workflowDelta =
      transferDelay + doorToGroin + ivtDelay -
      (baseline.transferDelay + baseline.doorToGroin + baseline.ivtDelay);

    const mrs = clamp(41 + Math.round(timeDelta / 6), 22, 55);
    const rep = clamp(67 + Math.round(timeDelta / 10), 50, 80);
    const sich = clamp(7 + (sbpTarget > 180 ? 2 : 0), 4, 12);
    const mortality = clamp(20 - Math.round(timeDelta / 12), 10, 30);
    const core = clamp(85 - Math.round(timeDelta / 2), 60, 120);
    const pen = clamp(60 + Math.round(timeDelta / 2), 40, 110);

    return {
      timeToReperfusion,
      timeDelta,
      mrs,
      rep,
      sich,
      mortality,
      core,
      pen,
      mrsDelta: mrs - 37,
      workflowDelta,
    };
  }, [transferDelay, doorToGroin, ivtDelay, sbpTarget]);

  const warnings = useMemo(() => {
    const items = [];
    if (sbpTarget <= 110 && collateralScore <= 1.0) {
      items.push("Hypoperfusion warning: low SBP with poor collaterals.");
    }
    if (sbpTarget >= 185) {
      items.push("Hemorrhage warning: high SBP target.");
    }
    return items;
  }, [sbpTarget]);

  useEffect(() => {
    if (warnings.length > 0) {
      setToast(`Safety alert: ${warnings[0]}`);
    }
  }, [warnings]);

  const resetToBaseline = () => {
    setTransferDelay(baseline.transferDelay);
    setDoorToGroin(baseline.doorToGroin);
    setIvtDelay(baseline.ivtDelay);
    setBridgingIvt(baseline.bridgingIvt);
    setSbpTarget(baseline.sbpTarget);
  };

  const scenarioLabel = scenarioLabels[scenario] || "Scenario";
  const deltaPrefix = computed.mrsDelta >= 0 ? "+" : "";
  const uncertainty = useMemo(
    () => ({
      mrs: 3,
      rep: 4,
      sich: 1,
      mortality: 2,
      core: 8,
      pen: 10,
      timeToReperfusion: 10,
    }),
    [],
  );
  const rangeText = (value, delta, unit = "") =>
    `${Math.max(0, value - delta)}–${value + delta}${unit}`;
  const signed = (value, unit = "") =>
    `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)}${unit}`;

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="brand">
            <div className="logo-mark">NeuroSim</div>
          </div>
          <div className="patient-id">
            <div className="label">Patient ID</div>
            <div className="value">NS-ACUTE-2049</div>
          </div>
          <div className="nihss">
            <div className="label">NIHSS</div>
            <div className="value">17</div>
          </div>
          <div className="onset">
            <div className="label">Time Since Onset</div>
            <div className="value">01:12:34</div>
          </div>
          <div className="scenario-pill" id="scenarioPill">
            {scenarioLabel}
          </div>
        </div>
        <div className="header-right">
          <div className="primary-outcome">
            <div className="label">mRS 0–2</div>
            <div className="value">{computed.mrs}%</div>
            {uncertaintyMode && (
              <div className="range">
                {rangeText(computed.mrs, uncertainty.mrs, "%")} expected
              </div>
            )}
            <div className="delta">{deltaPrefix}{computed.mrsDelta}%</div>
          </div>
        </div>
      </header>

      <section className="change-strip" aria-live="polite">
        <div className="impact-card">
          <div className="impact-block">
            <span className="impact-label">You Changed</span>
            <span className="impact-value accent">Direct to Mothership</span>
          </div>
          <div className="impact-arrow">→</div>
          <div className="impact-block">
            <span className="impact-label">Affects</span>
            <span className="impact-value warn">Final Core {signed(computed.workflowDelta, " cc")}</span>
          </div>
          <div className="impact-arrow">→</div>
          <div className="impact-block">
            <span className="impact-label">Outcome Impact</span>
            <span className="impact-value good">mRS 0–2 {signed(computed.mrsDelta, "%")}</span>
          </div>
        </div>
      </section>

      <main className="layout">
        <aside className="sidebar">
          <div className="panel">
            <div className="panel-header">Scenario Selection</div>
            <div className="panel-body">
              <div className="radio-group">
                {Object.entries(scenarioLabels).map(([key, label]) => (
                  <label key={key} className="radio">
                    <input
                      type="radio"
                      name="scenario"
                      value={key}
                      checked={scenario === key}
                      onChange={() => setScenario(key)}
                    />
                    {label.replace("Scenario: ", "")}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">Intervention Levers</div>
            <div className="panel-body">
              {scenario === "routing" && (
                <div className="scenario-controls">
                  <div className="control-group">
                    <div className="label">Routing Strategy</div>
                    <label className="radio"><input type="radio" name="routingStrategy" defaultChecked /> Drip-and-Ship</label>
                    <label className="radio"><input type="radio" name="routingStrategy" /> Direct Mothership</label>
                  </div>
                  <div className="control-group">
                    <div className="label">Transfer Delay (min)</div>
                    <input type="range" min="0" max="120" step="5" value={transferDelay} onChange={(e) => setTransferDelay(Number(e.target.value))} />
                    <div className="range-value">{transferDelay}</div>
                  </div>
                  <div className="control-group">
                    <div className="label">Door-to-Groin (min)</div>
                    <input type="range" min="25" max="120" step="5" value={doorToGroin} onChange={(e) => setDoorToGroin(Number(e.target.value))} />
                    <div className="range-value">{doorToGroin}</div>
                  </div>
                  <div className="control-group">
                    <div className="label">IVT Workflow Delay (min)</div>
                    <input type="range" min="0" max="20" step="1" value={ivtDelay} onChange={(e) => setIvtDelay(Number(e.target.value))} />
                    <div className="range-value">{ivtDelay}</div>
                  </div>
                </div>
              )}

              {scenario === "bridging" && (
                <div className="scenario-controls">
                  <div className="control-group">
                    <div className="label">Treatment Strategy</div>
                    <label className="radio"><input type="radio" name="bridgingStrategy" defaultChecked /> EVT Alone</label>
                    <label className="radio"><input type="radio" name="bridgingStrategy" /> IVT + EVT</label>
                  </div>
                  <div className="control-group">
                    <div className="label">IVT Workflow Delay (min)</div>
                    <input type="range" min="0" max="20" step="1" value={bridgingIvt} onChange={(e) => setBridgingIvt(Number(e.target.value))} />
                    <div className="range-value">{bridgingIvt}</div>
                  </div>
                </div>
              )}

              {scenario === "imaging" && (
                <div className="scenario-controls">
                  <div className="control-group">
                    <div className="label">Imaging Pathway</div>
                    <label className="radio"><input type="radio" name="imagingPath" defaultChecked /> Standard (CTA + Perfusion)</label>
                    <label className="radio"><input type="radio" name="imagingPath" /> Direct-to-Angio</label>
                  </div>
                </div>
              )}

              {scenario === "tandem" && (
                <div className="scenario-controls">
                  <div className="control-group">
                    <div className="label">Tandem Lesion Approach</div>
                    <label className="radio"><input type="radio" name="tandemApproach" defaultChecked /> Balloon Only</label>
                    <label className="radio"><input type="radio" name="tandemApproach" /> Acute Stenting + DAPT</label>
                  </div>
                </div>
              )}

              {scenario === "largecore" && (
                <div className="scenario-controls">
                  <div className="control-group">
                    <div className="label">Large Core Selection</div>
                    <label className="radio"><input type="radio" name="largeCore" /> Medical Management</label>
                    <label className="radio"><input type="radio" name="largeCore" defaultChecked /> Thrombectomy</label>
                  </div>
                </div>
              )}

              {scenario === "wakeup" && (
                <div className="scenario-controls">
                  <div className="control-group">
                    <div className="label">Mismatch Strength</div>
                    <label className="radio"><input type="radio" name="mismatch" /> Mild</label>
                    <label className="radio"><input type="radio" name="mismatch" defaultChecked /> Moderate</label>
                    <label className="radio"><input type="radio" name="mismatch" /> Strong</label>
                  </div>
                  <div className="control-group">
                    <div className="label">Treatment Strategy</div>
                    <label className="radio"><input type="radio" name="wakeupStrategy" defaultChecked /> EVT Alone</label>
                    <label className="radio"><input type="radio" name="wakeupStrategy" /> IV tPA + EVT</label>
                  </div>
                </div>
              )}

            </div>
          </div>

          <div className="panel">
            <div className="panel-header">Shared Physiology</div>
            <div className="panel-body">
              <div className="control-group">
                <div className="label">SBP Target (mmHg)</div>
                <input type="range" min="100" max="200" step="5" value={sbpTarget} onChange={(e) => setSbpTarget(Number(e.target.value))} />
                <div className="range-value">{sbpTarget}</div>
              </div>
              <div className="warnings">
                {warnings.map((warning) => (
                  <div className="alert" key={warning}>{warning}</div>
                ))}
              </div>
              <button className="btn" type="button" onClick={resetToBaseline}>Reset to Baseline</button>
            </div>
          </div>
        </aside>

        <section className="main">
          <div className="panel">
            <div className="panel-header">Imaging & Phenotype</div>
            <div className="panel-body row-1">
              <div className="imaging">
                <div className="tabs" role="tablist">
                  {[
                    { id: "ctp", label: "CT Perfusion" },
                    { id: "cta", label: "CTA" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      className={`tab ${activeTab === tab.id ? "active" : ""}`}
                      role="tab"
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="imaging-view">
                  {[
                    { id: "ctp", label: "CTP map placeholder" },
                    { id: "cta", label: "CTA placeholder" },
                  ].map((panel) => (
                    <div
                      key={panel.id}
                      className={`image-panel ${activeTab === panel.id ? "active" : ""}`}
                    >
                      {panel.id === "ctp" && <img src="/ctp.png" alt="CT perfusion" />}
                      {panel.id === "cta" && <img src="/cta.png" alt="CT angiography" />}
                    </div>
                  ))}
                </div>
              </div>

              <div className="phenotype">
              <div className="panel-title">Risk Profile</div>
                <div className="risk-gauges">
                  <div className="gauge">
                    <div className="label">Core Growth Speed</div>
                    <div className="bar">
                      <span style={{ width: "70%" }} />
                      <div className="markers">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                    <div className="gauge-meta">Elevated</div>
                  </div>
                  <div className="gauge">
                    <div className="label">Reperfusion Difficulty</div>
                    <div className="bar">
                      <span style={{ width: "60%" }} />
                      <div className="markers">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                    <div className="gauge-meta">Moderate</div>
                  </div>
                  <div className="gauge">
                    <div className="label">Hemorrhage Vulnerability</div>
                    <div className="bar">
                      <span style={{ width: "55%" }} />
                      <div className="markers">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                    <div className="gauge-meta">Moderate</div>
                  </div>
                </div>
                <div className="context-warnings">
                  <div className="alert">Large core phenotype risk flagged</div>
                  <div className="alert">Poor collateral status: time sensitive</div>
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">Outcomes & Impact</div>
            <div className="panel-subrow">
              <div className="mode-toggle slim">
                <span className="label">Model Mode</span>
                <div className="toggle-group" role="group" aria-label="Model mode">
                  <button
                    className={`btn toggle ${!uncertaintyMode ? "active" : ""}`}
                    type="button"
                    aria-pressed={!uncertaintyMode}
                    onClick={() => setUncertaintyMode(false)}
                  >
                    Deterministic
                  </button>
                  <button
                    className={`btn toggle ${uncertaintyMode ? "active" : ""}`}
                    type="button"
                    aria-pressed={uncertaintyMode}
                    onClick={() => setUncertaintyMode(true)}
                  >
                    Uncertainty
                  </button>
                </div>
              </div>
              <div className="subtle">Baseline vs intervention outcomes for current route.</div>
            </div>
            <div className="panel-body row-2">
              <div className="tissue-fate">
              <div className="panel-title">Tissue Fate</div>
              <div className="donut">
                <div className="donut-center">
                  <div className="value">{computed.core} cc</div>
                  {uncertaintyMode && (
                    <div className="range">
                      {rangeText(computed.core, uncertainty.core, " cc")}
                    </div>
                  )}
                  <div className="label">Final Core</div>
                </div>
              </div>
                <div className="legend">
                  <div><span className="dot core"></span> Core</div>
                  <div><span className="dot salvaged"></span> Salvaged</div>
                  <div><span className="dot risk"></span> At Risk</div>
                </div>
              </div>

              <div className="charts">
                <div className="panel-title">Baseline vs Intervention</div>
                <div className="bar-chart">
                  <div className="bar-row"><span>Core</span><div className="bar"><div className="fill core" style={{ width: "65%" }} /></div><span>{computed.core} cc</span></div>
                  <div className="bar-row"><span>Salvaged</span><div className="bar"><div className="fill salvaged" style={{ width: "45%" }} /></div><span>{computed.pen} cc</span></div>
                  <div className="bar-row"><span>mRS 0–2</span><div className="bar"><div className="fill salvaged" style={{ width: `${computed.mrs}%` }} /></div><span>{computed.mrs}%</span></div>
                </div>

                <div className="panel-title">Impact Table</div>
                <table className="impact-table" aria-label="Impact table">
                  <thead>
                    <tr><th>Metric</th><th>Baseline</th><th>Current</th><th>Δ</th></tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>mRS 0–2</td>
                      <td>37%</td>
                      <td>
                        {computed.mrs}%
                        {uncertaintyMode && (
                          <span className="subtle"> {rangeText(computed.mrs, uncertainty.mrs, "%")}</span>
                        )}
                      </td>
                      <td className="delta up">{deltaPrefix}{computed.mrsDelta}%</td>
                    </tr>
                    <tr>
                      <td>Mortality</td>
                      <td>22%</td>
                      <td>
                        {computed.mortality}%
                        {uncertaintyMode && (
                          <span className="subtle"> {rangeText(computed.mortality, uncertainty.mortality, "%")}</span>
                        )}
                      </td>
                      <td className="delta down">-2%</td>
                    </tr>
                    <tr>
                      <td>sICH</td>
                      <td>6%</td>
                      <td>
                        {computed.sich}%
                        {uncertaintyMode && (
                          <span className="subtle"> {rangeText(computed.sich, uncertainty.sich, "%")}</span>
                        )}
                      </td>
                      <td className="delta up warn">+1%</td>
                    </tr>
                    <tr>
                      <td>Reperfusion</td>
                      <td>62%</td>
                      <td>
                        {computed.rep}%
                        {uncertaintyMode && (
                          <span className="subtle"> {rangeText(computed.rep, uncertainty.rep, "%")}</span>
                        )}
                      </td>
                      <td className="delta up">+5%</td>
                    </tr>
                    <tr>
                      <td>Final Core</td>
                      <td>95 cc</td>
                      <td>
                        {computed.core} cc
                        {uncertaintyMode && (
                          <span className="subtle"> {rangeText(computed.core, uncertainty.core, " cc")}</span>
                        )}
                      </td>
                      <td className="delta down">-10 cc</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </section>

        <aside className="right">
          <div className="panel">
            <div className="panel-header">Patient Phenotype</div>
            <div className="panel-body phenotype">
              <div className="phenotype-summary">
                Large-core M1 occlusion with limited collaterals; high-risk tissue at stake.
              </div>
              <div className="phenotype-grid">
                <div className="phenotype-group">
                  <div className="group-title">Demographics & Severity</div>
                  <div className="pill-grid">
                    <span className="badge">Age 67</span>
                    <span className="badge">Sex F</span>
                    <span className="badge">NIHSS 17</span>
                  </div>
                </div>
                <div className="phenotype-group">
                  <div className="group-title">Stroke Anatomy</div>
                  <div className="pill-grid">
                    <span className="badge">Occlusion M1</span>
                    <span className="badge warn">Collateral 1.0</span>
                    <span className="badge warn">Core 85 cc</span>
                    <span className="badge">At Risk 160 cc</span>
                  </div>
                </div>
                <div className="phenotype-group">
                  <div className="group-title">Physiology & Timing</div>
                  <div className="pill-grid">
                    <span className="badge">SBP {sbpTarget}</span>
                    <span className="badge">Onset 2h 15m</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">The Why</div>
            <div className="panel-body why-simple">
              <div className="panel-title">Mechanism Narrative</div>
              <p>
                Direct Mothership shortens time-to-reperfusion in a poor-collateral patient,
                reducing core growth and increasing the chance of functional independence.
              </p>
              <div className="explain-box">
                <div className="header">Patient & Family Explanation</div>
                <textarea
                  ref={familyRef}
                  aria-label="Family explanation"
                  rows={5}
                  defaultValue="Our goal is to restore blood flow as quickly as possible. The scan shows a large area at risk and limited backup blood flow, so time is critical. Faster treatment gives the best chance to save brain tissue and improve recovery. There is a small added bleeding risk, but overall the benefits are expected to outweigh the risks. We will monitor closely and keep you updated."
                />
              </div>
            </div>
          </div>

        </aside>
      </main>

      {toast && (
        <div className="toast" role="alert">
          {toast}
        </div>
      )}
    </div>
  );
}
