import apiClient from './apiClient';

const STOCK_STORAGE_KEY = 'sapo_local_stock';
const STOCK_HISTORY_KEY = 'sapo_stock_history';

const DEFAULT_STOCK = [
    { id: 1, name: 'Cà phê hạt Arabica Cầu Đất', unit: 'kg', quantity: 24.5, updatedAt: '2026-10-22T08:30:00.000Z' },
    { id: 2, name: 'Cà phê hạt Robusta Đắk Lắk', unit: 'kg', quantity: 32, updatedAt: '2026-10-22T08:35:00.000Z' },
    { id: 3, name: 'Sữa tươi thanh trùng Dalatmilk', unit: 'hộp', quantity: 45, updatedAt: '2026-10-23T07:15:00.000Z' },
    { id: 4, name: 'Sữa đặc Ngôi Sao Phương Nam', unit: 'lon', quantity: 38, updatedAt: '2026-10-21T14:20:00.000Z' },
    { id: 5, name: 'Trà Ô Long thượng hạng', unit: 'kg', quantity: 14, updatedAt: '2026-10-20T09:00:00.000Z' },
    { id: 6, name: 'Trà Đen Lộc Phát', unit: 'kg', quantity: 18, updatedAt: '2026-10-20T09:10:00.000Z' },
    { id: 7, name: 'Bột Matcha Uji Nhật Bản', unit: 'gói', quantity: 8, updatedAt: '2026-10-19T16:45:00.000Z' },
    { id: 8, name: 'Đường nước Hàn Quốc', unit: 'bình', quantity: 12, updatedAt: '2026-10-21T10:30:00.000Z' },
    { id: 9, name: 'Kem béo thực vật Rich\'s', unit: 'hộp', quantity: 9, updatedAt: '2026-10-22T15:00:00.000Z' },
    { id: 10, name: 'Cam vàng Navel Úc', unit: 'kg', quantity: 16, updatedAt: '2026-10-23T06:50:00.000Z' },
    { id: 11, name: 'Thịt bò Mỹ ba chỉ (Lẩu/Nướng)', unit: 'kg', quantity: 15.5, updatedAt: '2026-10-23T07:30:00.000Z' },
    { id: 12, name: 'Tôm sú tươi loại 1', unit: 'kg', quantity: 7.5, updatedAt: '2026-10-23T07:45:00.000Z' }
];

const DEFAULT_HISTORY = [
    { id: 'HIS-101', name: 'Tôm sú tươi loại 1', unit: 'kg', changeQty: 7.5, finalQty: 7.5, type: 'IMPORT', timestamp: '2026-10-23T07:45:00.000Z' },
    { id: 'HIS-102', name: 'Thịt bò Mỹ ba chỉ (Lẩu/Nướng)', unit: 'kg', changeQty: 15.5, finalQty: 15.5, type: 'IMPORT', timestamp: '2026-10-23T07:30:00.000Z' },
    { id: 'HIS-103', name: 'Sữa tươi thanh trùng Dalatmilk', unit: 'hộp', changeQty: 45, finalQty: 45, type: 'IMPORT', timestamp: '2026-10-23T07:15:00.000Z' },
    { id: 'HIS-104', name: 'Cam vàng Navel Úc', unit: 'kg', changeQty: 16, finalQty: 16, type: 'IMPORT', timestamp: '2026-10-23T06:50:00.000Z' },
    { id: 'HIS-105', name: 'Cà phê hạt Robusta Đắk Lắk', unit: 'kg', changeQty: 32, finalQty: 32, type: 'IMPORT', timestamp: '2026-10-22T08:35:00.000Z' }
];

const ensureTimestamps = (list) => {
    return (list || []).map((item, idx) => ({
        ...item,
        updatedAt: item.updatedAt || item.importedAt || DEFAULT_STOCK[idx % DEFAULT_STOCK.length]?.updatedAt || new Date().toISOString()
    }));
};

const getLocalStock = () => {
    try {
        const saved = localStorage.getItem(STOCK_STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) return ensureTimestamps(parsed);
        }
    } catch {}
    localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(DEFAULT_STOCK));
    return [...DEFAULT_STOCK];
};

const saveLocalStock = (items) => {
    try {
        localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(items));
    } catch {}
};

export const getStockHistory = () => {
    try {
        const saved = localStorage.getItem(STOCK_HISTORY_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch {}
    localStorage.setItem(STOCK_HISTORY_KEY, JSON.stringify(DEFAULT_HISTORY));
    return [...DEFAULT_HISTORY];
};

export const addStockHistoryEntry = (entry) => {
    try {
        const current = getStockHistory();
        const newEntry = {
            id: 'HIS-' + Date.now() + '-' + Math.floor(Math.random() * 100),
            timestamp: entry.timestamp || new Date().toISOString(),
            ...entry
        };
        const updated = [newEntry, ...current.slice(0, 99)];
        localStorage.setItem(STOCK_HISTORY_KEY, JSON.stringify(updated));
        return updated;
    } catch {
        return [];
    }
};

export const inventoryApi = {
    getAll: async () => {
        try {
            const res = await apiClient.get('/inventory');
            if (Array.isArray(res)) {
                const localMap = new Map(getLocalStock().map(i => [i.id || i.name, i.updatedAt]));
                const merged = res.map((r, idx) => ({
                    ...r,
                    updatedAt: r.updatedAt || localMap.get(r.id) || localMap.get(r.name) || DEFAULT_STOCK[idx % DEFAULT_STOCK.length]?.updatedAt || new Date().toISOString()
                }));
                saveLocalStock(merged);
                return merged;
            }
            return getLocalStock();
        } catch {
            return getLocalStock();
        }
    },
    importItem: async (item) => {
        const timestamp = item.updatedAt || new Date().toISOString();
        const itemWithTime = { ...item, updatedAt: timestamp };

        try {
            const saved = await apiClient.post('/inventory', itemWithTime);
            const current = getLocalStock();
            const targetId = saved?.id || item.id;
            const existing = current.find(i => i.id === targetId);
            const finalQty = saved?.quantity != null ? Number(saved.quantity) : Number(item.quantity);
            const updated = existing
                ? current.map(i => i.id === targetId ? { ...i, ...itemWithTime, ...(saved || {}), quantity: finalQty, updatedAt: timestamp } : i)
                : [{ ...itemWithTime, ...(saved || {}), id: targetId || Date.now(), quantity: finalQty, updatedAt: timestamp }, ...current];
            saveLocalStock(updated);

            const isNewImport = !item.id;
            const changeQty = isNewImport
                ? Number(item.quantity)
                : (existing ? Number((finalQty - existing.quantity).toFixed(2)) : finalQty);

            addStockHistoryEntry({
                name: saved?.name || item.name,
                unit: saved?.unit || item.unit,
                changeQty,
                finalQty,
                type: isNewImport ? 'IMPORT' : (item.isQuickAdjust ? 'ADJUST' : 'UPDATE'),
                timestamp
            });

            return { ...(saved || item), quantity: finalQty, updatedAt: timestamp };
        } catch {
            const current = getLocalStock();
            if (item.id) {
                const existing = current.find(i => i.id === item.id);
                const updated = current.map(i => i.id === item.id ? { ...i, ...itemWithTime } : i);
                saveLocalStock(updated);

                addStockHistoryEntry({
                    name: item.name,
                    unit: item.unit,
                    changeQty: existing ? Number((item.quantity - existing.quantity).toFixed(2)) : Number(item.quantity),
                    finalQty: Number(item.quantity),
                    type: item.isQuickAdjust ? 'ADJUST' : 'UPDATE',
                    timestamp
                });
                return itemWithTime;
            } else {
                const existingByName = current.find(i => i.name.toLowerCase() === (item.name || '').toLowerCase());
                if (existingByName) {
                    const nextQty = Number((Number(existingByName.quantity || 0) + Number(item.quantity || 0)).toFixed(2));
                    const updated = current.map(i => i.id === existingByName.id ? {
                        ...i,
                        quantity: nextQty,
                        unit: item.unit || i.unit,
                        updatedAt: timestamp
                    } : i);
                    saveLocalStock(updated);

                    addStockHistoryEntry({
                        name: existingByName.name,
                        unit: item.unit || existingByName.unit,
                        changeQty: Number(item.quantity),
                        finalQty: nextQty,
                        type: 'IMPORT',
                        timestamp
                    });
                    return { ...existingByName, quantity: nextQty, updatedAt: timestamp };
                }
                const newItem = { ...itemWithTime, id: Date.now() };
                saveLocalStock([newItem, ...current]);

                addStockHistoryEntry({
                    name: newItem.name,
                    unit: newItem.unit,
                    changeQty: Number(newItem.quantity),
                    finalQty: Number(newItem.quantity),
                    type: 'IMPORT',
                    timestamp
                });
                return newItem;
            }
        }
    },
    delete: async (id) => {
        try {
            await apiClient.delete(`/inventory/${id}`);
        } catch {}
        const current = getLocalStock().filter(i => i.id !== id);
        saveLocalStock(current);
        return true;
    },
    getAreas: () => apiClient.get('/inventory/areas'),
    getTableCounts: () => apiClient.get('/inventory/table-counts'),
    saveSetup: (config) => apiClient.post('/inventory/setup', config)
};
