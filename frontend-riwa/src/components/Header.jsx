import React from 'react';
import { Waves, Radio, History } from 'lucide-react';

const Header = ({ setShowHistory, showHistory, isBackendOnline }) => {
    const handleHistoryClick = () => {
        setShowHistory(!showHistory);
    };

    return (
        <header className="mb-12">
            <div className="backdrop-blur-xl bg-white/5 rounded-3xl p-8 shadow-2xl border border-white/10">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <div className="relative">
                            <div className="absolute inset-0 bg-blue-500 rounded-2xl blur-xl opacity-50 animate-pulse"></div>
                            <div className="relative bg-linear-to-br from-blue-400 to-cyan-500 p-4 rounded-2xl">
                                <Waves className="w-10 h-10 text-white" strokeWidth={2.5} />
                            </div>
                        </div>
                        <div>
                            <h1 className="text-5xl font-bold bg-linear-to-r from-blue-400 via-cyan-400 to-blue-500 bg-clip-text text-transparent">
                                RIWA
                            </h1>
                            <p className="text-blue-200/80 text-sm font-medium mt-1">
                                Système de surveillance des inondations intelligente
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-3">
                        <div className={`flex items-center space-x-2 px-4 py-2 rounded-full border ${isBackendOnline ? 'bg-green-500/20 border-green-500/30' : 'bg-red-500/20 border-red-500/30'}`}>
                            <Radio className={`w-4 h-4 animate-pulse ${isBackendOnline ? 'text-green-400' : 'text-red-400'}`} />
                            <span className={`text-sm font-semibold ${isBackendOnline ? 'text-green-400' : 'text-red-400'}`}>
                                {isBackendOnline ? 'Système actif' : 'Système hors ligne'}
                            </span>
                        </div>
                        <button
                            onClick={handleHistoryClick}
                            className={`${showHistory ? 'bg-cyan-500/20 border-cyan-400/50' : 'bg-white/5 border-white/20'} hover:bg-white/10 border hover:border-cyan-400/50 p-3 rounded-full transition-all duration-300`}
                            title="Historique des analyses"
                        >
                            <History className={`w-5 h-5 ${showHistory ? 'text-cyan-300' : 'text-cyan-400'}`} />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
