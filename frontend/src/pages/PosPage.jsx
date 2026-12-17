import React, { useEffect, useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { orderApi } from '../api/orderApi';
import { inventoryApi } from '../api/inventoryApi';
import { reservationApi } from '../api/reservationApi';
import ProductSection from '../components/ProductSection';
import CartSidebar from '../components/CartSidebar';
import PaymentModal from '../components/PaymentModal';
import { formatCurrency } from '../utils/formatters';
import { printReceiptElement } from '../utils/printHelper';

const DEFAULT_AREAS = [
    'Tầng 1 - Sảnh Cafe',
    'Sân Vườn Cafe',
    'Tầng 2 - Nhà Hàng',
    'Tầng 3 - Phòng VIP',
    'Mang về'
];
const DEFAULT_COUNTS = {
    'Tầng 1 - Sảnh Cafe': 8,
    'Sân Vườn Cafe': 6,
    'Tầng 2 - Nhà Hàng': 6,
    'Tầng 3 - Phòng VIP': 3,
    'Mang về': 1
};

const getLocalDateStr = (value = new Date()) => {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const PAYMENT_LABELS = { CASH: 'Tiền mặt', TRANSFER: 'VietQR', CARD: 'Thẻ / POS' };

export const getSittingDuration = (checkInTime) => {
    if (!checkInTime) return '';
    const now = new Date().getTime();
    const diffMs = Math.max(0, now - new Date(checkInTime).getTime());
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 1) return 'Vừa vào';
    if (minutes < 60) return `${minutes} ph`;
    const hours = Math.floor(minutes / 60);
    const remMins = minutes % 60;
    return `${hours}h ${remMins}ph`;
};

export const formatCheckInTime = (checkInTime) => {
    if (!checkInTime) return '';
    try {
        const d = new Date(checkInTime);
        if (isNaN(d.getTime())) return '';
        return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch {
        return '';
    }
};

export const formatSittingDisplay = (checkInTime) => {
    if (!checkInTime) return '';
    const duration = getSittingDuration(checkInTime);
    const timeStr = formatCheckInTime(checkInTime);
    if (!timeStr) return '';
    if (!duration || duration === 'Vừa vào') {
        return `Vào lúc ${timeStr}`;
    }
    return `Vào ${timeStr} (${duration})`;
};

export default function PosPage({ menu = [], initData, initialTarget, onClearInitialTarget, onOrderingChange }) {
    const {
        tableCarts = {},
        savedCarts = {},
        tableCheckInTimes = {},
        addToCart,
        updateQuantity,
        clearCart,
        isCartSaved
    } = useCart();
    const { addToast } = useToast();
    const { currentUser } = useAuth();

    const [areas, setAreas] = useState(DEFAULT_AREAS);
    const [tableCounts, setTableCounts] = useState(DEFAULT_COUNTS);
    const [activeArea, setActiveArea] = useState(DEFAULT_AREAS[0]);
    const [activeTable, setActiveTable] = useState(null);
    const [receiptData, setReceiptData] = useState(null);
    const receiptRef = useRef(null);
    const [paymentOpen, setPaymentOpen] = useState(false);
    const [paymentInfo, setPaymentInfo] = useState(null);
    const [posTab, setPosTab] = useState('tables'); // 'tables' hoặc 'menu'
    const [mobileCartOpen, setMobileCartOpen] = useState(false);
    const [reservations, setReservations] = useState([]);
    const [, setTicker] = useState(0);

    useEffect(() => {
        if (typeof onOrderingChange === 'function') {
            onOrderingChange(posTab === 'menu');
        }
    }, [posTab, onOrderingChange]);

    const loadReservations = async () => {
        try {
            const list = await reservationApi.getAll().catch(() => {
                const saved = localStorage.getItem('sapo_reservations');
                return saved ? JSON.parse(saved) : [];
            });
            const todayStr = getLocalDateStr();
            const todayRes = (list || []).filter(r => r.status === 'CONFIRMED' && getLocalDateStr(r.reservationTime) === todayStr);
            setReservations(todayRes);
        } catch {
            setReservations([]);
        }
    };

    useEffect(() => {
        if (initialTarget?.area && initialTarget?.table) {
            setActiveArea(initialTarget.area);
            setActiveTable(initialTarget.table);
            setPosTab('menu');
            if (typeof onClearInitialTarget === 'function') {
                onClearInitialTarget();
            }
        }
    }, [initialTarget, onClearInitialTarget]);

    useEffect(() => {
        loadReservations();
        const handleResUpdate = () => loadReservations();
        window.addEventListener('sapo_reservations_updated', handleResUpdate);
        return () => window.removeEventListener('sapo_reservations_updated', handleResUpdate);
    }, []);

    useEffect(() => {
        const loadConfig = async () => {
            try {
                const [areasRes, countsRes] = await Promise.all([
                    inventoryApi.getAreas(),
                    inventoryApi.getTableCounts()
                ]);
                if (areasRes?.length) {
                    setAreas(areasRes);
                    localStorage.setItem('pos_areas_config', JSON.stringify(areasRes));
                    setActiveArea(prev => (areasRes.includes(prev) ? prev : areasRes[0]));
                }
                if (countsRes) {
                    setTableCounts(countsRes);
                    localStorage.setItem('pos_table_counts_config', JSON.stringify(countsRes));
                }
            } catch {
                const savedAreas = localStorage.getItem('pos_areas_config');
                const savedCounts = localStorage.getItem('pos_table_counts_config');
                if (savedAreas) {
                    const parsedAreas = JSON.parse(savedAreas);
                    setAreas(parsedAreas);
                    setActiveArea(prev => (parsedAreas.includes(prev) ? prev : parsedAreas[0]));
                }
                if (savedCounts) setTableCounts(JSON.parse(savedCounts));
            }
        };
        loadConfig();
        window.addEventListener('sapo_config_updated', loadConfig);
        return () => window.removeEventListener('sapo_config_updated', loadConfig);
    }, []);

    useEffect(() => {
        const timer = setInterval(() => {
            setTicker(t => t + 1);
        }, 60000);
        return () => clearInterval(timer);
    }, []);

    const cartKey = (activeArea === 'Mang về' || !activeTable) ? 'Mang về' : `${activeArea} - ${activeTable}`;
    const currentCart = useMemo(() => tableCarts[cartKey] || [], [tableCarts, cartKey]);

    const totalAmount = useMemo(() => {
        return currentCart.reduce((sum, item) => sum + (Number(item.price) || 0) * (item.quantity || 0), 0);
    }, [currentCart]);

    const totalOccupiedCount = useMemo(() => {
        let count = 0;
        areas.forEach(a => {
            const numTables = a === 'Mang về' ? 1 : (tableCounts[a] || 0);
            for (let i = 0; i < numTables; i++) {
                const tName = a === 'Mang về' ? 'Mang về' : `Bàn ${i + 1}`;
                const key = a === 'Mang về' ? 'Mang về' : `${a} - ${tName}`;
                if ((tableCarts[key]?.length > 0) || (savedCarts[key]?.length > 0)) {
                    count++;
                }
            }
        });
        return count;
    }, [areas, tableCounts, tableCarts, savedCarts]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (paymentOpen) setPaymentOpen(false);
                else if (receiptData) setReceiptData(null);
                else if (posTab === 'menu') setPosTab('tables');
            } else if (e.key === 'F1') {
                e.preventDefault();
                if (!activeTable && activeArea !== 'Mang về') {
                    setActiveArea('Mang về');
                    setActiveTable('Mang về');
                }
                setPosTab('menu');
                setTimeout(() => {
                    window.dispatchEvent(new CustomEvent('sapo_focus_search'));
                }, 50);
            } else if (e.key === 'F2') {
                e.preventDefault();
                setPosTab(prev => {
                    if (prev === 'tables') {
                        if (!activeTable && activeArea !== 'Mang về') {
                            setActiveArea('Mang về');
                            setActiveTable('Mang về');
                        }
                        return 'menu';
                    }
                    return 'tables';
                });
            } else if (e.key === 'F4') {
                e.preventDefault();
                if (currentUser?.role === 'STAFF') {
                    addToast('Nhân viên Phục vụ chỉ ghi món và báo bếp. Chuyển ca sang Thu ngân hoặc Quản lý để thu tiền.', 'warning');
                    return;
                }
                if (currentCart.length > 0) {
                    setPaymentInfo({
                        subtotal: totalAmount,
                        discountPercent: 0,
                        finalAmount: totalAmount
                    });
                    setPaymentOpen(true);
                } else {
                    addToast('Đơn hàng trống, vui lòng chọn món trước khi thanh toán.', 'warning');
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [posTab, paymentOpen, receiptData, currentCart, totalAmount, addToast, activeArea, activeTable, currentUser?.role]);

    const getTableReservation = (areaName, tableName) => {
        return reservations.find(r => r.area === areaName && r.tableName === tableName);
    };

    const getTableSavedTotal = (areaName, tableName) => {
        const key = areaName === 'Mang về' ? 'Mang về' : `${areaName} - ${tableName}`;
        const cart = (savedCarts[key]?.length > 0 ? savedCarts[key] : tableCarts[key]) || [];
        return cart.reduce((sum, item) => sum + (Number(item.price) || 0) * (item.quantity || 0), 0);
    };

    const getTableItemCount = (areaName, tableName) => {
        const key = areaName === 'Mang về' ? 'Mang về' : `${areaName} - ${tableName}`;
        const cart = (savedCarts[key]?.length > 0 ? savedCarts[key] : tableCarts[key]) || [];
        return cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    };

    const handleSelectArea = (area) => {
        setActiveArea(area);
        setActiveTable(null);
    };

    const handleSelectTable = (tableName) => {
        setActiveTable(tableName);
        setPosTab('menu');
    };

    const handleAddToCart = (key, item) => {
        if (!activeTable && activeArea !== 'Mang về') {
            setActiveArea('Mang về');
            setActiveTable('Mang về');
            addToCart('Mang về', item);
            addToast(`Đã thêm: ${item.name} (Mang về)`, 'success', 1200);
            return;
        }
        addToCart(key, item);
        addToast(`Đã thêm: ${item.name}`, 'success', 1200);
    };

    const handleOpenPayment = (info) => {
        setPaymentInfo(info);
        setPaymentOpen(true);
    };

    const handleConfirmPayment = async ({ paymentMethod, cashReceived, change, showReceipt }) => {
        if (!currentCart || currentCart.length === 0 || !paymentInfo) return;

        const { subtotal, discountPercent, finalAmount } = paymentInfo;
        const wasDineIn = activeArea !== 'Mang về' && Boolean(activeTable);

        try {
            const orderData = {
                totalAmount: finalAmount,
                subtotalAmount: subtotal,
                discountPercent: discountPercent || 0,
                area: activeArea,
                tableName: activeArea === 'Mang về' ? 'Mang về' : activeTable,
                paymentMethod,
                checkInTime: tableCheckInTimes[cartKey] || null,
                orderDetails: currentCart.map(item => {
                    const realId = item.menuItemId || item.id;
                    if (!realId) throw new Error(`Sản phẩm ${item.name} thiếu mã định danh.`);
                    return {
                        menuItemId: parseInt(realId, 10),
                        name: item.name,
                        quantity: parseInt(item.quantity, 10),
                        price: parseFloat(item.price || 0),
                        note: item.note || ''
                    };
                })
            };

            const savedOrder = await orderApi.create(orderData);
            setPaymentOpen(false);

            if (showReceipt) {
                setReceiptData({
                    id: savedOrder.id || 'N/A',
                    total: finalAmount,
                    paymentMethod,
                    cartKey,
                    cashReceived: cashReceived || finalAmount,
                    change: change || 0,
                    discountPercent: discountPercent || 0,
                    subtotal: subtotal || 0,
                    checkInTime: tableCheckInTimes[cartKey] || null,
                    items: [...currentCart]
                });
            }

            clearCart(cartKey);
            setActiveTable(null);
            if (wasDineIn) {
                setPosTab('tables');
            }
            addToast(`Đã thanh toán đơn #${savedOrder.id || ''} (${formatCurrency(finalAmount)})`, 'success');

            if (typeof initData === 'function') {
                await initData();
            }
        } catch (error) {
            console.error('[Checkout Error]:', error);
            addToast(`Thanh toán thất bại: ${error.message || 'Lỗi hệ thống'}`, 'error');
        }
    };

    const handleTableActionFinished = (nextArea, nextTable) => {
        setActiveArea(nextArea);
        setActiveTable(nextTable);
        setPosTab('menu');
    };

    const currentTableList = Array.from({ length: tableCounts[activeArea] || 0 }, (_, index) => `Bàn ${index + 1}`);

    const currentAreaTablesCount = tableCounts[activeArea] || 0;
    const activeAreaOccupiedCount = Array.from({ length: currentAreaTablesCount }).reduce((sum, _, index) => {
        const key = activeArea === 'Mang về' ? 'Mang về' : `${activeArea} - Bàn ${index + 1}`;
        return sum + ((tableCarts[key]?.length > 0 || savedCarts[key]?.length > 0) ? 1 : 0);
    }, 0);

    return (
        <div className={`sapo-pos-layout ${activeTable !== null ? 'sapo-pos-ordering' : ''}`} style={{ flexDirection: 'column' }}>
            <div className="sapo-pos-tabs">
                <button
                    type="button"
                    onClick={() => setPosTab('tables')}
                    className={`sapo-pos-tab-btn ${posTab === 'tables' ? 'active' : ''}`}
                >
                    <span>Sơ đồ bàn</span>
                    {totalOccupiedCount > 0 && (
                        <span style={{ background: '#f1f5f9', color: '#334155', padding: '1px 7px', borderRadius: 999, fontSize: 11.5, fontWeight: 600 }}>
                            {totalOccupiedCount}
                        </span>
                    )}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        if (!activeTable && activeArea !== 'Mang về') {
                            setActiveArea('Mang về');
                            setActiveTable('Mang về');
                        }
                        setPosTab('menu');
                    }}
                    className={`sapo-pos-tab-btn ${posTab === 'menu' ? 'active' : ''}`}
                >
                    <span>Thực đơn</span>
                    {activeTable && (
                        <span style={{ color: '#64748b', fontWeight: 500, fontSize: 12.5 }}>
                            • {activeTable}
                        </span>
                    )}
                    {currentCart.length > 0 && (
                        <span style={{ background: '#0f172a', color: '#fff', padding: '1px 7px', borderRadius: 999, fontSize: 11.5, fontWeight: 600 }}>
                            {currentCart.reduce((s, i) => s + i.quantity, 0)}
                        </span>
                    )}
                </button>
            </div>

            <div className="sapo-pos-content-wrap" style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
                {posTab === 'tables' ? (
                    <>
                        <aside className="sapo-pos-sidebar">
                            <div className="sapo-sidebar-header">
                                <span className="sapo-sidebar-title">Khu vực</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {areas.map(area => {
                                    const totalInArea = area === 'Mang về' ? 1 : (tableCounts[area] || 0);
                                    let occInArea = 0;
                                    for (let i = 0; i < totalInArea; i++) {
                                        const k = area === 'Mang về' ? 'Mang về' : `${area} - Bàn ${i + 1}`;
                                        if ((tableCarts[k]?.length > 0) || (savedCarts[k]?.length > 0)) occInArea++;
                                    }
                                    return (
                                        <button
                                            key={area}
                                            type="button"
                                            onClick={() => handleSelectArea(area)}
                                            className={`sapo-sidebar-item ${activeArea === area ? 'active' : ''}`}
                                            title={area}
                                        >
                                            <span className="sapo-sidebar-item-name">{area}</span>
                                            {occInArea > 0 && (
                                                <span className="sapo-sidebar-item-badge">
                                                    {occInArea}/{totalInArea}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </aside>

                        <main className="sapo-pos-main">
                            <div className="sapo-table-map">
                                <div className="sapo-table-map-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 2px 10px 2px', borderBottom: '1px solid var(--sapo-border)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <h2 className="sapo-table-map-title sapo-hide-mobile" style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{activeArea}</h2>
                                        <span style={{ fontSize: 12.5, fontWeight: 600, color: activeAreaOccupiedCount > 0 ? '#1d4ed8' : '#64748b', background: activeAreaOccupiedCount > 0 ? '#eff6ff' : '#e2e8f0', padding: '2px 9px', borderRadius: 999 }}>
                                            {activeArea === 'Mang về' ? '1 quầy' : (activeAreaOccupiedCount > 0 ? `${activeAreaOccupiedCount}/${currentAreaTablesCount} bàn` : `${currentAreaTablesCount} bàn`)}
                                        </span>
                                    </div>
                                </div>

                                <div className="sapo-table-map-grid">
                                    {activeArea === 'Mang về' ? (
                                        (() => {
                                            const key = 'Mang về';
                                            const checkInTime = tableCheckInTimes[key];
                                            const savedTotal = getTableSavedTotal('Mang về', 'Mang về');
                                            const hasOrder = savedTotal > 0 || (tableCarts[key]?.length > 0);
                                            const hasUnsaved = !isCartSaved(key);
                                            const itemCount = getTableItemCount('Mang về', 'Mang về');
                                            const effectiveCheckInTime = (hasOrder && checkInTime) ? checkInTime : (hasOrder ? new Date().toISOString() : null);
                                            return (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectTable('Mang về')}
                                                    className={`sapo-table-tile ${hasOrder ? 'has-order' : ''} ${hasUnsaved ? 'has-unsaved' : ''}`}
                                                >
                                                    {hasOrder ? (
                                                        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 3 }}>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                                                <span className="sapo-table-tile-name" style={{ fontSize: 15, fontWeight: 900 }}>
                                                                    Mang về
                                                                </span>
                                                                <span className="sapo-badge sapo-badge-blue" style={{ fontSize: 11, padding: '2px 7px' }}>
                                                                    {itemCount} món
                                                                </span>
                                                            </div>
                                                            <div style={{ fontSize: 15.5, fontWeight: 900, color: 'var(--sapo-blue)', letterSpacing: '-0.02em', textAlign: 'left', marginTop: 1 }}>
                                                                {formatCurrency(savedTotal)}
                                                            </div>
                                                            <div className="sapo-table-tile-time" style={{ marginTop: 2, fontSize: 11, textAlign: 'left' }}>
                                                                <span>{getSittingDuration(effectiveCheckInTime) ? `⏱ ${getSittingDuration(effectiveCheckInTime)}` : formatSittingDisplay(effectiveCheckInTime)}</span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                                            <span className="sapo-table-tile-name" style={{ fontSize: 16, fontWeight: 700, color: '#334155' }}>
                                                                Mang về
                                                            </span>
                                                        </div>
                                                    )}

                                                    {hasUnsaved && <span className="sapo-table-tile-dot" title="Có đơn chưa lưu" />}
                                                </button>
                                            );
                                        })()
                                    ) : (
                                        currentTableList.map(tableName => {
                                            const savedTotal = getTableSavedTotal(activeArea, tableName);
                                            const key = `${activeArea} - ${tableName}`;
                                            const hasOrder = savedTotal > 0 || (tableCarts[key]?.length > 0);
                                            const hasUnsaved = !isCartSaved(key);
                                            const checkInTime = tableCheckInTimes[key];
                                            const effectiveCheckInTime = (hasOrder && checkInTime) ? checkInTime : (hasOrder ? new Date().toISOString() : null);
                                            const reservation = getTableReservation(activeArea, tableName);
                                            const isReserved = !hasOrder && Boolean(reservation);
                                            const resTimeFormatted = reservation?.reservationTime
                                                ? new Date(reservation.reservationTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                                                : null;
                                            const itemCount = getTableItemCount(activeArea, tableName);

                                            return (
                                                <button
                                                    key={tableName}
                                                    type="button"
                                                    onClick={() => handleSelectTable(tableName)}
                                                    className={`sapo-table-tile ${hasOrder ? 'has-order' : ''} ${hasUnsaved ? 'has-unsaved' : ''}`}
                                                    style={{
                                                        borderColor: isReserved ? '#c084fc' : undefined,
                                                        background: isReserved ? '#faf5ff' : undefined
                                                    }}
                                                >
                                                    {hasOrder ? (
                                                        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 3 }}>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                                                <span className="sapo-table-tile-name" style={{ fontSize: 15, fontWeight: 900 }}>
                                                                    {tableName}
                                                                </span>
                                                                <span className="sapo-badge sapo-badge-blue" style={{ fontSize: 11, padding: '2px 7px' }}>
                                                                    {itemCount} món
                                                                </span>
                                                            </div>
                                                            <div style={{ fontSize: 15.5, fontWeight: 900, color: 'var(--sapo-blue)', letterSpacing: '-0.02em', textAlign: 'left', marginTop: 1 }}>
                                                                {formatCurrency(savedTotal)}
                                                            </div>
                                                            <div className="sapo-table-tile-time" style={{ marginTop: 2, fontSize: 11, textAlign: 'left' }}>
                                                                <span>{getSittingDuration(effectiveCheckInTime) ? `⏱ ${getSittingDuration(effectiveCheckInTime)}` : formatSittingDisplay(effectiveCheckInTime)}</span>
                                                            </div>
                                                        </div>
                                                    ) : isReserved ? (
                                                        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: 3 }}>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                                                <span className="sapo-table-tile-name" style={{ fontSize: 15, fontWeight: 900 }}>
                                                                    {tableName}
                                                                </span>
                                                                <span className="sapo-badge" style={{ background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe', fontSize: 11, padding: '2px 7px' }}>
                                                                    Đã đặt
                                                                </span>
                                                            </div>
                                                            <div style={{ fontSize: 13, fontWeight: 850, color: '#7e22ce', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'left' }}>
                                                                {reservation.customerName}
                                                            </div>
                                                            <div className="sapo-table-tile-time" style={{ marginTop: 2, background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe', fontSize: 11, textAlign: 'left' }}>
                                                                <span>Đến: {resTimeFormatted}</span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                                            <span className="sapo-table-tile-name" style={{ fontSize: 16, fontWeight: 700, color: '#334155' }}>
                                                                {tableName}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {hasUnsaved && <span className="sapo-table-tile-dot" title="Có đơn chưa lưu" />}
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </main>
                    </>
                ) : (
                    <>
                        <main className="sapo-menu-hero">
                            <div className="sapo-menu-top-bar sapo-hide-desktop" style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '8px 12px',
                                background: '#ffffff',
                                borderBottom: '1px solid var(--sapo-border)',
                                flexShrink: 0
                            }}>
                                <button
                                    type="button"
                                    onClick={() => setPosTab('tables')}
                                    className="sapo-btn"
                                    style={{ padding: '6px 12px', fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 8, cursor: 'pointer', background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#1e293b' }}
                                >
                                    <span>← Sơ đồ bàn</span>
                                </button>
                                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--sapo-blue)', background: '#eff6ff', padding: '4px 12px', borderRadius: 999, border: '1px solid #bfdbfe' }}>
                                    {(activeArea === 'Mang về' || !activeTable) ? 'Mang về' : `${activeTable} • ${activeArea.split(' - ')[0]}`}
                                </span>
                            </div>
                            <div className="sapo-menu-hero-body">
                                <ProductSection menu={menu} addToCart={handleAddToCart} cartKey={cartKey} cartItems={currentCart} prominent />
                            </div>
                        </main>

                        <div className={`sapo-cart-wrapper-mobile ${mobileCartOpen ? 'mobile-cart-open' : ''}`}>
                            <CartSidebar
                                cartItems={currentCart}
                                updateQuantity={updateQuantity}
                                cartKey={cartKey}
                                totalAmount={totalAmount}
                                onOpenPayment={handleOpenPayment}
                                checkInTime={tableCheckInTimes[cartKey]}
                                areas={areas}
                                tableCounts={tableCounts}
                                onTableActionFinished={handleTableActionFinished}
                                onCloseMobile={() => setMobileCartOpen(false)}
                            />
                        </div>

                        {/* Floating Mobile Cart Bar */}
                        {!mobileCartOpen && currentCart.length > 0 && (
                            <div className="sapo-mobile-cart-float-bar sapo-hide-desktop" onClick={() => setMobileCartOpen(true)}>
                                <div className="sapo-mobile-cart-float-left">
                                    <span className="sapo-mobile-cart-badge">{currentCart.reduce((s, i) => s + i.quantity, 0)}</span>
                                    <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                                        <span style={{ fontSize: 11.5, fontWeight: 700, color: '#e2e8f0' }}>{(activeArea === 'Mang về' || !activeTable) ? 'Mang về' : `${activeTable} • ${activeArea.split(' - ')[0]}`}</span>
                                        <span style={{ fontSize: 14.5, fontWeight: 800, color: '#fff' }}>{formatCurrency(totalAmount)}</span>
                                    </div>
                                </div>
                                <div className="sapo-mobile-cart-float-btn">
                                    <span>Xem giỏ →</span>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            <PaymentModal
                isOpen={paymentOpen}
                onClose={() => setPaymentOpen(false)}
                onConfirm={handleConfirmPayment}
                cartKey={cartKey}
                subtotal={paymentInfo?.subtotal || 0}
                discountPercent={paymentInfo?.discountPercent || 0}
                finalAmount={paymentInfo?.finalAmount || 0}
            />

            {receiptData && typeof document !== 'undefined' && createPortal(
                <div className="sapo-modal-overlay" onClick={() => setReceiptData(null)}>
                    <div ref={receiptRef} className="sapo-modal sapo-receipt-modal" style={{ width: 420, userSelect: 'none', WebkitUserSelect: 'none' }} onClick={e => e.stopPropagation()}>
                        <div className="no-print" style={{ textAlign: 'center', margin: '0 0 12px 0' }}>
                            <span className="sapo-badge sapo-badge-green" style={{ fontSize: 12.5, padding: '4px 12px', fontWeight: 900 }}>
                                ĐÃ THANH TOÁN THÀNH CÔNG
                            </span>
                        </div>

                        <div className="sapo-receipt-print-header" style={{ textAlign: 'center', marginBottom: 10 }}>
                            <h2 style={{ margin: '0 0 3px 0', fontSize: '18px', fontWeight: '900', textTransform: 'uppercase' }}>SAPO NƯỚC &amp; COFFEE</h2>
                            <div style={{ fontSize: '11.5px', color: '#475569' }}>Đ/C: 266 Đội Cấn, Ba Đình, Hà Nội</div>
                            <h3 style={{ margin: '8px 0', fontSize: '14px', fontWeight: '900', borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '5px 0' }}>HÓA ĐƠN THANH TOÁN</h3>
                        </div>

                        <div className="sapo-receipt-details" style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '12.5px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Mã hóa đơn:</span><strong>#{receiptData.id}</strong></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Vị trí phục vụ:</span><strong style={{ color: 'var(--sapo-blue)' }}>{receiptData.cartKey}</strong></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Ngày giờ:</span><strong>{new Date().toLocaleString('vi-VN')}</strong></div>
                            {receiptData.checkInTime && (
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Thời gian ngồi:</span>
                                    <strong>
                                        {new Date(receiptData.checkInTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                    </strong>
                                </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Phương thức:</span><strong>{PAYMENT_LABELS[receiptData.paymentMethod] || receiptData.paymentMethod}</strong></div>

                            <div className="sapo-receipt-table-block" style={{ margin: '10px 0 8px 0', borderTop: '1px dashed #000', paddingTop: 8, display: 'flex', flexDirection: 'column', width: '100%', gap: 6 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 36px 90px', gap: 6, fontSize: '12px', fontWeight: '800', paddingBottom: 5, borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                                    <span>Tên món</span>
                                    <span style={{ textAlign: 'center' }}>SL</span>
                                    <span style={{ textAlign: 'right' }}>Thành tiền</span>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}>
                                    {receiptData.items?.map((item, idx) => {
                                        const lineTotal = (Number(item.price) || 0) * item.quantity;
                                        return (
                                            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 36px 90px', gap: 6, fontSize: '13px', alignItems: 'baseline' }}>
                                                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                                    <span style={{ fontWeight: 700, color: '#0f172a', lineHeight: 1.3 }}>{item.name}</span>
                                                    {item.note && <span style={{ fontSize: '11px', color: 'var(--sapo-amber)', fontWeight: 600 }}>* {item.note}</span>}
                                                </div>
                                                <span style={{ textAlign: 'center', color: '#64748b', fontWeight: 700 }}>{item.quantity}</span>
                                                <span style={{ textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>{formatCurrency(lineTotal)}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div style={{ borderTop: '1px dashed #000', paddingTop: 8, marginTop: 2, display: 'flex', flexDirection: 'column', gap: 5 }}>
                                {receiptData.discountPercent > 0 && (
                                    <>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                                            <span>Tạm tính:</span>
                                            <span>{formatCurrency(receiptData.subtotal)}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--sapo-red)' }}>
                                            <span>Giảm giá ({receiptData.discountPercent}%):</span>
                                            <span>-{formatCurrency(receiptData.subtotal * receiptData.discountPercent / 100)}</span>
                                        </div>
                                    </>
                                )}
                                <div className="sapo-receipt-total-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: '900', borderTop: '1px solid #000', paddingTop: 6 }}>
                                    <span>TỔNG CỘNG:</span>
                                    <span style={{ color: 'var(--sapo-red)', fontSize: '18px' }}>{formatCurrency(receiptData.total)}</span>
                                </div>
                                {receiptData.change > 0 && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', borderTop: '1px dotted #ccc', paddingTop: 5 }}>
                                        <span>Tiền thừa trả khách:</span>
                                        <strong style={{ color: 'var(--sapo-green)' }}>{formatCurrency(receiptData.change)}</strong>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="sapo-receipt-print-footer" style={{ textAlign: 'center', marginTop: 14, fontSize: '11.5px', fontStyle: 'italic', borderTop: '1px dashed #000', paddingTop: 6 }}>
                            Cảm ơn Quý khách - Hẹn gặp lại!
                        </div>

                        <div className="sapo-receipt-actions no-print" style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                            <button type="button" className="sapo-btn" onClick={() => printReceiptElement(receiptRef.current, `Hóa đơn #${receiptData.id}`)} style={{ padding: 10, flex: 1, fontWeight: 800 }}>
                                In hóa đơn
                            </button>
                            <button type="button" className="sapo-btn sapo-btn-primary" onClick={() => setReceiptData(null)} style={{ padding: 10, flex: 1.2, fontWeight: 800 }}>
                                Hoàn tất
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
