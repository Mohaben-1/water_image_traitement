import { useState, useEffect } from "react"
import { fetchAnalysisHistory, saveAnalysisToDatabase, deleteAllAnalysis, deleteAnalysis, checkBackendHealth } from "./services/AnalysisService"

import Header from "./components/Header"
import Footer from "./components/Footer"
import HistoryView from "./components/HistoryView"
import SimulationDashboard from "./components/SimulationDashboard"

function App() {
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [isBackendHealthy, setIsBackendHealthy] = useState(false);

  useEffect(() => {
    loadHistory();
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      const data = await fetchAnalysisHistory();
      setAnalysisHistory(data);
    } catch (error) {
      console.error('Error Fetching History', error);
    } finally {
      setHistoryLoading(false);
    }
  };

  const checkHealth = async () => {
    const status = await checkBackendHealth();
    setIsBackendHealthy(status);
  };

  const handleDeleteAnalysis = async (id) => {
    try {
      await deleteAnalysis(id);
      await loadHistory();
    } catch (error) {
      console.error('Error Deleting Analysis', error);
    }
  };

  const handleDeleteAll = async () => {
    if (window.confirm('Are you sure you want to delete ALL history? This action cannot be undone.')) {
      try {
        await deleteAllAnalysis();
        await loadHistory();
      } catch (error) {
        console.error('Error Deleting All Analysis', error);
      }
    }
  };

  // Called by SimulationMonitor for every image processed during simulation
  const handleSimulationResult = async (simulationData) => {
    try {
      await saveAnalysisToDatabase(
        {
          water_percentage: simulationData.water_percentage,
          status: simulationData.status,
          ai_alert_report: simulationData.ai_alert_report,
          segmented_image: simulationData.segmented_image,
        },
        simulationData.image_name,
        simulationData.original_image
      );
      await loadHistory();
    } catch (error) {
      console.error('Error saving simulation result to history:', error);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-blue-900 to-slate-900 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVybkVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-40"></div>

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-7xl">
        <Header
          setShowHistory={setShowHistory}
          showHistory={showHistory}
          isBackendOnline={isBackendHealthy}
        />

        {showHistory ? (
          <HistoryView
            analysisHistory={analysisHistory}
            historyLoading={historyLoading}
            deleteAnalysis={handleDeleteAnalysis}
            onDeleteAll={handleDeleteAll}
            onViewAnalysis={() => setShowHistory(false)}
            setShowHistory={setShowHistory}
          />
        ) : (
          <SimulationDashboard onSimulationResult={handleSimulationResult} />
        )}

        <Footer />
      </div>
    </div>
  );
}

export default App;
