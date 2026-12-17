import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const ShiftContext = createContext();

export function ShiftProvider({ children }) {
    const { currentUser, switchUser } = useAuth();
    const { addToast } = useToast();

    const [currentShift, setCurrentShift] = useState(() => {
        try {
            const saved = localStorage.getItem('sapo_current_shift');
            const parsed = saved ? JSON.parse(saved) : null;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.id && parsed.startTime) {
                return parsed;
            }
        } catch {}

        const todayStart = new Date();
        todayStart.setHours(7, 0, 0, 0);
        return {
            id: 'CA-' + Date.now().toString(36).toUpperCase(),
            shiftName: 'Ca trực hiện tại',
            cashierId: currentUser?.id || 'usr-1',
            cashierName: currentUser?.name || 'Nguyễn Văn Quản Lý',
            startTime: todayStart.toISOString(),
            openingCash: 1000000,
            status: 'OPEN'
        };
    });

    const [shiftHistory, setShiftHistory] = useState(() => {
        try {
            const saved = localStorage.getItem('sapo_shift_history');
            const parsed = saved ? JSON.parse(saved) : null;
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        if (currentShift) {
            localStorage.setItem('sapo_current_shift', JSON.stringify(currentShift));
        }
    }, [currentShift]);

    useEffect(() => {
        localStorage.setItem('sapo_shift_history', JSON.stringify(shiftHistory));
    }, [shiftHistory]);

    useEffect(() => {
        if (!currentUser) return;
        setCurrentShift(prev => {
            if (!prev || prev.cashierId === currentUser.id) return prev;
            return {
                ...prev,
                cashierId: currentUser.id,
                cashierName: currentUser.name
            };
        });
    }, [currentUser]);

    const closeAndHandoverShift = useCallback((handoverData) => {
        const {
            actualCash,
            retainedCash,
            nextCashier,
            handoverNote,
            summary
        } = handoverData;

        const closedShiftRecord = {
            ...currentShift,
            endTime: new Date().toISOString(),
            status: 'CLOSED',
            actualCash: Number(actualCash || 0),
            retainedCash: Number(retainedCash || 0),
            nextCashierId: nextCashier?.id,
            nextCashierName: nextCashier?.name,
            handoverNote: handoverNote || '',
            summary: summary || {}
        };

        setShiftHistory(prev => [closedShiftRecord, ...prev]);

        const newShift = {
            id: 'CA-' + Date.now().toString(36).toUpperCase(),
            shiftName: 'Ca trực mới',
            cashierId: nextCashier?.id || currentShift.cashierId,
            cashierName: nextCashier?.name || currentShift.cashierName,
            startTime: new Date().toISOString(),
            openingCash: Number(retainedCash ?? 1000000),
            status: 'OPEN'
        };

        setCurrentShift(newShift);

        if (nextCashier) {
            switchUser(nextCashier.id, nextCashier.pin);
        }

        addToast(`Đã kết ca và bàn giao thành công cho ${nextCashier?.name || 'ca tiếp theo'}!`, 'success');
        return { success: true, closedShift: closedShiftRecord, newShift };
    }, [currentShift, switchUser, addToast]);

    return (
        <ShiftContext.Provider value={{
            currentShift,
            shiftHistory,
            setCurrentShift,
            closeAndHandoverShift
        }}>
            {children}
        </ShiftContext.Provider>
    );
}

export function useShift() {
    const context = useContext(ShiftContext);
    if (!context) {
        throw new Error('useShift must be used within a ShiftProvider');
    }
    return context;
}
