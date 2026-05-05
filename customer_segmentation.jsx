import { useState, useEffect, useRef } from "react";

// --- Synthetic Data Generation ---
function generateCustomers(n = 300) {
  const segments = [
    { name: "Champions", color: "#FF6B35", recency: [1, 15], frequency: [20, 40], monetary: [800, 2000], age: [28, 45], label: "High-value loyalists" },
    { name: "At-Risk VIPs", color: "#FFD166", recency: [60, 120], frequency: [15, 30], monetary: [600, 1500], age: [35, 55], label: "Lapsing big spenders" },
    { name: "New Prospects", color: "#06D6A0", recency: [1, 30], frequency: [1, 5], monetary: [50, 250], age: [18, 32], label: "Fresh & curious" },
    { name: "Dormant", color: "#8B9EC7", recency: [150, 365], frequency: [1, 8], monetary: [30, 200], age: [40, 65], label: "Need reactivation" },
    { name: "Loyal Mid-Tier", color: "#EF476F", recency: [10, 45], frequency: [8, 18], monetary: [200, 600], age: [30, 50], label: "Steady & consistent" },
  ];

  const customers = [];
  const perSeg = Math.floor(n / segments.length);

  segments.forEach((seg, si) => {
    for (let i = 0; i < perSeg; i++) {
      const r = (a, b) => a + Math.random() * (b - a);
      customers.push({
        id: customers.length,
        segment: seg.name,
        segIdx: si,
        recency: Math.round(r(...seg.recency)),
        frequency: Math.round(r(...seg.frequency)),
        monetary: Math.round(r(...seg.monetary)),
        age: Math.round(r(...seg.age)),
        satisfaction: +(3 + Math.random() * 2).toFixed(1),
      });
    }
  });
  return { customers, segments };
}

const { customers, segments } = generateCustomers(300);

// Aggregate stats per segment
function getSegStats() {
  return segments.map((seg) => {
    const group = customers.filter((c) => c.segment === seg.name);
    const avg = (key) => +(group.reduce((s, c) => s + c[key], 0) / group.length).toFixed(1);
    return {
      ...seg,
      count: group.length,
      avgRecency: avg("recency"),
      avgFrequency: avg("frequency"),
      avgMonetary: avg("monetary"),
      avgAge: avg("age"),
      avgSatisfaction: avg("satisfaction"),
    };
  });
}
const segStats = getSegStats();

// --- Scatter Plot Canvas ---
function ScatterPlot({ xKey, yKey, xLabel, yLabel, active, onHover }) {
  const canvasRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const pad = { t: 20, r: 20, b: 48, l: 56 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;

    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = "#0a0f1e";
    ctx.fillRect(0, 0, W, H);

    // Grid
    const vals = customers.map((c) => c[xKey]);
    const yvals = customers.map((c) => c[yKey]);
    const xMin = Math.min(...vals), xMax = Math.max(...vals);
    const yMin = Math.min(...yvals), yMax = Math.max(...yvals);

    const toX = (v) => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
    const toY = (v) => pad.t + ph - ((v - yMin) / (yMax - yMin)) * ph;

    // Grid lines
    for (let i = 0; i <= 4; i++) {
      const x = pad.l + (pw / 4) * i;
      const y = pad.t + (ph / 4) * i;
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
    }

    // Axes labels
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = "11px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(xLabel, pad.l + pw / 2, H - 8);
    ctx.save(); ctx.translate(14, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0); ctx.restore();

    // Points
    customers.forEach((c) => {
      const seg = segments[c.segIdx];
      const x = toX(c[xKey]);
      const y = toY(c[yKey]);
      const isActive = active === null || active === c.segment;
      const alpha = isActive ? 0.85 : 0.12;

      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = seg.color + Math.round(alpha * 255).toString(16).padStart(2, "0");
      ctx.fill();

      if (isActive) {
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.strokeStyle = seg.color + "44";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });

  }, [xKey, yKey, active]);

  return (
    <div style={{ position: "relative" }}>
      <canvas ref={canvasRef} width={520} height={340} style={{ width: "100%", borderRadius: 12, display: "block" }} />
      {tooltip && (
        <div style={{
          position: "absolute", left: tooltip.x + 12, top: tooltip.y - 8,
          background: "#1a2035", border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 8, padding: "8px 12px", pointerEvents: "none",
          fontSize: 12, color: "#fff", backdropFilter: "blur(10px)"
        }}>
          <div style={{ color: tooltip.color, fontWeight: 700 }}>{tooltip.segment}</div>
          <div style={{ opacity: 0.7 }}>{xLabel}: {tooltip.x_val}</div>
          <div style={{ opacity: 0.7 }}>{yLabel}: {tooltip.y_val}</div>
        </div>
      )}
    </div>
  );
}

// --- Bar Sparkline ---
function MiniBar({ value, max, color }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${(value / max) * 100}%`, height: "100%", background: color, borderRadius: 3, transition: "width 0.6s ease" }} />
      </div>
      <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", minWidth: 36, textAlign: "right" }}>{value}</span>
    </div>
  );
}

// --- Segment Card ---
function SegCard({ seg, isActive, onClick }) {
  return (
    <div
      onClick={() => onClick(seg.name)}
      style={{
        background: isActive ? `${seg.color}18` : "rgba(255,255,255,0.03)",
        border: `1px solid ${isActive ? seg.color + "60" : "rgba(255,255,255,0.07)"}`,
        borderRadius: 14, padding: "16px 18px", cursor: "pointer",
        transition: "all 0.25s ease", position: "relative", overflow: "hidden"
      }}
    >
      {isActive && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 2,
          background: `linear-gradient(90deg, transparent, ${seg.color}, transparent)`
        }} />
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: seg.color, boxShadow: `0 0 8px ${seg.color}80` }} />
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 14, color: "#fff" }}>{seg.name}</span>
          </div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", fontFamily: "'DM Mono', monospace" }}>{seg.label}</div>
        </div>
        <div style={{
          background: seg.color + "22", color: seg.color, borderRadius: 20,
          padding: "3px 10px", fontSize: 12, fontWeight: 700
        }}>{seg.count}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginBottom: 2 }}>AVG METRICS</div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>Recency (days)</div>
        <MiniBar value={seg.avgRecency} max={365} color={seg.color} />
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>Frequency</div>
        <MiniBar value={seg.avgFrequency} max={40} color={seg.color} />
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>Monetary ($)</div>
        <MiniBar value={seg.avgMonetary} max={2000} color={seg.color} />
      </div>
    </div>
  );
}

// --- Radar Chart SVG ---
function RadarChart({ seg }) {
  const metrics = [
    { label: "Frequency", value: seg.avgFrequency / 40 },
    { label: "Spending", value: seg.avgMonetary / 2000 },
    { label: "Recency", value: 1 - seg.avgRecency / 365 },
    { label: "Satisfaction", value: (seg.avgSatisfaction - 3) / 2 },
    { label: "Age Fit", value: 1 - Math.abs(seg.avgAge - 38) / 30 },
  ];

  const cx = 110, cy = 110, r = 80;
  const angleStep = (2 * Math.PI) / metrics.length;
  const pts = metrics.map((m, i) => {
    const a = i * angleStep - Math.PI / 2;
    return { x: cx + Math.cos(a) * r * m.value, y: cy + Math.sin(a) * r * m.value, lx: cx + Math.cos(a) * (r + 22), ly: cy + Math.sin(a) * (r + 22) };
  });
  const gridPts = (scale) => metrics.map((_, i) => {
    const a = i * angleStep - Math.PI / 2;
    return `${cx + Math.cos(a) * r * scale},${cy + Math.sin(a) * r * scale}`;
  }).join(" ");

  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ") + " Z";

  return (
    <svg width={220} height={220} viewBox="0 0 220 220">
      {[0.25, 0.5, 0.75, 1].map((s) => (
        <polygon key={s} points={gridPts(s)} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={1} />
      ))}
      {metrics.map((_, i) => {
        const a = i * angleStep - Math.PI / 2;
        return <line key={i} x1={cx} y1={cy} x2={cx + Math.cos(a) * r} y2={cy + Math.sin(a) * r} stroke="rgba(255,255,255,0.06)" strokeWidth={1} />;
      })}
      <path d={path} fill={seg.color + "30"} stroke={seg.color} strokeWidth={2} />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={3.5} fill={seg.color} />
          <text x={p.lx} y={p.ly} textAnchor="middle" dominantBaseline="middle" fill="rgba(255,255,255,0.5)" fontSize="9" fontFamily="'DM Mono', monospace">{metrics[i].label}</text>
        </g>
      ))}
    </svg>
  );
}

// --- Distribution Bar ---
function DistBar({ label, value, total, color }) {
  const pct = Math.round((value / total) * 100);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>{label}</span>
        <span style={{ fontSize: 12, color, fontWeight: 700 }}>{pct}%</span>
      </div>
      <div style={{ height: 5, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 3 }} />
      </div>
    </div>
  );
}

// --- Main App ---
export default function App() {
  const [activeSegment, setActiveSegment] = useState(null);
  const [xAxis, setXAxis] = useState("recency");
  const [yAxis, setYAxis] = useState("monetary");

  const toggleSegment = (name) => setActiveSegment((prev) => (prev === name ? null : name));
  const activeSeg = segStats.find((s) => s.name === activeSegment) || segStats[0];
  const totalCustomers = customers.length;

  const axisOptions = [
    { key: "recency", label: "Recency (days)" },
    { key: "frequency", label: "Frequency" },
    { key: "monetary", label: "Monetary ($)" },
    { key: "age", label: "Age" },
  ];

  return (
    <div style={{
      minHeight: "100vh", background: "#060b18",
      fontFamily: "'DM Sans', sans-serif", color: "#fff",
      padding: "32px 24px"
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700&family=DM+Sans:wght@400;500&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 40 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: "0.2em", color: "#FF6B35", fontFamily: "'DM Mono', monospace", marginBottom: 8 }}>
              ◈ CUSTOMER ANALYTICS PLATFORM
            </div>
            <h1 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 32, letterSpacing: "-0.02em" }}>
              Segmentation Intelligence
            </h1>
            <p style={{ margin: "8px 0 0", color: "rgba(255,255,255,0.4)", fontSize: 14 }}>
              {totalCustomers} customers · RFM + behavioral clustering · 5 segments identified
            </p>
          </div>
          <div style={{ display: "flex", gap: 16 }}>
            {[["300", "Customers"], ["5", "Segments"], ["4", "Dimensions"]].map(([v, l]) => (
              <div key={l} style={{ textAlign: "center", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "12px 20px" }}>
                <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif" }}>{v}</div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Main Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 20, marginBottom: 20 }}>

          {/* Scatter Plot */}
          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginBottom: 4 }}>CLUSTER MAP</div>
                <div style={{ fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", fontSize: 16 }}>Customer Distribution</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {["x", "y"].map((axis) => (
                  <div key={axis} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", fontFamily: "'DM Mono', monospace" }}>{axis.toUpperCase()}-AXIS</div>
                    <select
                      value={axis === "x" ? xAxis : yAxis}
                      onChange={(e) => axis === "x" ? setXAxis(e.target.value) : setYAxis(e.target.value)}
                      style={{
                        background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)",
                        color: "#fff", borderRadius: 8, padding: "4px 10px", fontSize: 12, cursor: "pointer"
                      }}
                    >
                      {axisOptions.map((o) => <option key={o.key} value={o.key} style={{ background: "#1a2035" }}>{o.label}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <ScatterPlot
              xKey={xAxis} yKey={yAxis}
              xLabel={axisOptions.find(o => o.key === xAxis)?.label}
              yLabel={axisOptions.find(o => o.key === yAxis)?.label}
              active={activeSegment}
            />

            {/* Legend */}
            <div style={{ display: "flex", gap: 16, marginTop: 16, flexWrap: "wrap" }}>
              {segments.map((seg) => (
                <div
                  key={seg.name}
                  onClick={() => toggleSegment(seg.name)}
                  style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", opacity: activeSegment && activeSegment !== seg.name ? 0.35 : 1, transition: "opacity 0.2s" }}
                >
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: seg.color }} />
                  <span style={{ fontSize: 12, color: "rgba(255,255,255,0.65)" }}>{seg.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Segment Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", maxHeight: 480 }}>
            {segStats.map((seg) => (
              <SegCard key={seg.name} seg={seg} isActive={activeSegment === seg.name} onClick={toggleSegment} />
            ))}
          </div>
        </div>

        {/* Bottom Row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20 }}>

          {/* Radar */}
          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginBottom: 4 }}>PROFILE RADAR</div>
            <div style={{ fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, marginBottom: 16 }}>
              {activeSegment || segStats[0].name}
            </div>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <RadarChart seg={activeSeg} />
            </div>
            <div style={{ textAlign: "center", fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 8 }}>
              Click a segment card to update
            </div>
          </div>

          {/* Size Distribution */}
          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginBottom: 4 }}>SEGMENT SIZE</div>
            <div style={{ fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, marginBottom: 20 }}>Distribution</div>
            {segStats.map((seg) => (
              <DistBar key={seg.name} label={seg.name} value={seg.count} total={totalCustomers} color={seg.color} />
            ))}
          </div>

          {/* Key Insights */}
          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, padding: 24 }}>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", fontFamily: "'DM Mono', monospace", letterSpacing: "0.1em", marginBottom: 4 }}>STRATEGIC INSIGHTS</div>
            <div style={{ fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, marginBottom: 16 }}>Recommended Actions</div>
            {[
              { seg: "Champions", color: "#FF6B35", action: "Offer VIP loyalty perks & early access programs" },
              { seg: "At-Risk VIPs", color: "#FFD166", action: "Launch win-back campaigns with personalized discounts" },
              { seg: "New Prospects", color: "#06D6A0", action: "Nurture with onboarding emails & first-purchase incentives" },
              { seg: "Dormant", color: "#8B9EC7", action: "Re-engage via SMS with time-limited reactivation offers" },
              { seg: "Loyal Mid-Tier", color: "#EF476F", action: "Upsell premium tiers with value-add bundles" },
            ].map((item) => (
              <div key={item.seg} style={{ marginBottom: 12, paddingLeft: 12, borderLeft: `2px solid ${item.color}` }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: item.color, marginBottom: 2 }}>{item.seg}</div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", lineHeight: 1.5 }}>{item.action}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
