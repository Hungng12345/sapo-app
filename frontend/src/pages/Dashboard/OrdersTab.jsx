import React, { useEffect, useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { orderApi } from '../../api/orderApi';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { printReceiptElement } from '../../utils/printHelper';

const PAYMENT_LABELS = { CASH: 'Tiền mặt', TRANSFER: 'VietQR', CARD: 'Thẻ / POS' };

const getLocalDateKey = (dateString) => {
    const d = dateString ? new Date(dateString) : new Date();
    if (isNaN(d.getTime())) return 'N/A';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const formatLocalDateKeyToDisplay = (dateKey) => {
    if (!dateKey || dateKey === 'N/A') return 'Chưa rõ ngày';
    const parts = dateKey.split('-');
    if (parts.length !== 3) return dateKey;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

export default function OrdersTab() {
    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterPayment, setFilterPayment] = useState('ALL');
    const [timeRange, setTimeRange] = useState('ALL');
    const detailReceiptRef = useRef(null);

    useEffect(() => {
        fetchOrders();
    }, []);

    useEffect(() => {
        if (!selectedOrder) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') setSelectedOrder(null);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [selectedOrder]);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const data = await orderApi.getAll();
            setOrders(data || []);
        } catch (error) {
            console.error('Fetch orders error:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatTimeOnly = (dateString) => {
        const d = dateString ? new Date(dateString) : new Date();
        if (isNaN(d.getTime())) return '—';
        return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    };

    const getLocation = (order) => {
        return order.area && order.tableName
            ? `${order.area} - ${order.tableName}`
            : (order.tableName || 'Mang về');
    };

    const filteredOrders = useMemo(() => {
        const now = new Date();
        const todayKey = getLocalDateKey(now);
        const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

        return orders.filter(order => {
            const query = searchQuery.trim().toLowerCase();
            const location = getLocation(order).toLowerCase();
            const matchQuery = !query || String(order.id).toLowerCase().includes(query) || location.includes(query);
            const effectiveMethod = order.paymentMethod || 'CASH';
            const matchPayment = filterPayment === 'ALL' || effectiveMethod === filterPayment;

            let matchTime = true;
            if (timeRange !== 'ALL') {
                const d = order.orderDate ? new Date(order.orderDate) : now;
                const orderTime = isNaN(d.getTime()) ? now.getTime() : d.getTime();
                const orderDateKey = getLocalDateKey(order.orderDate);

                if (timeRange === 'TODAY') {
                    matchTime = orderDateKey === todayKey;
                } else if (timeRange === '7DAYS') {
                    matchTime = orderTime >= sevenDaysAgo;
                } else if (timeRange === 'MONTH') {
                    matchTime = orderTime >= startOfMonth;
                }
            }

            return matchQuery && matchPayment && matchTime;
        });
    }, [orders, searchQuery, filterPayment, timeRange]);

    const groupedOrders = useMemo(() => {
        return filteredOrders.reduce((groups, order) => {
            const dateKey = getLocalDateKey(order.orderDate);
            if (!groups[dateKey]) {
                groups[dateKey] = [];
            }
            groups[dateKey].push(order);
            return groups;
        }, {});
    }, [filteredOrders]);

    const sortedDateKeys = useMemo(() => {
        return Object.keys(groupedOrders).sort((a, b) => b.localeCompare(a));
    }, [groupedOrders]);

    const getDailySummary = (ordersList) => {
        const count = ordersList.length;
        const total = ordersList.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
        return { count, total };
    };

    const totalFilteredRevenue = useMemo(() => {
        return filteredOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    }, [filteredOrders]);

    if (loading) {
        return <div style={{ color: '#64748B', fontWeight: 600, padding: 12 }}>Đang tải đơn hàng...</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <h1 className="sapo-page-title" style={{ margin: 0 }}>Đơn hàng</h1>
                <span style={{ fontSize: 13, color: 'var(--sapo-muted)', fontWeight: 500 }}>
                    {filteredOrders.length} đơn • <strong style={{ color: '#1d4ed8', fontWeight: 700 }}>{formatCurrency(totalFilteredRevenue)}</strong>
                </span>
            </div>

            <div className="sapo-filter-bar">
                <div className="sapo-search-wrapper sapo-filter-search" style={{ flex: 1, minWidth: 220 }}>
                    <div className="sapo-search-icon">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                    </div>
                    <input
                        className="sapo-input"
                        placeholder="Tìm theo mã HĐ, khu vực, bàn..."
                        value={searchQuery}
                        onChange={event => setSearchQuery(event.target.value)}
                        style={{ height: 38, fontSize: 13 }}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            style={{
                                position: 'absolute',
                                right: 10,
                                top: '50%',
                                transform: 'translateY(-50%)',
                                border: 'none',
                                background: 'transparent',
                                color: '#94a3b8',
                                cursor: 'pointer',
                                fontSize: 13,
                                fontWeight: 600
                            }}
                        >
                            ✕
                        </button>
                    )}
                </div>

                <div className="sapo-kds-segmented">
                    {[
                        { id: 'TODAY', label: 'Hôm nay' },
                        { id: '7DAYS', label: '7 ngày' },
                        { id: 'MONTH', label: 'Tháng này' },
                        { id: 'ALL', label: 'Tất cả' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setTimeRange(tab.id)}
                            className={`sapo-kds-seg-btn ${timeRange === tab.id ? 'active' : ''}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <select
                    className="sapo-input sapo-filter-select"
                    value={filterPayment}
                    onChange={e => setFilterPayment(e.target.value)}
                    style={{ height: 38, fontSize: 13, minWidth: 165 }}
                >
                    <option value="ALL">Tất cả thanh toán</option>
                    <option value="CASH">Tiền mặt</option>
                    <option value="TRANSFER">VietQR</option>
                    <option value="CARD">Thẻ / POS</option>
                </select>
            </div>

            {filteredOrders.length === 0 ? (
                <div className="sapo-empty-state" style={{ padding: 28 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--sapo-muted)' }}>Chưa có hóa đơn</div>
                </div>
            ) : (
                sortedDateKeys.map(dateKey => {
                    const ordersInDay = groupedOrders[dateKey];
                    const { count, total } = getDailySummary(ordersInDay);
                    return (
                        <div key={dateKey} className="sapo-card" style={{ overflow: 'hidden', borderRadius: 12 }}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '9px 14px',
                                background: '#f8fafc',
                                borderBottom: '1px solid var(--sapo-border)',
                                flexWrap: 'wrap',
                                gap: 8
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--sapo-text)' }}>
                                        {formatLocalDateKeyToDisplay(dateKey)}
                                    </span>
                                    <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
                                        ({count} đơn)
                                    </span>
                                </div>
                                <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>
                                    {formatCurrency(total)}
                                </div>
                            </div>

                            <div className="sapo-hide-mobile" style={{ overflowX: 'auto' }}>
                                <table className="sapo-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                                    <thead>
                                    <tr>
                                        <th style={{ width: '11%' }}>Mã HĐ</th>
                                        <th style={{ width: '15%' }}>Giờ</th>
                                        <th style={{ width: '28%' }}>Vị trí</th>
                                        <th style={{ width: '17%' }}>Thanh toán</th>
                                        <th style={{ width: '16%', textAlign: 'right' }}>Tổng tiền</th>
                                        <th style={{ width: '13%', textAlign: 'center' }}>Chi tiết</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {ordersInDay.map(order => {
                                        const paymentLabel = PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || 'Tiền mặt';
                                        const payStyle = order.paymentMethod === 'TRANSFER'
                                            ? { background: '#eff6ff', color: '#1d4ed8' }
                                            : order.paymentMethod === 'CARD'
                                            ? { background: '#f1f5f9', color: '#334155' }
                                            : { background: '#ecfdf5', color: '#047857' };
                                        return (
                                            <tr key={order.id}>
                                                <td style={{ color: '#1d4ed8', fontWeight: 600 }}>#{order.id}</td>
                                                <td style={{ color: '#64748B' }}>{formatTimeOnly(order.orderDate)}</td>
                                                <td style={{ color: '#0F172A', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{getLocation(order)}</td>
                                                <td>
                                                    <span className="sapo-badge" style={{ ...payStyle, fontWeight: 600 }}>
                                                        {paymentLabel}
                                                    </span>
                                                </td>
                                                <td style={{ color: '#0F172A', fontWeight: 600, textAlign: 'right' }}>{formatCurrency(order.totalAmount)}</td>
                                                <td style={{ textAlign: 'center' }}>
                                                    <button type="button" className="sapo-btn" onClick={() => setSelectedOrder(order)} style={{ padding: '4px 11px', fontSize: 12.5, color: '#1d4ed8' }}>
                                                        Xem
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="sapo-hide-desktop" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10 }}>
                                {ordersInDay.map(order => (
                                    <div
                                        key={order.id}
                                        style={{
                                            padding: '10px 12px',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 6,
                                            background: '#ffffff',
                                            borderRadius: 12,
                                            border: '1px solid #e2e8f0'
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--sapo-blue)' }}>#{order.id}</span>
                                                <span style={{ fontSize: 12, color: 'var(--sapo-muted)', fontWeight: 500 }}>{formatTimeOnly(order.orderDate)}</span>
                                            </div>
                                            <span className="sapo-badge sapo-badge-blue" style={{ fontSize: 11, padding: '2px 8px' }}>
                                                {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || 'Tiền mặt'}
                                            </span>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                            <span style={{ fontSize: 13, fontWeight: 600, color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {getLocation(order)}
                                            </span>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                                                <strong style={{ color: 'var(--sapo-red)', fontSize: 14, fontWeight: 700 }}>
                                                    {formatCurrency(order.totalAmount)}
                                                </strong>
                                                <button
                                                    type="button"
                                                    className="sapo-btn"
                                                    onClick={() => setSelectedOrder(order)}
                                                    style={{ padding: '4px 10px', fontSize: 12, color: 'var(--sapo-blue)' }}
                                                >
                                                    Chi tiết
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })
            )}

            {selectedOrder && typeof document !== 'undefined' && createPortal(
                <div className="sapo-modal-overlay" onClick={() => setSelectedOrder(null)}>
                    <div ref={detailReceiptRef} className="sapo-modal sapo-receipt-modal" style={{ width: 460, maxWidth: 'calc(100vw - 24px)', maxHeight: '90vh', overflowY: 'auto', padding: 20 }} onClick={e => e.stopPropagation()}>
                        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E6EDF5', paddingBottom: 10 }}>
                            <div style={{ textAlign: 'left' }}>
                                <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 750 }}>Hóa đơn #{selectedOrder.id}</h2>
                                <div style={{ fontSize: 12, color: 'var(--sapo-muted)', marginTop: 2 }}>{formatDateTime(selectedOrder.orderDate)}</div>
                            </div>
                            <button type="button" className="sapo-btn" onClick={() => setSelectedOrder(null)} style={{ padding: '4px 10px', fontSize: 12.5 }}>Đóng</button>
                        </div>

                        <div className="print-only" style={{ textAlign: 'center', marginBottom: 12 }}>
                            <h2 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: '700', textTransform: 'uppercase' }}>SAPO NƯỚC &amp; COFFEE</h2>
                            <div style={{ fontSize: '12px', color: '#475569' }}>Đ/C: 266 Đội Cấn, Ba Đình, Hà Nội</div>
                            <h3 style={{ margin: '10px 0', fontSize: '15px', fontWeight: '700', borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '6px 0' }}>HÓA ĐƠN THANH TOÁN (IN LẠI)</h3>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12, fontSize: 12.5, textAlign: 'left' }}>
                            <div className="sapo-receipt-info-item"><span>Vị trí phục vụ:</span> <strong>{getLocation(selectedOrder)}</strong></div>
                            <div className="sapo-receipt-info-item"><span>Phương thức:</span> <strong>{PAYMENT_LABELS[selectedOrder.paymentMethod] || selectedOrder.paymentMethod || 'Tiền mặt'}</strong></div>
                        </div>

                        <div style={{ marginTop: 12, border: '1px solid #E6EDF5', borderRadius: 10, overflow: 'hidden' }}>
                            <table className="sapo-table">
                                <thead>
                                <tr>
                                    <th style={{ padding: '9px 12px' }}>Tên món</th>
                                    <th style={{ width: 48, textAlign: 'center', padding: '9px 8px' }}>SL</th>
                                    <th style={{ width: 105, textAlign: 'right', padding: '9px 12px' }}>Thành tiền</th>
                                </tr>
                                </thead>
                                <tbody>
                                {(selectedOrder.orderDetails || []).map((detail, index) => (
                                    <tr key={index}>
                                        <td style={{ color: '#0F172A', fontWeight: 600, padding: '9px 12px' }}>
                                            {detail.name}
                                            {detail.note && (
                                                <div style={{ fontSize: '11.5px', color: 'var(--sapo-amber)', fontWeight: 500, marginTop: '2px' }}>
                                                    * {detail.note}
                                                </div>
                                            )}
                                        </td>
                                        <td style={{ textAlign: 'center', color: '#64748B', fontWeight: 600, padding: '9px 8px' }}>x{detail.quantity}</td>
                                        <td style={{ textAlign: 'right', color: '#334155', fontWeight: 600, padding: '9px 12px' }}>{formatCurrency(detail.price * detail.quantity)}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12, paddingTop: 10, borderTop: '1px dashed #cbd5e1' }}>
                            {selectedOrder.subtotalAmount > 0 && selectedOrder.discountPercent > 0 && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#E53935', fontSize: 13, fontWeight: 600 }}>
                                    <span>Giảm giá ({selectedOrder.discountPercent}%)</span>
                                    <span>-{formatCurrency(selectedOrder.subtotalAmount * selectedOrder.discountPercent / 100)}</span>
                                </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                <span style={{ color: '#0f172a', fontSize: 14, fontWeight: 600 }}>Tổng cộng</span>
                                <span style={{ color: '#0f172a', fontSize: 18, fontWeight: 700 }}>{formatCurrency(selectedOrder.totalAmount)}</span>
                            </div>
                        </div>

                        <div className="print-only" style={{ textAlign: 'center', marginTop: 18, fontSize: '11px', fontStyle: 'italic', borderTop: '1px dashed #000', paddingTop: 8 }}>
                            Cảm ơn Quý khách - Hẹn gặp lại!
                        </div>

                        <div className="no-print" style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                            <button
                                type="button"
                                className="sapo-btn"
                                onClick={() => detailReceiptRef.current && printReceiptElement(detailReceiptRef.current, `Hóa đơn #${selectedOrder.id}`)}
                                style={{ flex: 1, padding: 10, fontWeight: 700 }}
                            >
                                In lại hóa đơn
                            </button>
                            <button type="button" className="sapo-btn sapo-btn-primary" onClick={() => setSelectedOrder(null)} style={{ flex: 1, padding: 10, fontWeight: 700 }}>
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
