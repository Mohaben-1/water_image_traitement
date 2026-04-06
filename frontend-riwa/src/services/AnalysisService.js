import { supabase } from "../supabaseClient";
import axios from 'axios';

export const fetchAnalysisHistory = async () => {
    const { data, error } = await supabase
        .from('analyses')
        .select('*')
        .order('analyzed_at', { ascending: false });

    if (error) throw error;
    return data || [];
};

export const saveAnalysisToDatabase = async (analysisData, originalFilename, originalImageBase64) => {
    const { data, error } = await supabase.from('analyses').insert([
        {
            water_percentage: analysisData.water_percentage,
            status: analysisData.status,
            ai_alert_report: analysisData.ai_alert_report,
            segmented_image: analysisData.segmented_image,
            original_image: originalImageBase64,
            original_filename: originalFilename || 'image.jpg'
        },
    ]);

    if (error) throw error;
};

export const deleteAnalysis = async (id) => {
    const { data, error } = await supabase.from('analyses').delete().eq('id', id);
    if (error) throw error;
};

export const deleteAllAnalysis = async () => {
    const { data, error } = await supabase.from('analyses').delete().neq('id', 0);
    if (error) throw error;
};

export const checkBackendHealth = async () => {
    try {
        const response = await axios.get('http://127.0.0.1:5000/health');
        return response.data.status === 'online';
    } catch (error) {
        return false;
    }
}