export const getStatusColor = (status) => {
    if (status === "CRITIQUE") {
        return {
            bg: 'from-red-500/20 to-orange-500/20',
            border: 'border-red-500/50',
            Text: 'text-red-400',
            glow: 'shadow-red-500/50',
            badge: 'bg-red-500/30 text-red-300 border-red-500/30'
        };
    }
    return {
        bg: 'from-green-500/20 to-emerald-500/20',
        border: 'border-green-500/50',
        Text: 'text-green-400',
        glow: 'shadow-green-500/50',
        badge: 'bg-green-500/30 text-green-300 border-green-500/30'
    };
};

export const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = (error) => reject(error);
    });
};