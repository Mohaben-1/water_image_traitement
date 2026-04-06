import React from 'react';
import { Activity, Droplets, AlertTriangle, CheckCircle } from 'lucide-react';
import { getStatusColor } from '../utils/helpers';

const StatsOverview = ({ analysisHistory, result }) => {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="backdrop-blur-xl bg-linear-to-br from-blue-500/10 to-cyan-500/10 rounded-2xl p-6 shadow-xl border border-blue-500/20">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-blue-200/70 text-sm font-medium mb-1">Total des analyses</p>
                        <p className="text-3xl font-bold text-white">
                            {analysisHistory.length}
                        </p>
                    </div>
                    <div className="bg-blue-500/20 p-4 rounded-xl">
                        <Activity className="w-8 h-8 text-blue-400" />
                    </div>
                </div>
            </div>

            <div className="backdrop-blur-xl bg-linear-to-br from-purple-500/10 to-pink-500/10 rounded-2xl p-6 shadow-xl border border-purple-500/20">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-purple-200/70 text-sm font-medium mb-1">Détection de l'eau</p>
                        <p className="text-3xl font-bold text-white">
                            {result ? `${result.water_percentage.toFixed(1)}%` : '--'}
                        </p>
                    </div>
                    <div className="bg-purple-500/20 p-4 rounded-xl">
                        <Droplets className="w-8 h-8 text-purple-400" />
                    </div>
                </div>
            </div>

            <div className={`backdrop-blur-xl bg-linear-to-br ${result ? getStatusColor(result.status).bg : 'from-slate-500/10 to-gray-500/10'} rounded-2xl p-6 shadow-xl border ${result ? getStatusColor(result.status).border : 'border-slate-500/20'}`}>
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-gray-200/70 text-sm font-medium mb-1">Statut du système</p>
                        <p className={`text-2xl font-bold ${result ? getStatusColor(result.status).Text : 'text-gray-400'}`}>
                            {result ? result.status : 'EN ATTENTE'}
                        </p>
                    </div>
                    <div className={`${result && result.status === 'CRITIQUE' ? 'bg-red-500/20' : 'bg-green-500/20'} p-4 rounded-xl`}>
                        {result && result.status === 'CRITIQUE' ? (
                            <AlertTriangle className="w-8 h-8 text-red-400" />
                        ) : (
                            <CheckCircle className="w-8 h-8 text-green-400" />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StatsOverview;