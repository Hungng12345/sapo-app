import apiClient from './apiClient';
import { DEFAULT_MENU } from '../data/defaultMenu';

const MENU_STORAGE_KEY = 'sapo_cached_menu';

const getLocalMenu = () => {
    try {
        const cached = localStorage.getItem(MENU_STORAGE_KEY);
        if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch {}
    return [...DEFAULT_MENU];
};

const saveLocalMenu = (list) => {
    try {
        localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(list));
    } catch {}
};

export const menuApi = {
    getAll: async () => {
        try {
            const res = await apiClient.get('/menu');
            if (Array.isArray(res) && res.length > 0) {
                return res;
            }
            return getLocalMenu();
        } catch {
            return getLocalMenu();
        }
    },

    saveOrUpdate: async (item) => {
        try {
            const saved = await apiClient.post('/menu', item);
            const current = getLocalMenu();
            const targetId = saved?.id || item.id;
            const exists = current.some(i => i.id === targetId);
            const updated = exists
                ? current.map(i => i.id === targetId ? { ...i, ...item, ...(saved || {}) } : i)
                : [{ ...item, ...(saved || {}), id: targetId || Date.now() }, ...current];
            saveLocalMenu(updated);
            return saved || item;
        } catch {
            const current = getLocalMenu();
            if (item.id) {
                const updated = current.map(i => i.id === item.id ? { ...i, ...item } : i);
                saveLocalMenu(updated);
                return item;
            } else {
                const newItem = { ...item, id: Date.now() };
                saveLocalMenu([newItem, ...current]);
                return newItem;
            }
        }
    },

    delete: async (id) => {
        try {
            await apiClient.delete(`/menu/${id}`);
        } catch {}
        const current = getLocalMenu().filter(i => i.id !== id);
        saveLocalMenu(current);
        return true;
    }
};
