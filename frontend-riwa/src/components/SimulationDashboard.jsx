import React, { useState } from 'react';
import SimulationControl from './SimulationControl';
import SimulationMonitor from './SimulationMonitor';

export default function SimulationDashboard({ onSimulationResult }) {
  const [isRunning, setIsRunning] = useState(false);

  return (
    <div className="simulation-dashboard">
      <div className="dashboard-header">
        <h1>🌊 IoT River Monitoring Simulation</h1>
        <p className="dashboard-subtitle">
          Simulate real-time river surveillance with AI-powered analysis
        </p>
      </div>

      <div className="dashboard-grid">
        {/* Control Panel - Full Width */}
        <div className="grid-item full-width">
          <SimulationControl onStatusChange={setIsRunning} />
        </div>

        {/* Live Monitor - Full Width */}
        <div className="grid-item full-width">
          <SimulationMonitor isRunning={isRunning} onSimulationResult={onSimulationResult} />
        </div>
      </div>

      <div className="info-banner">
        ℹ️ <strong>Getting Started:</strong> Click "Load Folder Images" to load test images from the server, then start the simulation.
      </div>

      <style jsx>{`
        .simulation-dashboard {
          max-width: 1400px;
          margin: 0 auto;
          padding: 32px 24px;
        }

        .dashboard-header {
          text-align: center;
          margin-bottom: 40px;
        }

        .dashboard-header h1 {
          margin: 0 0 12px 0;
          font-size: 36px;
          font-weight: 800;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .dashboard-subtitle {
          margin: 0;
          font-size: 18px;
          color: #64748b;
        }

        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
          gap: 24px;
          margin-bottom: 24px;
        }

        .grid-item.full-width {
          grid-column: 1 / -1;
        }

        .info-banner {
          padding: 16px 24px;
          background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
          border-left: 4px solid #3b82f6;
          border-radius: 8px;
          color: #1e40af;
          font-size: 16px;
        }

        @media (max-width: 900px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
