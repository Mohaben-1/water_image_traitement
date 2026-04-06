import React, { useState } from 'react';
import { simulationService } from '../services/simulationService';

export default function SimulationControl({ onStatusChange }) {
  const [isRunning, setIsRunning] = useState(false);
  const [interval, setInterval] = useState(10);
  const [loading, setLoading] = useState(false);
  const [loadingFolder, setLoadingFolder] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleLoadFolder = async () => {
    setLoadingFolder(true);
    setError('');
    setSuccessMessage('');
    try {
      const result = await simulationService.loadFolderImages();
      setSuccessMessage(`✅ ${result.message}`);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingFolder(false);
    }
  };

  const handleStart = async () => {
    setLoading(true);
    setError('');
    setSuccessMessage('');
    try {
      await simulationService.startSimulation(interval);
      setIsRunning(true);
      if (onStatusChange) onStatusChange(true);
    } catch (err) {
      // If error is about no images, suggest loading folder
      if (err.message.includes('No test images found')) {
        setError(err.message + ' Click "Load Folder Images" to use existing images.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    setLoading(true);
    setError('');
    try {
      await simulationService.stopSimulation();
      setIsRunning(false);
      if (onStatusChange) onStatusChange(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="simulation-control">
      <div className="control-header">
        <h2>🎮 IoT Simulation Control</h2>
        <div className={`status-indicator ${isRunning ? 'running' : 'stopped'}`}>
          <div className="status-dot"></div>
          <span>{isRunning ? 'Running' : 'Stopped'}</span>
        </div>
      </div>

      <div className="control-body">
        <div className="interval-config">
          <label htmlFor="interval">
            ⏱️ Interval (seconds):
          </label>
          <input
            id="interval"
            type="number"
            min="1"
            max="60"
            value={interval}
            onChange={(e) => setInterval(Number(e.target.value))}
            disabled={isRunning || loading}
          />
        </div>

        <div className="action-buttons">
          <button
            className="btn btn-folder"
            onClick={handleLoadFolder}
            disabled={loading || loadingFolder || isRunning}
            title="Load images from test_images folder"
          >
            {loadingFolder ? '⏳ Loading...' : '📁 Load Folder Images'}
          </button>
        </div>

        <div className="control-buttons">
          {!isRunning ? (
            <button
              className="btn btn-start"
              onClick={handleStart}
              disabled={loading}
            >
              {loading ? '⏳ Starting...' : '▶️ Start Simulation'}
            </button>
          ) : (
            <button
              className="btn btn-stop"
              onClick={handleStop}
              disabled={loading}
            >
              {loading ? '⏳ Stopping...' : '⏹️ Stop Simulation'}
            </button>
          )}
        </div>

        {successMessage && (
          <div className="success-message">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="error-message">
            ❌ {error}
          </div>
        )}
      </div>

      <style jsx>{`
        .simulation-control {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
          color: white;
        }

        .control-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }

        .control-header h2 {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border-radius: 20px;
          background: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
        }

        .status-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        .status-indicator.running .status-dot {
          background: #4ade80;
        }

        .status-indicator.stopped .status-dot {
          background: #ef4444;
          animation: none;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .control-body {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .interval-config {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .interval-config label {
          font-weight: 600;
        }

        .interval-config input {
          padding: 8px 12px;
          border-radius: 8px;
          border: none;
          background: rgba(255, 255, 255, 0.9);
          color: #333;
          font-size: 16px;
          width: 80px;
        }

        .interval-config input:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .action-buttons {
          display: flex;
          gap: 12px;
          margin-bottom: 12px;
        }

        .control-buttons {
          display: flex;
          gap: 12px;
        }

        .btn {
          flex: 1;
          padding: 14px 24px;
          border: none;
          border-radius: 10px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .btn-folder {
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
          color: white;
        }

        .btn-folder:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(251, 191, 36, 0.4);
        }

        .btn-start {
          background: linear-gradient(135deg, #4ade80 0%, #22c55e 100%);
          color: white;
        }

        .btn-start:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(74, 222, 128, 0.4);
        }

        .btn-stop {
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          color: white;
        }

        .btn-stop:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(239, 68, 68, 0.4);
        }

        .success-message {
          padding: 12px;
          border-radius: 8px;
          background: rgba(74, 222, 128, 0.2);
          border: 1px solid rgba(74, 222, 128, 0.5);
          animation: slideIn 0.3s ease;
        }

        @keyframes slideIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .error-message {
          padding: 12px;
          border-radius: 8px;
          background: rgba(239, 68, 68, 0.2);
          border: 1px solid rgba(239, 68, 68, 0.5);
        }
      `}</style>
    </div>
  );
}
