import React from 'react';
import { Droplets, AlertTriangle, RefreshCw } from 'lucide-react';
import { getStatusColor } from '../utils/helpers';

const AnalysisResult = ({ result, onReset }) => {
    return (
        <>
            <div className="backdrop-blur-xl bg-white/5 rounded-3xl p-8 shadow-2xl border border-white/10">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                        <Droplets className="w-6 h-6 text-blue-400" />
                        <h2 className="text-2xl font-bold text-white">Résultat de la segmentation</h2>
                    </div>
                    {onReset && (
                        <button
                            onClick={onReset}
                            className="flex items-center space-x-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm text-cyan-300 transition-colors border border-white/10"
                        >
                            <RefreshCw className="w-4 h-4" />
                            <span>Nouvelle analyse</span>
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {result.original_image && (
                        <div className="relative group h-80 w-full bg-gray-900/40 rounded-xl overflow-hidden border border-white/20 shadow-2xl">
                            <img
                                src={`data:image/png;base64,${result.original_image}`}
                                alt="Original"
                                className="w-full h-full object-fill"
                            />
                            <p className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md text-white text-xs px-2 py-1 rounded border border-white/10">Original</p>
                        </div>
                    )}

                    {result.segmented_image && (
                        <div className="relative group h-80 w-full bg-gray-900/40 rounded-xl overflow-hidden border border-white/20 shadow-2xl">
                            <img
                                src={`data:image/png;base64,${result.segmented_image}`}
                                alt="Segmented"
                                className="w-full h-full object-fill"
                            />
                            <p className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md text-white text-xs px-2 py-1 rounded border border-white/10">Segmenté</p>
                        </div>
                    )}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <p className="text-gray-400 text-sm mb-1">Couverture d’eau</p>
                        <p className="text-2xl font-bold text-cyan-400">
                            {result.water_percentage.toFixed(1)}%
                        </p>
                    </div>
                    <div className={`rounded-xl p-4 border ${getStatusColor(result.status).border} ${result.status === 'CRITIQUE' ? 'bg-red-500/10' : 'bg-green-500/10'
                        }`}>
                        <p className="text-gray-400 text-sm mb-1">Statut</p>
                        <p className={`text-2xl font-bold ${getStatusColor(result.status).Text}`}>
                            {result.status}
                        </p>
                    </div>
                </div>
            </div>

            <div className={`backdrop-blur-xl rounded-3xl p-8 shadow-2xl border ${result.status === 'CRITIQUE'
                ? 'bg-linear-to-br from-red-500/10 to-orange-500/10 border-red-500/30'
                : 'bg-linear-to-br from-green-500/10 to-emerald-500/10 border-green-500/30'
                }`}>
                <div className="flex items-center space-x-3 mb-4">
                    <AlertTriangle className={`w-6 h-6 ${result.status === 'CRITIQUE' ? 'text-red-400' : 'text-green-400'}`} />
                    <h2 className="text-2xl font-bold text-white">Rapport d'alerte AI</h2>
                </div>

                <div className={`rounded-xl p-6 ${result.status === 'CRITIQUE'
                    ? 'bg-red-500/10 border border-red-500/30'
                    : 'bg-green-500/10 border border-green-500/30'
                    }`}>
                    <p className={`text-lg leading-relaxed ${result.status === 'CRITIQUE' ? 'text-red-200' : 'text-green-200'
                        }`}>
                        {result.ai_alert_report}
                    </p>
                </div>
            </div>
        </>
    );
};

export default AnalysisResult;
