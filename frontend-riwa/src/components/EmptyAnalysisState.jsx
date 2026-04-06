import React from 'react';
import { Activity } from 'lucide-react';

const EmptyAnalysisState = () => {
    return (
        <div className="backdrop-blur-xl bg-white/5 rounded-3xl p-12 shadow-2xl border border-white/10 text-center">
            <div className="bg-linear-to-br from-blue-500/20 to-cyan-500/20 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                <Activity className="w-12 h-12 text-blue-400" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">
                Prêt à analyser
            </h3>
            <p className="text-gray-400">
                Téléchargez une image d'un cours d'eau pour commencer l'analyse de la détection des inondations
            </p>
        </div>
    );
};

export default EmptyAnalysisState;
