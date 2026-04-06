const API_BASE_URL = 'http://127.0.0.1:5000/api/simulation';

/**
 * Service for managing IoT simulation via backend API
 */
export const simulationService = {
    /**
     * Start the simulation
     * @param {number} interval - Seconds between image processing
     */
    async startSimulation(interval = 5) {
        const response = await fetch(`${API_BASE_URL}/start`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ interval }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to start simulation');
        }

        return response.json();
    },

    /**
     * Stop the running simulation
     */
    async stopSimulation() {
        const response = await fetch(`${API_BASE_URL}/stop`, {
            method: 'POST',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to stop simulation');
        }

        return response.json();
    },

    /**
     * Get current simulation status
     */
    async getStatus() {
        const response = await fetch(`${API_BASE_URL}/status`);

        if (!response.ok) {
            throw new Error('Failed to get status');
        }

        return response.json();
    },

    /**
     * Upload test images for simulation
     * @param {FileList} files - Files to upload
     */
    async uploadImages(files) {
        const formData = new FormData();

        for (let i = 0; i < files.length; i++) {
            formData.append('files[]', files[i]);
        }

        const response = await fetch(`${API_BASE_URL}/upload-images`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to upload images');
        }

        return response.json();
    },

    /**
     * Get list of test images
     */
    async listImages() {
        const response = await fetch(`${API_BASE_URL}/images`);

        if (!response.ok) {
            throw new Error('Failed to list images');
        }

        return response.json();
    },

    /**
     * Delete a specific image
     * @param {string} filename - Name of the file to delete
     */
    async deleteImage(filename) {
        const response = await fetch(`${API_BASE_URL}/images/${filename}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to delete image');
        }

        return response.json();
    },

    /**
     * Delete all test images
     */
    async clearAllImages() {
        const response = await fetch(`${API_BASE_URL}/images/clear`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to clear images');
        }

        return response.json();
    },

    /**
   * Load images from test_images folder on backend
   */
    async loadFolderImages() {
        const response = await fetch(`${API_BASE_URL}/load-folder-images`, {
            method: 'POST',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || error.message || 'Failed to load folder images');
        }

        return response.json();
    },

    /**
     * Subscribe to real-time simulation updates via SSE
     * @param {Function} onMessage - Callback for each update
     * @param {Function} onError - Callback for errors
     * @returns {EventSource} - EventSource instance (call .close() to disconnect)
     */
    subscribeToUpdates(onMessage, onError) {
        const eventSource = new EventSource(`${API_BASE_URL}/stream`);

        eventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                onMessage(data);
            } catch (error) {
                console.error('Failed to parse SSE message:', error);
            }
        };

        eventSource.onerror = (error) => {
            console.error('SSE connection error:', error);
            if (onError) {
                onError(error);
            }
        };

        return eventSource;
    },
};
