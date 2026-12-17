import apiClient from './apiClient';

const LOCAL_KEY = 'sapo_reservations';

const getLocalReservations = () => {
    try {
        const saved = localStorage.getItem(LOCAL_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch {
        return [];
    }
};

const saveLocalReservations = (items, shouldNotify = true) => {
    try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
        if (shouldNotify) {
            window.dispatchEvent(new CustomEvent('sapo_reservations_updated'));
        }
    } catch (e) {
        console.error('Failed to save reservations locally:', e);
    }
};

export const reservationApi = {
    getAll: async () => {
        try {
            const serverData = await apiClient.get('/reservations');
            if (Array.isArray(serverData)) {
                // Đồng bộ cache cục bộ không phát lặp sự kiện
                saveLocalReservations(serverData, false);
                return serverData;
            }
            return getLocalReservations();
        } catch (error) {
            console.warn('[Offline Mode]: Loading reservations from localStorage:', error.message);
            return getLocalReservations();
        }
    },

    create: async (reservationData) => {
        try {
            const result = await apiClient.post('/reservations', reservationData);
            const current = getLocalReservations();
            const updated = [result, ...current.filter(r => String(r.id) !== String(result.id))];
            saveLocalReservations(updated);
            return result;
        } catch (error) {
            console.warn('[Offline Mode]: Saving reservation locally:', error.message);
            const fallback = {
                id: 'OFFLINE-' + Date.now().toString().slice(-5),
                ...reservationData,
                createdAt: new Date().toISOString()
            };
            const current = getLocalReservations();
            const updated = [fallback, ...current];
            saveLocalReservations(updated);
            return fallback;
        }
    },

    update: async (id, reservationData) => {
        try {
            const result = await apiClient.put(`/reservations/${id}`, reservationData);
            const current = getLocalReservations();
            const updated = current.map(r => String(r.id) === String(id) ? result : r);
            saveLocalReservations(updated);
            return result;
        } catch (error) {
            console.warn('[Offline Mode]: Updating reservation locally:', error.message);
            const current = getLocalReservations();
            const updated = current.map(r => String(r.id) === String(id) ? { ...r, ...reservationData } : r);
            saveLocalReservations(updated);
            return updated.find(r => String(r.id) === String(id));
        }
    },

    updateStatus: async (id, status) => {
        try {
            const result = await apiClient.patch(`/reservations/${id}/status`, { status });
            const current = getLocalReservations();
            const updated = current.map(r => String(r.id) === String(id) ? result : r);
            saveLocalReservations(updated);
            return result;
        } catch (error) {
            console.warn('[Offline Mode]: Updating reservation status locally:', error.message);
            const current = getLocalReservations();
            const updated = current.map(r => String(r.id) === String(id) ? { ...r, status } : r);
            saveLocalReservations(updated);
            return updated.find(r => String(r.id) === String(id));
        }
    },

    delete: async (id) => {
        try {
            await apiClient.delete(`/reservations/${id}`);
        } catch (error) {
            console.warn('[Offline Mode]: Deleting reservation locally:', error.message);
        }
        const current = getLocalReservations();
        const updated = current.filter(r => String(r.id) !== String(id));
        saveLocalReservations(updated);
        return true;
    }
};
