import React, { useState } from 'react';
import { BarChart3, Loader2, History, Clock, Trash2 } from 'lucide-react';
import { getStatusColor } from '../utils/helpers';

const HistoryView = ({ analysisHistory, historyLoading, deleteAnalysis, onViewAnalysis, setShowHistory, onDeleteAll }) => {
    const [statusFilter, setStatusFilter] = useState('all');

    const filteredHistory = statusFilter === 'all'
        ? analysisHistory
        : analysisHistory.filter(item => item.status === statusFilter);

    return (
        <div className="space-y-6">
            <div className="backdrop-blur-xl bg-white/5 rounded-3xl p-8 shadow-2xl border border-white/10">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                        <BarChart3 className="w-6 h-6 text-cyan-400" />
                        <h2 className="text-3xl font-bold text-white">Historique des analyses</h2>
                    </div>
                    <div className="flex items-center space-x-3">
                        {onDeleteAll && analysisHistory.length > 0 && (
                            <button
                                onClick={onDeleteAll}
                                className="flex items-center space-x-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-sm text-red-400 transition-colors border border-red-500/20 mr-4"
                            >
                                <Trash2 className="w-4 h-4" />
                                <span>Supprimer tout</span>
                            </button>
                        )}
                        <div className="flex items-center space-x-2 bg-white/5 rounded-lg border border-white/20 p-1">
                            <button
                                onClick={() => setStatusFilter('all')}
                                className={`px-4 py-2 rounded-md transition-all ${statusFilter === 'all' ? 'bg-cyan-500 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                Tous
                            </button>
                            <button
                                onClick={() => setStatusFilter('CRITIQUE')}
                                className={`px-4 py-2 rounded-md transition-all ${statusFilter === 'CRITIQUE' ? 'bg-red-500 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                Critique
                            </button>
                            <button
                                onClick={() => setStatusFilter('NORMAL')}
                                className={`px-4 py-2 rounded-md transition-all ${statusFilter === 'NORMAL' ? 'bg-green-500 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                Normal
                            </button>
                        </div>
                    </div>
                </div>

                {historyLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
                    </div>
                ) : filteredHistory.length === 0 ? (
                    <div className="text-center py-12">
                        <History className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                        <p className="text-gray-400 text-lg">Aucune analyse trouvée</p>
                    </div>
                ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                        {filteredHistory.map((analysis) => (
                            <div key={analysis.id} className="backdrop-blur-sm bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all group">
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center space-x-3 mb-2">
                                            <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor(analysis.status).badge}`}>
                                                {analysis.status}
                                            </span>
                                            <span className="text-gray-400 text-sm flex items-center space-x-1">
                                                <Clock className="w-4 h-4" />
                                                <span>{new Date(analysis.analyzed_at).toLocaleDateString()} {new Date(analysis.analyzed_at).toLocaleTimeString()}</span>
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-white font-medium">{analysis.original_filename}</p>
                                                <p className="text-gray-400 text-sm">Couverture d'eau: {analysis.water_percentage.toFixed(1)}%</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-3 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
                                        <button
                                            onClick={() => deleteAnalysis(analysis.id)}
                                            className="p-2 hover:bg-white/10 rounded-full transition-colors"
                                            title="Delete Analysis"
                                        >
                                            <Trash2 className="w-5 h-5 text-red-400 hover:text-red-300" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <button
                onClick={() => setShowHistory(false)}
                className="w-full bg-linear-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 shadow-lg hover:shadow-cyan-500/50"
            >
                Retour à l'analyse
            </button>
        </div>
    );
};

export default HistoryView;