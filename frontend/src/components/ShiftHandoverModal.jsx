import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { useShift } from '../context/ShiftContext';
import { orderApi } from '../api/orderApi';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { printReceiptElement } from '../utils/printHelper';

export default function ShiftHandoverModal({ isOpen, onClose }) {
    const { currentUser, users, roles, switchUser } = useAuth();
    const { currentShift, closeAndHandoverShift } = useShift();

    // 'handover' (Kết ca & Chốt két) | 'switch' (Chỉ đổi người trực nhanh)
    const [mode, setMode] = useState('handover');
    const [orders, setOrders] = useState([]);
    const [ordersLoaded, setOrdersLoaded] = useState(false);
    const [actualCash, setActualCash] = useState(0);
    const [retainedCash, setRetainedCash] = useState(1000000);
    const [editingRetained, setEditingRetained] = useState(false);
    const [nextCashierId, setNextCashierId] = useState('');
    const [hasInitializedCash, setHasInitializedCash] = useState(false);

    // Quick switch state
    const [targetSwitchUser, setTargetSwitchUser] = useState(null);
    const [pinInput, setPinInput] = useState('');
    const [pinError, setPinError] = useState('');

    const slipRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;
        setOrdersLoaded(false);
        setHasInitializedCash(false);
        setEditingRetained(false);
        setMode('handover');
        setTargetSwitchUser(null);
        setPinInput('');
        setPinError('');

        orderApi.getAll()
            .then(data => {
                if (cancelled) return;
                setOrders(Array.isArray(data) ? data : []);
                setOrdersLoaded(true);
            })
            .catch(() => {
                if (cancelled) return;
                setOrders([]);
                setOrdersLoaded(true);
            });
        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, onClose]);

    const shiftOrders = useMemo(() => {
        if (!currentShift || !orders.length) return [];
        const shiftStartMs = new Date(currentShift.startTime).getTime();
        return orders.filter(o => new Date(o.orderDate).getTime() >= shiftStartMs);
    }, [currentShift, orders]);

    const cashOrders = useMemo(() => shiftOrders.filter(o => !o.paymentMethod || o.paymentMethod === 'CASH'), [shiftOrders]);
    const transferOrders = useMemo(() => shiftOrders.filter(o => o.paymentMethod === 'TRANSFER'), [shiftOrders]);
    const cardOrders = useMemo(() => shiftOrders.filter(o => o.paymentMethod === 'CARD'), [shiftOrders]);

    const cashSales = useMemo(() => cashOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0), [cashOrders]);
    const transferSales = useMemo(() => transferOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0), [transferOrders]);
    const cardSales = useMemo(() => cardOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0), [cardOrders]);

    const totalSales = cashSales + transferSales + cardSales;
    const openingCash = Number(currentShift?.openingCash ?? 1000000);
    const theoreticalCash = openingCash + cashSales;

    useEffect(() => {
        if (isOpen && ordersLoaded && !hasInitializedCash) {
            setActualCash(theoreticalCash);
            setRetainedCash(openingCash);
            const other = users.find(u => u.id !== currentShift?.cashierId) || users[0];
            if (other) setNextCashierId(other.id);
            setHasInitializedCash(true);
        }
    }, [isOpen, ordersLoaded, theoreticalCash, openingCash, users, currentShift, hasInitializedCash]);

    const variance = Number(actualCash || 0) - theoreticalCash;
    const nextCashier = users.find(u => u.id === nextCashierId) || users[0];

    const handleConfirmHandover = () => {
        const summary = {
            totalOrders: shiftOrders.length,
            cashOrdersCount: cashOrders.length,
            transferOrdersCount: transferOrders.length,
            cardOrdersCount: cardOrders.length,
            openingCash,
            cashSales,
            transferSales,
            cardSales,
            totalSales,
            theoreticalCash,
            actualCash: Number(actualCash || 0),
            variance
        };

        closeAndHandoverShift({
            actualCash: Number(actualCash || 0),
            retainedCash: Number(retainedCash || 0),
            nextCashier,
            handoverNote:
                variance === 0
                    ? 'Khớp tiền két'
                    : variance > 0
                    ? `Thừa ${formatCurrency(variance)}`
                    : `Thiếu ${formatCurrency(Math.abs(variance))}`,
            summary
        });

        onClose();
    };

    const handleQuickSwitchSelect = (u) => {
        if (u.id === currentUser?.id) return;
        // Nếu đang là Quản lý thì cho phép chuyển thẳng 1 chạm không cần gõ lại PIN
        if (currentUser?.role === 'ADMIN') {
            const res = switchUser(u.id, u.pin);
            if (res?.success) onClose();
            return;
        }
        setTargetSwitchUser(u);
        setPinInput('');
        setPinError('');
    };

    const handleConfirmSwitchPin = (e) => {
        e.preventDefault();
        if (!targetSwitchUser) return;
        const res = switchUser(targetSwitchUser.id, pinInput);
        if (res?.success) {
            onClose();
        } else {
            setPinError('Mã PIN chưa đúng (PIN Quản lý mặc định: 1234)');
        }
    };

    const handlePrintSlip = () => {
        if (slipRef.current) {
            printReceiptElement(slipRef.current, `Phiếu kết ca ${currentShift?.id || ''}`);
        }
    };

    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <div
            className="sapo-modal-overlay"
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 99999,
                background: 'rgba(15, 23, 42, 0.55)',
                backdropFilter: 'blur(4px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                boxSizing: 'border-box'
            }}
            onClick={onClose}
        >
            <div
                className="sapo-modal"
                style={{
                    width: 496,
                    maxWidth: 'calc(100vw - 24px)',
                    maxHeight: '92vh',
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    borderRadius: 18,
                    background: '#ffffff',
                    boxShadow: '0 24px 54px -12px rgba(15, 23, 42, 0.32)',
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    boxSizing: 'border-box'
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Tiêu đề gọn gàng */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--sapo-text)' }}>
                            Giao ca
                        </h3>
                        <div style={{ fontSize: 12.5, color: 'var(--sapo-muted)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {currentShift?.cashierName} • {formatDateTime(currentShift?.startTime)}
                        </div>
                    </div>
                    <button
                        type="button"
                        className="sapo-btn"
                        onClick={onClose}
                        style={{ fontSize: 12.5, padding: '5px 11px', borderRadius: 8, flexShrink: 0 }}
                    >
                        Đóng
                    </button>
                </div>

                <div className="sapo-kds-segmented" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                    <button
                        type="button"
                        onClick={() => setMode('handover')}
                        className={`sapo-kds-seg-btn ${mode === 'handover' ? 'active' : ''}`}
                    >
                        Kết ca
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('switch')}
                        className={`sapo-kds-seg-btn ${mode === 'switch' ? 'active' : ''}`}
                    >
                        Đổi người trực
                    </button>
                </div>

                {mode === 'switch' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                            {users.map(u => {
                                const isCurrent = u.id === currentUser?.id;
                                const isTarget = targetSwitchUser?.id === u.id;
                                const rMeta = roles[u.role] || { label: u.role };
                                return (
                                    <button
                                        key={u.id}
                                        type="button"
                                        disabled={isCurrent}
                                        onClick={() => handleQuickSwitchSelect(u)}
                                        style={{
                                            width: '100%',
                                            boxSizing: 'border-box',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: '10px 12px',
                                            borderRadius: 10,
                                            border: isTarget
                                                ? '1.5px solid var(--sapo-blue)'
                                                : isCurrent
                                                ? '1px solid #cbd5e1'
                                                : '1px solid var(--sapo-border)',
                                            background: isCurrent ? '#f8fafc' : '#ffffff',
                                            cursor: isCurrent ? 'default' : 'pointer',
                                            textAlign: 'left'
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--sapo-text)' }}>
                                                {u.name}
                                            </span>
                                            <span
                                                style={{
                                                    fontSize: 11.5,
                                                    fontWeight: 500,
                                                    padding: '2px 7px',
                                                    borderRadius: 6,
                                                    background: '#f1f5f9',
                                                    color: '#475569'
                                                }}
                                            >
                                                {rMeta.label}
                                            </span>
                                        </div>
                                        <span style={{ fontSize: 12, fontWeight: 500, color: isCurrent ? 'var(--sapo-text)' : '#64748b' }}>
                                            {isCurrent ? 'Đang trực' : 'Chọn'}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {targetSwitchUser && currentUser?.role !== 'ADMIN' && (
                            <form
                                onSubmit={handleConfirmSwitchPin}
                                style={{
                                    marginTop: 4,
                                    padding: 12,
                                    borderRadius: 12,
                                    background: '#f8fafc',
                                    border: '1px solid var(--sapo-border)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 8
                                }}
                            >
                                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--sapo-text)' }}>
                                    Nhập mã PIN của {targetSwitchUser.name}:
                                </div>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <input
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={4}
                                        autoFocus
                                        className="sapo-input"
                                        placeholder="Nhập 4 số PIN..."
                                        value={pinInput}
                                        onChange={e => {
                                            setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                                            setPinError('');
                                        }}
                                        style={{ flex: 1, minWidth: 0, height: 38, fontSize: 15, fontWeight: 700, letterSpacing: 4, textAlign: 'center' }}
                                    />
                                    <button
                                        type="submit"
                                        className="sapo-btn sapo-btn-primary"
                                        style={{ padding: '0 16px', height: 38, fontSize: 13, fontWeight: 600 }}
                                    >
                                        Xác nhận
                                    </button>
                                </div>
                                {pinError && (
                                    <div style={{ fontSize: 12, color: 'var(--sapo-red)', fontWeight: 700 }}>
                                        {pinError}
                                    </div>
                                )}
                            </form>
                        )}
                    </div>
                ) : (
                    <>
                        <div
                            style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: 10,
                                padding: '12px 14px',
                                background: '#f8fafc',
                                borderRadius: 10,
                                border: '1px solid var(--sapo-border)'
                            }}
                        >
                            <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--sapo-muted)' }}>
                                    Doanh thu ({shiftOrders.length} đơn)
                                </div>
                                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--sapo-text)', marginTop: 2 }}>
                                    {formatCurrency(totalSales)}
                                </div>
                            </div>

                            <div style={{ minWidth: 0, borderLeft: '1px solid var(--sapo-border)', paddingLeft: 12 }}>
                                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--sapo-muted)' }}>
                                    Tiền mặt trong két
                                </div>
                                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--sapo-text)', marginTop: 2 }}>
                                    {formatCurrency(theoreticalCash)}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--sapo-text)' }}>
                                    Tiền thực tế đếm được
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    {actualCash !== theoreticalCash && (
                                        <button
                                            type="button"
                                            onClick={() => setActualCash(theoreticalCash)}
                                            style={{
                                                background: '#f1f5f9',
                                                border: '1px solid var(--sapo-border)',
                                                borderRadius: 6,
                                                padding: '2px 8px',
                                                fontSize: 11.5,
                                                color: '#334155',
                                                fontWeight: 500,
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Đặt khớp
                                        </button>
                                    )}
                                    {variance === 0 && (
                                        <span style={{ fontSize: 12, fontWeight: 600, color: '#15803d' }}>
                                            Khớp két
                                        </span>
                                    )}
                                    {variance > 0 && (
                                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--sapo-blue)' }}>
                                            +{formatCurrency(variance)}
                                        </span>
                                    )}
                                    {variance < 0 && (
                                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--sapo-red)' }}>
                                            -{formatCurrency(Math.abs(variance))}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div style={{ position: 'relative', width: '100%' }}>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    className="sapo-input"
                                    value={actualCash ? Number(actualCash).toLocaleString('vi-VN') : ''}
                                    onChange={e => {
                                        const val = e.target.value.replace(/\D/g, '');
                                        setActualCash(val ? parseInt(val, 10) : 0);
                                    }}
                                    placeholder="0"
                                    style={{
                                        height: 40,
                                        fontSize: 16,
                                        fontWeight: 600,
                                        textAlign: 'right',
                                        paddingRight: 32,
                                        width: '100%',
                                        minWidth: 0,
                                        boxSizing: 'border-box'
                                    }}
                                />
                                <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, fontWeight: 500, color: 'var(--sapo-muted)', pointerEvents: 'none' }}>
                                    đ
                                </span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--sapo-text)' }}>
                                    Người nhận ca
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setEditingRetained(v => !v)}
                                    style={{
                                        border: 'none',
                                        background: 'none',
                                        color: '#64748b',
                                        fontSize: 12,
                                        fontWeight: 500,
                                        cursor: 'pointer',
                                        padding: 0,
                                        textDecoration: 'underline'
                                    }}
                                >
                                    {editingRetained ? 'Ẩn quỹ để lại' : `Quỹ đầu ca: ${formatCurrency(retainedCash)}`}
                                </button>
                            </div>

                            <select
                                className="sapo-input"
                                value={nextCashierId}
                                onChange={e => setNextCashierId(e.target.value)}
                                style={{ height: 40, fontSize: 13.5, fontWeight: 600, width: '100%', minWidth: 0, boxSizing: 'border-box' }}
                            >
                                {users.map(u => {
                                    const rLabel = roles[u.role]?.label || u.role;
                                    return (
                                        <option key={u.id} value={u.id}>
                                            {u.name} ({rLabel})
                                        </option>
                                    );
                                })}
                            </select>

                            {editingRetained && (
                                <div style={{ position: 'relative', width: '100%' }}>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        className="sapo-input"
                                        value={retainedCash ? Number(retainedCash).toLocaleString('vi-VN') : ''}
                                        onChange={e => {
                                            const val = e.target.value.replace(/\D/g, '');
                                            setRetainedCash(val ? parseInt(val, 10) : 0);
                                        }}
                                        placeholder="Tiền đầu ca để lại..."
                                        style={{
                                            height: 38,
                                            fontSize: 14.5,
                                            fontWeight: 600,
                                            textAlign: 'right',
                                            paddingRight: 32,
                                            width: '100%',
                                            minWidth: 0,
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                    <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, fontWeight: 600, color: 'var(--sapo-muted)', pointerEvents: 'none' }}>
                                        đ
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Nút hành động */}
                        <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
                            <button
                                type="button"
                                onClick={handlePrintSlip}
                                className="sapo-btn"
                                style={{ height: 42, padding: '0 14px', fontSize: 13, fontWeight: 600 }}
                            >
                                In phiếu
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmHandover}
                                className="sapo-btn sapo-btn-primary"
                                style={{ height: 42, padding: '0 18px', fontSize: 14, fontWeight: 600, flex: 1 }}
                            >
                                Chốt &amp; Kết ca
                            </button>
                        </div>
                    </>
                )}
            </div>

            {/* Mẫu in phiếu kết ca 80mm */}
            <div style={{ display: 'none' }}>
                <div ref={slipRef} style={{ width: '80mm', padding: '12px', fontFamily: 'monospace', color: '#000000', fontSize: '13px', lineHeight: 1.4 }}>
                    <div style={{ textAlign: 'center', marginBottom: 10 }}>
                        <div style={{ fontSize: '16px', fontWeight: 'bold' }}>SAPO F&amp;B</div>
                        <div style={{ fontSize: '14px', fontWeight: 'bold', margin: '4px 0' }}>PHIẾU BÀN GIAO &amp; KẾT CA</div>
                        <div style={{ fontSize: '12px' }}>Mã ca: {currentShift?.id}</div>
                    </div>

                    <div style={{ borderBottom: '1px dashed #000', paddingBottom: 6, marginBottom: 6 }}>
                        <div>Người giao: <strong>{currentShift?.cashierName}</strong></div>
                        <div>Người nhận: <strong>{nextCashier?.name}</strong></div>
                        <div>Mở ca: {formatDateTime(currentShift?.startTime)}</div>
                        <div>Kết ca: {formatDateTime(new Date())}</div>
                    </div>

                    <div style={{ borderBottom: '1px dashed #000', paddingBottom: 6, marginBottom: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Tiền đầu ca:</span>
                            <span>{formatCurrency(openingCash)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Thu tiền mặt ({cashOrders.length}):</span>
                            <span>{formatCurrency(cashSales)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Chuyển khoản ({transferOrders.length}):</span>
                            <span>{formatCurrency(transferSales)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Thẻ POS ({cardOrders.length}):</span>
                            <span>{formatCurrency(cardSales)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginTop: 4 }}>
                            <span>TỔNG THU ({shiftOrders.length} đơn):</span>
                            <span>{formatCurrency(totalSales)}</span>
                        </div>
                    </div>

                    <div style={{ borderBottom: '1px dashed #000', paddingBottom: 6, marginBottom: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Két lý thuyết:</span>
                            <span>{formatCurrency(theoreticalCash)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Thực tế đếm:</span>
                            <span>{formatCurrency(Number(actualCash || 0))}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                            <span>Chênh lệch:</span>
                            <span>{variance > 0 ? `+${formatCurrency(variance)}` : formatCurrency(variance)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                            <span>Để lại ca sau:</span>
                            <span>{formatCurrency(Number(retainedCash || 0))}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
