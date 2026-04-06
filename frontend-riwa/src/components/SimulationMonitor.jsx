import React, { useState, useEffect, useRef } from 'react';
import { simulationService } from '../services/simulationService';

/* ── Pure-SVG Water Level Chart ───────────────────────────────────── */
function WaterChart({ data }) {
  if (data.length < 1) return null;

  const W = 600, H = 200, PAD_L = 48, PAD_R = 20, PAD_T = 20, PAD_B = 36;
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const values = data.map((d) => d.water_percentage);
  const minVal = 0;
  const maxVal = 100;

  const toX = (i) => PAD_L + (i / Math.max(data.length - 1, 1)) * innerW;
  const toY = (v) => PAD_T + innerH - ((v - minVal) / (maxVal - minVal)) * innerH;

  // Build polyline points
  const points = data.map((d, i) => `${toX(i)},${toY(d.water_percentage)}`).join(' ');

  // Area fill path
  const areaPath =
    data.length > 1
      ? `M${toX(0)},${toY(data[0].water_percentage)} ` +
      data.slice(1).map((d, i) => `L${toX(i + 1)},${toY(d.water_percentage)}`).join(' ') +
      ` L${toX(data.length - 1)},${PAD_T + innerH} L${toX(0)},${PAD_T + innerH} Z`
      : '';

  // Y-axis ticks
  const yTicks = [0, 25, 50, 75, 100];
  // Warning line at 50%
  const warningY = toY(50);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }}>
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* Grid lines + Y ticks */}
      {yTicks.map((v) => (
        <g key={v}>
          <line
            x1={PAD_L} y1={toY(v)} x2={W - PAD_R} y2={toY(v)}
            stroke="#e2e8f0" strokeWidth="1"
          />
          <text x={PAD_L - 6} y={toY(v) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">
            {v}%
          </text>
        </g>
      ))}

      {/* 50% warning dashed line */}
      <line
        x1={PAD_L} y1={warningY} x2={W - PAD_R} y2={warningY}
        stroke="#ef4444" strokeWidth="1.5" strokeDasharray="6 4" opacity="0.7"
      />
      <text x={W - PAD_R + 2} y={warningY + 4} fontSize="9" fill="#ef4444">Seuil</text>

      {/* Area fill */}
      {areaPath && <path d={areaPath} fill="url(#areaGrad)" />}

      {/* Line */}
      {data.length > 1 && (
        <polyline
          points={points}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}

      {/* Dots */}
      {data.map((d, i) => (
        <g key={i}>
          <circle
            cx={toX(i)} cy={toY(d.water_percentage)} r="5"
            fill={d.status === 'CRITIQUE' ? '#ef4444' : '#4ade80'}
            stroke="white" strokeWidth="2"
          />
          {/* Tooltip-style label on last point */}
          {i === data.length - 1 && (
            <text
              x={toX(i)} y={toY(d.water_percentage) - 10}
              textAnchor="middle" fontSize="11" fontWeight="700"
              fill={d.status === 'CRITIQUE' ? '#ef4444' : '#16a34a'}
            >
              {d.water_percentage.toFixed(1)}%
            </text>
          )}
        </g>
      ))}

      {/* X-axis labels (image names) */}
      {data.map((d, i) => (
        <text
          key={i}
          x={toX(i)} y={H - 4}
          textAnchor="middle" fontSize="9" fill="#94a3b8"
        >
          {d.image_name.length > 8 ? d.image_name.slice(0, 7) + '…' : d.image_name}
        </text>
      ))}

      {/* Axis lines */}
      <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={PAD_T + innerH} stroke="#cbd5e1" strokeWidth="1.5" />
      <line x1={PAD_L} y1={PAD_T + innerH} x2={W - PAD_R} y2={PAD_T + innerH} stroke="#cbd5e1" strokeWidth="1.5" />
    </svg>
  );
}
/* ─────────────────────────────────────────────────────────────────── */

export default function SimulationMonitor({ isRunning, onSimulationResult }) {
  const [currentResult, setCurrentResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [processing, setProcessing] = useState(null);
  const [selectedResult, setSelectedResult] = useState(null);
  const eventSourceRef = useRef(null);

  useEffect(() => {
    const eventSource = simulationService.subscribeToUpdates(handleUpdate, handleError);
    eventSourceRef.current = eventSource;
    return () => { if (eventSourceRef.current) eventSourceRef.current.close(); };
  }, []);

  const handleUpdate = (data) => {
    switch (data.type) {
      case 'processing':
        setProcessing({ imageName: data.image_name, index: data.index, total: data.total });
        break;
      case 'result':
        setCurrentResult(data);
        setProcessing(null);
        setHistory((prev) => [...prev, data]);   // chronological order for the chart
        if (onSimulationResult) onSimulationResult(data);
        break;
      case 'complete':
        setProcessing(null);
        break;
      case 'error':
        console.error('Simulation error:', data.message);
        setProcessing(null);
        break;
    }
  };

  const handleError = (err) => console.error('SSE Error:', err);

  const statusColor = (s) => s === 'CRITIQUE' ? '#ef4444' : '#4ade80';

  return (
    <div className="sim-monitor">
      {/* Header */}
      <div className="mon-header">
        <h2>📊 Monitoring Simulation</h2>
        {history.length > 0 && (
          <span className="badge">{history.length} image(s) traitée(s)</span>
        )}
      </div>

      {/* Processing banner */}
      {processing && (
        <div className="proc-banner">
          <div className="spinner" />
          <span><strong>Traitement :</strong> {processing.imageName}</span>
          <span className="ml-auto">{processing.index} / {processing.total}</span>
        </div>
      )}

      {/* ── Latest Result ── */}
      {currentResult && (
        <div className="latest-result">
          <div className="lr-header">
            <h3>🖼️ {currentResult.image_name}</h3>
            <span className="status-pill" style={{ background: statusColor(currentResult.status) }}>
              {currentResult.status}
            </span>
          </div>

          <div className="lr-meta">
            <div className="meta-chip">
              💧 <strong>{currentResult.water_percentage.toFixed(1)}%</strong>
            </div>
            <div className="meta-chip">
              ⏱️ <strong>{currentResult.processing_time}s</strong>
            </div>
          </div>

          {/* Equal-size image comparison */}
          {currentResult.original_image && currentResult.segmented_image && (
            <div className="img-pair">
              <div className="img-box">
                <div className="img-label">📷 Image originale</div>
                <img
                  src={`data:image/png;base64,${currentResult.original_image}`}
                  alt="Original"
                  className="fixed-img"
                />
              </div>
              <div className="img-box">
                <div className="img-label">🎯 Image segmentée</div>
                <img
                  src={`data:image/png;base64,${currentResult.segmented_image}`}
                  alt="Segmented"
                  className="fixed-img"
                />
              </div>
            </div>
          )}

          {currentResult.status === 'CRITIQUE' && currentResult.ai_alert_report && (
            <div className="alert-box">
              <div className="alert-title">🚨 Alerte IA</div>
              <p className="alert-text">{currentResult.ai_alert_report}</p>
            </div>
          )}
        </div>
      )}

      {!currentResult && !processing && (
        <div className="empty-state">
          <div style={{ fontSize: 56, marginBottom: 12 }}>📡</div>
          <p>En attente des données de simulation...</p>
        </div>
      )}

      {/* ── Water Level Chart ── */}
      {history.length > 0 && (
        <div className="chart-section">
          <h3>📈 Évolution — Détection de l'eau</h3>
          <div className="chart-legend">
            <span className="leg-dot" style={{ background: '#4ade80' }} /> Normal
            <span className="leg-dot" style={{ background: '#ef4444', marginLeft: 16 }} /> Critique
            <span style={{ marginLeft: 16, fontSize: 12, color: '#ef4444' }}>— Seuil 50%</span>
          </div>
          <div className="chart-wrap">
            <WaterChart data={history} />
          </div>
        </div>
      )}

      {/* ── All processed images list ── */}
      {history.length > 0 && (
        <div className="history-section">
          <h3>📜 Toutes les images traitées</h3>
          <div className="history-list">
            {[...history].reverse().map((r, idx) => (
              <div
                key={idx}
                className="history-row"
                onClick={() => setSelectedResult(r)}
              >
                <span className="row-idx">#{r.index}</span>
                <span className="row-name">{r.image_name}</span>
                <span className="row-water">{r.water_percentage.toFixed(1)}%</span>
                <span className="row-status" style={{ color: statusColor(r.status) }}>{r.status}</span>
                <span className="row-time">{r.processing_time}s</span>
                <span className="row-eye">👁️</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Detail Modal ── */}
      {selectedResult && (
        <div className="overlay" onClick={() => setSelectedResult(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-hdr">
              <div>
                <h2 className="modal-title">{selectedResult.image_name}</h2>
                <span className="modal-sub">Image {selectedResult.index} / {selectedResult.total}</span>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span className="status-pill" style={{ background: statusColor(selectedResult.status) }}>
                  {selectedResult.status}
                </span>
                <button className="close-btn" onClick={() => setSelectedResult(null)}>✕</button>
              </div>
            </div>

            <div className="modal-stats">
              <div className="mstat">
                <span className="mstat-label">💧 Eau</span>
                <span className="mstat-val" style={{ color: statusColor(selectedResult.status) }}>
                  {selectedResult.water_percentage.toFixed(1)}%
                </span>
              </div>
              <div className="mstat">
                <span className="mstat-label">⏱️ Traitement</span>
                <span className="mstat-val">{selectedResult.processing_time}s</span>
              </div>
              {selectedResult.timestamp && (
                <div className="mstat">
                  <span className="mstat-label">🕐 Heure</span>
                  <span className="mstat-val" style={{ fontSize: 15 }}>
                    {new Date(selectedResult.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              )}
            </div>

            {selectedResult.original_image && selectedResult.segmented_image && (
              <div className="modal-img-pair">
                <div className="img-box">
                  <div className="img-label">📷 Image originale</div>
                  <img
                    src={`data:image/png;base64,${selectedResult.original_image}`}
                    alt="Original"
                    className="fixed-img"
                  />
                </div>
                <div className="img-box">
                  <div className="img-label">🎯 Image segmentée</div>
                  <img
                    src={`data:image/png;base64,${selectedResult.segmented_image}`}
                    alt="Segmented"
                    className="fixed-img"
                  />
                </div>
              </div>
            )}

            {selectedResult.ai_alert_report && selectedResult.status === 'CRITIQUE' && (
              <div className="alert-box">
                <div className="alert-title">🚨 Rapport d'alerte IA</div>
                <p className="alert-text">{selectedResult.ai_alert_report}</p>
              </div>
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        .sim-monitor {
          background: white;
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 4px 20px rgba(0,0,0,.1);
          min-height: 400px;
        }

        /* Header */
        .mon-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:20px; }
        .mon-header h2 { margin:0; font-size:22px; font-weight:700; color:#1f2937; }
        .badge {
          background: linear-gradient(135deg,#667eea,#764ba2);
          color:white; padding:4px 14px; border-radius:20px; font-size:13px; font-weight:600;
        }

        /* Processing banner */
        .proc-banner {
          display:flex; align-items:center; gap:12px; padding:14px 18px;
          background:linear-gradient(135deg,#fbbf24,#f59e0b);
          color:white; border-radius:12px; margin-bottom:20px; font-weight:600;
        }
        .spinner {
          width:18px; height:18px; flex-shrink:0;
          border:3px solid rgba(255,255,255,.3); border-top-color:white;
          border-radius:50%; animation:spin 1s linear infinite;
        }
        .ml-auto { margin-left:auto; font-size:14px; }
        @keyframes spin { to { transform:rotate(360deg); } }

        /* Latest result */
        .latest-result { margin-bottom:24px; }
        .lr-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
        .lr-header h3 { margin:0; font-size:17px; color:#1f2937; }
        .status-pill { padding:5px 15px; border-radius:20px; color:white; font-weight:700; font-size:13px; }
        .lr-meta { display:flex; gap:12px; margin-bottom:16px; }
        .meta-chip {
          background:#f1f5f9; border-radius:10px; padding:8px 16px;
          font-size:15px; color:#334155;
        }

        /* Equal-size image pair */
        .img-pair, .modal-img-pair {
          display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:16px;
        }
        .img-box { display:flex; flex-direction:column; gap:8px; }
        .img-label { font-weight:700; font-size:13px; color:#475569; text-align:center; }
        .fixed-img {
          width:100%;
          aspect-ratio:1 / 1;      /* forces a square box */
          object-fit:cover;        /* both images fill the exact same area */
          border-radius:10px;
          box-shadow:0 2px 10px rgba(0,0,0,.12);
          display:block;
        }

        @media(max-width:600px) {
          .img-pair, .modal-img-pair { grid-template-columns:1fr; }
        }

        /* Alert */
        .alert-box {
          background:linear-gradient(135deg,#fee2e2,#fecaca);
          border:2px solid #ef4444; border-radius:12px; padding:16px;
        }
        .alert-title { font-weight:700; color:#991b1b; margin-bottom:8px; }
        .alert-text { color:#991b1b; line-height:1.6; margin:0; font-weight:500; }

        /* Empty state */
        .empty-state { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:60px 20px; color:#94a3b8; }

        /* Chart */
        .chart-section { margin-top:28px; padding-top:24px; border-top:2px solid #e5e7eb; }
        .chart-section h3 { margin:0 0 8px 0; font-size:18px; color:#1f2937; }
        .chart-legend { display:flex; align-items:center; margin-bottom:12px; font-size:13px; color:#64748b; }
        .leg-dot { display:inline-block; width:10px; height:10px; border-radius:50%; margin-right:4px; }
        .chart-wrap {
          background:#f8fafc; border-radius:12px; padding:12px;
          border:1px solid #e2e8f0; overflow-x:auto;
        }

        /* History list */
        .history-section { margin-top:28px; padding-top:24px; border-top:2px solid #e5e7eb; }
        .history-section h3 { margin:0 0 14px 0; font-size:18px; color:#1f2937; }
        .history-list { display:flex; flex-direction:column; gap:6px; max-height:280px; overflow-y:auto; }
        .history-row {
          display:flex; align-items:center; gap:12px; padding:10px 14px;
          background:#f8fafc; border-radius:10px; cursor:pointer;
          border:1px solid #e2e8f0; transition:all .2s ease;
        }
        .history-row:hover { background:#e2e8f0; transform:translateX(3px); border-color:#94a3b8; }
        .row-idx { font-size:11px; font-weight:700; color:#94a3b8; min-width:26px; }
        .row-name { flex:1; font-weight:600; color:#475569; font-size:13px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .row-water { font-weight:700; color:#1f2937; font-size:13px; }
        .row-status { font-weight:700; font-size:12px; }
        .row-time { font-size:12px; color:#94a3b8; }
        .row-eye { font-size:15px; opacity:.5; }
        .history-row:hover .row-eye { opacity:1; }

        /* Modal */
        .overlay {
          position:fixed; inset:0; background:rgba(0,0,0,.6);
          backdrop-filter:blur(4px); z-index:1000;
          display:flex; align-items:center; justify-content:center; padding:20px;
        }
        .modal {
          background:white; border-radius:20px; padding:28px;
          max-width:820px; width:100%; max-height:90vh; overflow-y:auto;
          box-shadow:0 25px 60px rgba(0,0,0,.3); animation:mIn .2s ease;
        }
        @keyframes mIn { from{opacity:0;transform:scale(.95)} to{opacity:1;transform:scale(1)} }
        .modal-hdr {
          display:flex; justify-content:space-between; align-items:flex-start;
          border-bottom:2px solid #f1f5f9; padding-bottom:14px; margin-bottom:16px;
        }
        .modal-title { margin:0 0 4px 0; font-size:19px; color:#1f2937; word-break:break-all; }
        .modal-sub { font-size:12px; color:#94a3b8; }
        .close-btn {
          background:#f1f5f9; border:none; width:32px; height:32px; border-radius:50%;
          cursor:pointer; font-size:15px; color:#64748b; display:flex; align-items:center; justify-content:center;
          transition:background .2s; flex-shrink:0;
        }
        .close-btn:hover { background:#e2e8f0; }
        .modal-stats { display:flex; gap:12px; margin-bottom:16px; flex-wrap:wrap; }
        .mstat { background:#f8fafc; border-radius:12px; padding:12px 18px; display:flex; flex-direction:column; gap:4px; flex:1; min-width:100px; }
        .mstat-label { font-size:12px; color:#64748b; font-weight:600; }
        .mstat-val { font-size:22px; font-weight:800; color:#1f2937; }
      `}</style>
    </div>
  );
}
