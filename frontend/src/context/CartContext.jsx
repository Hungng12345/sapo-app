import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

const loadSavedCarts = () => {
    try {
        const saved = localStorage.getItem('sapo_table_carts');
        const parsed = saved ? JSON.parse(saved) : null;
        return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch {
        return {};
    }
};

const loadSavedCheckInTimes = () => {
    try {
        const savedTimes = localStorage.getItem('sapo_table_checkin_times');
        const parsedTimes = savedTimes ? JSON.parse(savedTimes) : {};
        const savedCarts = localStorage.getItem('sapo_table_carts');
        const parsedCarts = savedCarts ? JSON.parse(savedCarts) : {};

        // Only keep checkInTimes for tables that actually have active saved items
        const validTimes = {};
        if (parsedCarts && typeof parsedCarts === 'object') {
            Object.keys(parsedCarts).forEach(key => {
                const cart = parsedCarts[key];
                if (Array.isArray(cart) && cart.length > 0) {
                    validTimes[key] = parsedTimes[key] || new Date().toISOString();
                }
            });
        }
        localStorage.setItem('sapo_table_checkin_times', JSON.stringify(validTimes));
        return validTimes;
    } catch {
        return {};
    }
};

export const CartProvider = ({ children }) => {
    const [savedCarts, setSavedCarts] = useState(loadSavedCarts);
    const [tableCarts, setTableCarts] = useState(loadSavedCarts);
    const [tableCheckInTimes, setTableCheckInTimes] = useState(loadSavedCheckInTimes);

    // Automatically clean up any orphan check-in timer if the table has no active or saved items
    useEffect(() => {
        setTableCheckInTimes(prevTimes => {
            let changed = false;
            const nextTimes = { ...prevTimes };
            Object.keys(nextTimes).forEach(key => {
                const hasActive = tableCarts[key] && tableCarts[key].length > 0;
                const hasSaved = savedCarts[key] && savedCarts[key].length > 0;
                if (!hasActive && !hasSaved) {
                    delete nextTimes[key];
                    changed = true;
                }
            });
            if (changed) {
                localStorage.setItem('sapo_table_checkin_times', JSON.stringify(nextTimes));
                return nextTimes;
            }
            return prevTimes;
        });
    }, [tableCarts, savedCarts]);

    const ensureCheckInTime = (cartKey, forceFresh = false) => {
        setTableCheckInTimes(prevTimes => {
            if (forceFresh || !prevTimes[cartKey]) {
                const checkInTime = new Date().toISOString();
                const nextTimes = { ...prevTimes, [cartKey]: checkInTime };
                localStorage.setItem('sapo_table_checkin_times', JSON.stringify(nextTimes));
                return nextTimes;
            }
            return prevTimes;
        });
    };

    const addToCart = (cartKey, product) => {
        const isFirstItem = (!tableCarts[cartKey] || tableCarts[cartKey].length === 0) &&
                            (!savedCarts[cartKey] || savedCarts[cartKey].length === 0);
        ensureCheckInTime(cartKey, isFirstItem);

        setTableCarts(prev => {
            const currentCart = prev[cartKey] || [];
            const existingItem = currentCart.find(item => (item.menuItemId || item.id) === product.id && !(item.note || '') && !item.customModifiers);
            const unitBasePrice = Number(product.basePrice ?? product.price) || 0;

            const updatedCart = existingItem
                ? currentCart.map(item => item.id === existingItem.id ? { ...item, quantity: item.quantity + 1 } : item)
                : [...currentCart, {
                    id: currentCart.some(i => i.id === product.id) ? `${product.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` : product.id,
                    menuItemId: product.id,
                    name: product.name,
                    basePrice: unitBasePrice,
                    price: unitBasePrice,
                    extraPrice: 0,
                    discount: 0,
                    imageUrl: product.imageUrl || '',
                    category: product.category || '',
                    isFood: product.isFood || false,
                    quantity: 1,
                    note: ''
                }];

            return { ...prev, [cartKey]: updatedCart };
        });
    };

    const updateQuantity = (cartKey, id, delta) => {
        setTableCarts(prev => {
            const currentCart = prev[cartKey] || [];
            const item = currentCart.find(cartItem => cartItem.id === id);
            if (!item) return prev;

            const updatedCart = (item.quantity === 1 && delta === -1) || (item.quantity + delta <= 0)
                ? currentCart.filter(cartItem => cartItem.id !== id)
                : currentCart.map(cartItem => cartItem.id === id ? { ...cartItem, quantity: cartItem.quantity + delta } : cartItem);

            if (updatedCart.length === 0) {
                setTableCheckInTimes(prevTimes => {
                    const nextTimes = { ...prevTimes };
                    delete nextTimes[cartKey];
                    localStorage.setItem('sapo_table_checkin_times', JSON.stringify(nextTimes));
                    return nextTimes;
                });
            }

            return { ...prev, [cartKey]: updatedCart };
        });
    };

    const updateItemDetails = (cartKey, itemId, updates = {}) => {
        setTableCarts(prev => {
            const currentCart = prev[cartKey] || [];
            const updatedCart = currentCart.map(item => {
                if (item.id === itemId) {
                    const basePrice = item.basePrice ?? Math.max(0, (item.price || 0) - (item.extraPrice || 0));
                    const extraPrice = updates.extraPrice !== undefined ? Number(updates.extraPrice || 0) : Number(item.extraPrice || 0);
                    const finalUnitPrice = basePrice + extraPrice;
                    return {
                        ...item,
                        ...updates,
                        basePrice,
                        extraPrice,
                        price: finalUnitPrice
                    };
                }
                return item;
            });
            return { ...prev, [cartKey]: updatedCart };
        });
    };

    const updateItemNote = (cartKey, itemId, note) => {
        updateItemDetails(cartKey, itemId, { note });
    };

    const saveCart = (cartKey) => {
        const cart = tableCarts[cartKey] || [];
        setSavedCarts(prev => {
            const next = { ...prev, [cartKey]: cart };
            localStorage.setItem('sapo_table_carts', JSON.stringify(next));
            return next;
        });
    };

    const isCartSaved = (cartKey) => {
        const current = tableCarts[cartKey] || [];
        const saved = savedCarts[cartKey] || [];
        return JSON.stringify(current) === JSON.stringify(saved);
    };

    const clearCart = (cartKey) => {
        setTableCarts(prev => ({ ...prev, [cartKey]: [] }));
        setSavedCarts(prev => {
            const next = { ...prev, [cartKey]: [] };
            localStorage.setItem('sapo_table_carts', JSON.stringify(next));
            return next;
        });
        setTableCheckInTimes(prev => {
            const next = { ...prev };
            delete next[cartKey];
            localStorage.setItem('sapo_table_checkin_times', JSON.stringify(next));
            return next;
        });
    };

    const discardUnsavedCart = (cartKey) => {
        const saved = savedCarts[cartKey] || [];
        setTableCarts(prev => ({ ...prev, [cartKey]: [...saved] }));
        if (saved.length === 0) {
            setTableCheckInTimes(prevTimes => {
                const nextTimes = { ...prevTimes };
                delete nextTimes[cartKey];
                localStorage.setItem('sapo_table_checkin_times', JSON.stringify(nextTimes));
                return nextTimes;
            });
        }
    };

    const moveCart = (fromKey, toKey) => {
        const fromCart = (tableCarts[fromKey]?.length > 0 ? tableCarts[fromKey] : savedCarts[fromKey]) || [];

        setTableCarts(prev => {
            const next = { ...prev };
            next[toKey] = [...fromCart];
            delete next[fromKey];
            return next;
        });
        setSavedCarts(prev => {
            const next = { ...prev };
            next[toKey] = [...fromCart];
            delete next[fromKey];
            localStorage.setItem('sapo_table_carts', JSON.stringify(next));
            return next;
        });
        setTableCheckInTimes(prev => {
            const next = { ...prev };
            if (prev[fromKey]) {
                next[toKey] = prev[fromKey];
                delete next[fromKey];
                localStorage.setItem('sapo_table_checkin_times', JSON.stringify(next));
            }
            return next;
        });
    };

    const mergeCart = (fromKey, toKey) => {
        const mergeList = (targetList, sourceList) => {
            const combined = (targetList || []).map(item => ({ ...item, menuItemId: item.menuItemId || item.id }));
            (sourceList || []).forEach((item, idx) => {
                const itemMenuId = item.menuItemId || item.id;
                const existingIndex = combined.findIndex(i =>
                    (i.menuItemId || i.id) === itemMenuId &&
                    (i.note || '') === (item.note || '') &&
                    Number(i.price || 0) === Number(item.price || 0)
                );
                if (existingIndex >= 0) {
                    combined[existingIndex] = {
                        ...combined[existingIndex],
                        quantity: combined[existingIndex].quantity + item.quantity
                    };
                } else {
                    const hasIdConflict = combined.some(i => i.id === item.id);
                    combined.push({
                        ...item,
                        menuItemId: itemMenuId,
                        id: hasIdConflict ? `${itemMenuId}_m_${Date.now()}_${idx}` : item.id
                    });
                }
            });
            return combined;
        };

        const fromCart = (tableCarts[fromKey]?.length > 0 ? tableCarts[fromKey] : savedCarts[fromKey]) || [];
        const toCart = (tableCarts[toKey]?.length > 0 ? tableCarts[toKey] : savedCarts[toKey]) || [];
        const merged = mergeList(toCart, fromCart);

        setTableCarts(prev => {
            const next = { ...prev };
            next[toKey] = merged;
            delete next[fromKey];
            return next;
        });

        setSavedCarts(prev => {
            const next = { ...prev };
            next[toKey] = merged;
            delete next[fromKey];
            localStorage.setItem('sapo_table_carts', JSON.stringify(next));
            return next;
        });

        setTableCheckInTimes(prev => {
            const next = { ...prev };
            const fromTime = prev[fromKey];
            const toTime = prev[toKey];
            let finalTime = toTime || fromTime;
            if (fromTime && toTime) {
                finalTime = new Date(fromTime) < new Date(toTime) ? fromTime : toTime;
            }
            if (finalTime) {
                next[toKey] = finalTime;
            }
            delete next[fromKey];
            localStorage.setItem('sapo_table_checkin_times', JSON.stringify(next));
            return next;
        });
    };

    const deductItemsFromCart = (cartKey, itemsToDeduct = []) => {
        const updateCartList = (currentCart) => {
            let updatedCart = (currentCart || []).map(i => ({ ...i }));
            itemsToDeduct.forEach(dItem => {
                const existingIndex = updatedCart.findIndex(i => i.id === dItem.id && (i.note || '') === (dItem.note || ''));
                if (existingIndex >= 0) {
                    const existing = updatedCart[existingIndex];
                    if (existing.quantity <= dItem.quantity) {
                        updatedCart.splice(existingIndex, 1);
                    } else {
                        updatedCart[existingIndex] = {
                            ...existing,
                            quantity: existing.quantity - dItem.quantity
                        };
                    }
                }
            });
            return updatedCart;
        };

        setTableCarts(prev => {
            const updated = updateCartList(prev[cartKey] || []);
            if (updated.length === 0) {
                setTableCheckInTimes(prevTimes => {
                    const nextTimes = { ...prevTimes };
                    delete nextTimes[cartKey];
                    localStorage.setItem('sapo_table_checkin_times', JSON.stringify(nextTimes));
                    return nextTimes;
                });
            }
            return { ...prev, [cartKey]: updated };
        });

        setSavedCarts(prev => {
            const updated = updateCartList(prev[cartKey] || []);
            const next = { ...prev, [cartKey]: updated };
            localStorage.setItem('sapo_table_carts', JSON.stringify(next));
            return next;
        });
    };

    const addSplitItemsToCart = (targetKey, itemsToAdd = []) => {
        setTableCheckInTimes(prevTimes => {
            if (!prevTimes[targetKey]) {
                const checkInTime = new Date().toISOString();
                const nextTimes = { ...prevTimes, [targetKey]: checkInTime };
                localStorage.setItem('sapo_table_checkin_times', JSON.stringify(nextTimes));
                return nextTimes;
            }
            return prevTimes;
        });

        const appendList = (currentCart) => {
            let updatedCart = (currentCart || []).map(i => ({ ...i }));
            itemsToAdd.forEach(sItem => {
                const existingIndex = updatedCart.findIndex(i => i.id === sItem.id && (i.note || '') === (sItem.note || ''));
                if (existingIndex >= 0) {
                    updatedCart[existingIndex] = {
                        ...updatedCart[existingIndex],
                        quantity: updatedCart[existingIndex].quantity + sItem.quantity
                    };
                } else {
                    updatedCart.push({ ...sItem });
                }
            });
            return updatedCart;
        };

        setTableCarts(prev => {
            const updated = appendList(prev[targetKey] || []);
            return { ...prev, [targetKey]: updated };
        });

        setSavedCarts(prev => {
            const updated = appendList(prev[targetKey] || []);
            const next = { ...prev, [targetKey]: updated };
            localStorage.setItem('sapo_table_carts', JSON.stringify(next));
            return next;
        });
    };

    return (
        <CartContext.Provider value={{
            tableCarts,
            savedCarts,
            tableCheckInTimes,
            ensureCheckInTime,
            addToCart,
            updateQuantity,
            updateItemDetails,
            updateItemNote,
            saveCart,
            isCartSaved,
            clearCart,
            discardUnsavedCart,
            moveCart,
            mergeCart,
            deductItemsFromCart,
            addSplitItemsToCart
        }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => useContext(CartContext);

