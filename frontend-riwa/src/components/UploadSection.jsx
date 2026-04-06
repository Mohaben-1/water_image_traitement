import React, { useRef, useState } from 'react';
import { Upload, FileImage, Image as ImageIcon, Loader2, TrendingUp, AlertTriangle } from 'lucide-react';

const UploadSection = ({
    selectedFile,
    previewUrl,
    loading,
    error,
    onFileSelect,
    handleAnalyze
}) => {
    const fileInputRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) onFileSelect(file);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) onFileSelect(file);
    };

    return (
        <div className="space-y-6">
            <div className="backdrop-blur-xl bg-white/5 rounded-3xl p-8 shadow-2xl border border-white/10">
                <div className="flex items-center space-x-3 mb-6">
                    <Upload className="w-6 h-6 text-cyan-400" />
                    <h2 className="text-2xl font-bold text-white">Téléverser une image de rivière</h2>
                </div>

                <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 ${isDragging
                        ? 'border-cyan-400 bg-cyan-500/10 scale-105'
                        : 'border-white/20 hover:border-cyan-400/50 hover:bg-white/5'
                        }`}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                    />

                    {previewUrl ? (
                        <div className="space-y-4">
                            <img
                                src={previewUrl}
                                alt="Preview"
                                className="max-h-64 mx-auto rounded-xl shadow-2xl border border-white/20"
                            />
                            <div className="flex items-center justify-center space-x-2 text-cyan-400">
                                <FileImage className="w-5 h-5" />
                                <span className="font-medium">{selectedFile?.name}</span>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="bg-linear-to-br from-cyan-500/20 to-blue-500/20 w-20 h-20 rounded-full flex items-center justify-center mx-auto">
                                <ImageIcon className="w-10 h-10 text-cyan-400" />
                            </div>
                            <div>
                                <p className="text-white font-semibold text-lg mb-2">
                                    Déposez votre image ici
                                </p>
                                <p className="text-gray-400 text-sm">
                                    ou cliquez pour parcourir les fichiers
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                <button
                    onClick={handleAnalyze}
                    disabled={!selectedFile || loading}
                    className="w-full mt-6 bg-linear-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold py-4 px-6 rounded-xl transition-all duration-300 shadow-lg hover:shadow-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center space-x-3"
                >
                    {loading ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span>Analyse en cours...</span>
                        </>
                    ) : (
                        <>
                            <TrendingUp className="w-5 h-5" />
                            <span>Analyser l'image</span>
                        </>
                    )}
                </button>

                {error && (
                    <div className="mt-4 bg-red-500/20 border border-red-500/50 rounded-xl p-4 flex items-start space-x-3">
                        <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        <p className="text-red-300 text-sm">{error}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default UploadSection;
