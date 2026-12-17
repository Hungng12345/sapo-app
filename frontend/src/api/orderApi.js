import apiClient from './apiClient';

const LOCAL_ORDERS_KEY = 'sapo_local_orders';
const CACHED_SERVER_ORDERS_KEY = 'sapo_cached_server_orders';

const normalizeOrder = (o) => ({
    ...o,
    orderDate: o.orderDate || o.createdAt || o.checkInTime || new Date().toISOString()
});

const getLocalOrders = () => {
    try {
        const data = localStorage.getItem(LOCAL_ORDERS_KEY);
        const parsed = data ? JSON.parse(data) : [];
        return Array.isArray(parsed) ? parsed.map(normalizeOrder) : [];
    } catch {
        return [];
    }
};

const getCachedServerOrders = () => {
    try {
        const data = localStorage.getItem(CACHED_SERVER_ORDERS_KEY);
        const parsed = data ? JSON.parse(data) : [];
        return Array.isArray(parsed) ? parsed.map(normalizeOrder) : [];
    } catch {
        return [];
    }
};

const saveLocalOrder = (order) => {
    try {
        const orders = getLocalOrders();
        orders.unshift(normalizeOrder(order));
        localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
    } catch (e) {
        console.error('Save local order failed:', e);
    }
};

export const orderApi = {
    create: async (orderData) => {
        try {
            return await apiClient.post('/orders', orderData);
        } catch {
            console.warn('[Offline Mode]: Saving order locally due to network failure');
            const nowIso = new Date().toISOString();
            const localOrder = {
                id: Date.now().toString().slice(-6),
                ...orderData,
                orderDate: orderData.orderDate || nowIso,
                createdAt: nowIso,
                isLocal: true
            };
            saveLocalOrder(localOrder);
            return localOrder;
        }
    },
    getAll: async () => {
        try {
            const serverOrders = await apiClient.get('/orders');
            const normalizedServer = (serverOrders || []).map(normalizeOrder);
            try {
                localStorage.setItem(CACHED_SERVER_ORDERS_KEY, JSON.stringify(normalizedServer));
            } catch {}
            const localOrders = getLocalOrders();
            const serverIds = new Set(normalizedServer.map(o => String(o.id)));
            const uniqueLocal = localOrders.filter(o => !serverIds.has(String(o.id)));
            return [...uniqueLocal, ...normalizedServer];
        } catch {
            console.warn('[Offline Mode]: Loading orders from local storage');
            const localOrders = getLocalOrders();
            const cachedServer = getCachedServerOrders();
            const serverIds = new Set(cachedServer.map(o => String(o.id)));
            const uniqueLocal = localOrders.filter(o => !serverIds.has(String(o.id)));
            return [...uniqueLocal, ...cachedServer];
        }
    }
};
