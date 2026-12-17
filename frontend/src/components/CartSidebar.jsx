import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';
import NoteModal from './NoteModal';
import PinPadModal from './PinPadModal';
import { isFoodItem } from './ProductSection';
import { playNewOrderSound } from '../utils/soundService';
import { formatSittingDisplay } from '../pages/PosPage';

const parseCartInfo = (key) => {
    if (!key || key === 'Mang về') {
        return {
            title: 'Mang về',
            subtitle: '',
            isTakeaway: true
        };
    }
    const parts = key.split(' - ');
    if (parts.length >= 2) {
        const table = parts[parts.length - 1];
        const area = parts.slice(0, parts.length - 1).join(' - ');
        return {
            title: table,
            subtitle: area,
            isTakeaway: false
        };
    }
    return {
        title: key,
        subtitle: '',
        isTakeaway: false
    };
};

export default function CartSidebar({
    cartItems = [],
    updateQuantity,
    cartKey,
    totalAmount,
    onOpenPayment,
    checkInTime,
    areas = [],
    tableCounts = {},
    onTableActionFinished,
    onCloseMobile
}) {
    const {
        saveCart,
        isCartSaved,
        moveCart,
        mergeCart,
        updateItemDetails,
        clearCart,
        tableCarts,
        savedCarts
    } = useCart();
    const { addToast } = useToast();
    const { currentUser, policies, verifyManagerPin, logSecurityAction } = useAuth();

    const [billDiscount, setBillDiscount] = useState(0);
    const [showDiscountDrawer, setShowDiscountDrawer] = useState(false);
    const [tableModalOpen, setTableModalOpen] = useState(false);
    const [actionArea, setActionArea] = useState('');
    const [selectedTarget, setSelectedTarget] = useState(null); // { area, targetTable, targetKey, count, total, hasOrder }
    const [noteModalItem, setNoteModalItem] = useState(null);
    const [pinAction, setPinAction] = useState(null); // { type: 'CANCEL' | 'DISCOUNT', payload: any }

    const isCartEmpty = cartItems.length === 0;
    const isSaved = isCartSaved(cartKey);
    const cartInfo = useMemo(() => parseCartInfo(cartKey), [cartKey]);

    useEffect(() => {
        setBillDiscount(0);
        setShowDiscountDrawer(false);
    }, [cartKey, isCartEmpty]);

    useEffect(() => {
        if (!tableModalOpen) return;
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                setTableModalOpen(false);
                setSelectedTarget(null);
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [tableModalOpen]);

    const discountPresets = [
        { label: '5%', value: 5 },
        { label: '10%', value: 10 },
        { label: '15%', value: 15 },
        { label: '20%', value: 20 }
    ];

    // Lấy thông tin đơn hàng của bất kỳ bàn nào từ cả bộ nhớ và localStorage
    const getTableSummary = useCallback((targetKey) => {
        const items = (tableCarts[targetKey]?.length > 0 ? tableCarts[targetKey] : savedCarts[targetKey]) || [];
        const count = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
        const total = items.reduce((sum, item) => sum + (Number(item.price) || 0) * (item.quantity || 0), 0);
        return { count, total, hasOrder: items.length > 0 };
    }, [tableCarts, savedCarts]);

    // Phân loại thông minh: Đơn chỉ có đồ uống -> Báo pha chế (Quầy Bar), chỉ có đồ ăn -> Báo bếp (Nhà Bếp), cả hai -> Báo Bếp & Bar
    const kdsDispatchMeta = useMemo(() => {
        if (cartItems.length === 0) {
            return {
                btnLabel: 'Báo chế biến',
                toastMsg: `Đã lưu và gửi chế biến cho ${cartKey}`,
                color: 'var(--sapo-blue)',
                bg: 'rgba(0, 136, 255, 0.06)',
                border: 'var(--sapo-blue)'
            };
        }
        const hasFood = cartItems.some(item => isFoodItem(item));
        const hasDrink = cartItems.some(item => !isFoodItem(item));

        if (hasDrink && !hasFood) {
            return {
                btnLabel: 'Báo pha chế',
                toastMsg: `Đã lưu và gửi đồ uống tới Quầy Bar (${cartKey})`,
                color: '#0088ff',
                bg: '#eff6ff',
                border: '#93c5fd'
            };
        }
        if (hasFood && !hasDrink) {
            return {
                btnLabel: 'Báo bếp',
                toastMsg: `Đã lưu và gửi món ăn tới Nhà Bếp (${cartKey})`,
                color: '#ea580c',
                bg: '#fff7ed',
                border: '#fdba74'
            };
        }
        return {
            btnLabel: 'Báo Bếp & Bar',
            toastMsg: `Đã lưu và gửi đơn tới Bếp & Quầy Bar (${cartKey})`,
            color: '#0088ff',
            bg: '#eff6ff',
            border: '#93c5fd'
        };
    }, [cartItems, cartKey]);

    const handleSendKitchen = useCallback(() => {
        if (isCartEmpty) {
            addToast('Vui lòng chọn món trước khi gửi chế biến.', 'warning');
            return;
        }
        saveCart(cartKey);

        try {
            const savedKds = localStorage.getItem('sapo_kds_tickets');
            const kdsList = savedKds ? JSON.parse(savedKds) : [];
            const ticketId = 'KDS-' + Math.floor(1000 + Math.random() * 9000);
            const newTicket = {
                id: ticketId,
                cartKey,
                createdAt: new Date().toISOString(),
                status: 'PENDING',
                items: cartItems.map(item => ({
                    id: item.id,
                    name: item.name,
                    quantity: item.quantity,
                    note: item.note || '',
                    itemType: item.itemType || (isFoodItem(item) ? 'FOOD' : 'DRINK'),
                    isFood: item.itemType === 'FOOD' || item.isFood === true || isFoodItem(item)
                }))
            };
            const updatedTickets = [newTicket, ...kdsList.slice(0, 49)];
            localStorage.setItem('sapo_kds_tickets', JSON.stringify(updatedTickets));
            window.dispatchEvent(new CustomEvent('sapo_kds_updated', { detail: { isNewOrder: true } }));
            playNewOrderSound();
        } catch (e) {
            console.error('Lỗi gửi KDS:', e);
        }

        addToast(kdsDispatchMeta.toastMsg, 'success');
    }, [isCartEmpty, saveCart, cartKey, cartItems, addToast, kdsDispatchMeta.toastMsg]);

    useEffect(() => {
        const handleCartKeys = (e) => {
            if (e.key === 'F9') {
                e.preventDefault();
                if (!isCartEmpty) {
                    handleSendKitchen();
                }
            }
        };
        window.addEventListener('keydown', handleCartKeys);
        return () => window.removeEventListener('keydown', handleCartKeys);
    }, [isCartEmpty, handleSendKitchen]);

    const executeClearCart = () => {
        clearCart(cartKey);
        setBillDiscount(0);
        setShowDiscountDrawer(false);
        addToast(`Đã hủy đơn của ${cartKey}`, 'info');
    };

    const handleClearCurrentCart = () => {
        if (isCartEmpty) return;
        const safePolicies = policies || {};
        if (isSaved && safePolicies.requireManagerForCancel && currentUser?.role !== 'ADMIN') {
            setPinAction({ type: 'CANCEL' });
            return;
        }
        if (window.confirm(`Hủy toàn bộ đơn hàng của [${cartKey}]?`)) {
            if (isSaved && typeof logSecurityAction === 'function') {
                logSecurityAction('CANCEL_ORDER', `Hủy đơn đã lưu của ${cartKey} (${formatCurrency(totalAmount)})`);
            }
            executeClearCart();
        }
    };

    const handleDeleteItem = (itemId) => {
        const item = cartItems.find(i => i.id === itemId);
        if (item) {
            updateQuantity(cartKey, itemId, -item.quantity);
        }
    };

    const applyDiscountValue = (numericValue) => {
        const clamped = Math.min(Math.max(numericValue, 0), 100);
        const safePolicies = policies || {};
        if (clamped > 20 && safePolicies.requireManagerForDiscount && currentUser?.role !== 'ADMIN') {
            setPinAction({ type: 'DISCOUNT', payload: clamped });
            return;
        }
        setBillDiscount(clamped);
        if (clamped === 0) {
            setShowDiscountDrawer(false);
        }
    };

    const handleDiscountChange = (value) => {
        const numericValue = Number(value || 0);
        applyDiscountValue(numericValue);
    };

    const handleVerifySecurityPin = (pin) => {
        if (!pinAction) return { success: false };
        const actionDesc = pinAction.type === 'CANCEL'
            ? `Duyệt hủy đơn đã lưu [${cartKey}] (${formatCurrency(totalAmount)})`
            : `Duyệt giảm giá ${pinAction.payload}% cho [${cartKey}]`;

        const res = verifyManagerPin(pin, actionDesc);
        if (res.success) {
            if (pinAction.type === 'CANCEL') {
                executeClearCart();
            } else if (pinAction.type === 'DISCOUNT') {
                setBillDiscount(pinAction.payload);
                addToast(`Đã duyệt giảm giá ${pinAction.payload}%`, 'success');
            }
            setPinAction(null);
            return { success: true };
        }
        return res;
    };

    const handleCheckoutClick = () => {
        if (currentUser?.role === 'STAFF') {
            addToast('Nhân viên Phục vụ chỉ ghi món và báo bếp. Chuyển ca sang Thu ngân hoặc Quản lý để thu tiền.', 'warning');
            return;
        }
        onOpenPayment({ subtotal: totalAmount, discountPercent: billDiscount, finalAmount });
    };

    const handleOpenTableModal = () => {
        setSelectedTarget(null);
        setActionArea(areas.find(a => a !== 'Mang về') || areas[0] || '');
        setTableModalOpen(true);
    };

    const handleSelectTargetTable = (area, tableName) => {
        const targetKey = `${area} - ${tableName}`;
        if (targetKey === cartKey) return;

        const summary = getTableSummary(targetKey);
        setSelectedTarget({
            area,
            targetTable: tableName,
            targetKey,
            ...summary
        });
    };

    const handleExecuteTableAction = () => {
        if (!selectedTarget) return;
        const { area, targetTable, targetKey, hasOrder } = selectedTarget;

        if (hasOrder) {
            mergeCart(cartKey, targetKey);
            addToast(`Đã gộp đơn từ [${cartKey}] vào [${targetKey}].`, 'success');
        } else {
            moveCart(cartKey, targetKey);
            addToast(`Đã chuyển đơn từ [${cartKey}] sang [${targetKey}].`, 'success');
        }

        if (typeof onTableActionFinished === 'function') {
            onTableActionFinished(area, targetTable);
        }
        setTableModalOpen(false);
        setSelectedTarget(null);
    };

    const discountAmount = totalAmount * billDiscount / 100;
    const finalAmount = Math.max(0, totalAmount - discountAmount);

    // Danh sách bàn trong khu vực hiện đang xem của modal
    const currentAreaTableList = useMemo(() => {
        if (!actionArea) return [];
        return Array.from({ length: tableCounts[actionArea] || 0 }, (_, index) => {
            const tName = `Bàn ${index + 1}`;
            const tKey = `${actionArea} - ${tName}`;
            const isCurrent = tKey === cartKey;
            const summary = getTableSummary(tKey);
            return {
                targetTable: tName,
                targetKey: tKey,
                isCurrent,
                ...summary
            };
        });
    }, [actionArea, tableCounts, cartKey, getTableSummary]);

    return (
        <aside className="sapo-cart-sidebar">
            {onCloseMobile && (
                <div className="sapo-hide-desktop" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: '#f8fafc', borderBottom: '1px solid var(--sapo-border)' }}>
                    <button
                        type="button"
                        onClick={onCloseMobile}
                        className="sapo-btn"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 800, padding: '5px 12px', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 8, cursor: 'pointer' }}
                    >
                        <span>← Chọn thêm món</span>
                    </button>
                    <span style={{ fontSize: 13.5, fontWeight: 900, color: 'var(--sapo-blue)' }}>Giỏ hàng</span>
                </div>
            )}
            {/* Header: Ultra-minimal identity bar */}
            <div className="sapo-cart-header-minimal">
                <div className="sapo-cart-head-row1">
                    <div className="sapo-cart-head-title-wrap">
                        {!isCartEmpty && (
                            <span
                                className={`sapo-status-dot ${isSaved ? 'saved' : 'pending'}`}
                                title={isSaved ? 'Đang phục vụ' : 'Chưa gửi bếp'}
                            />
                        )}
                        <h2 className="sapo-cart-title">{cartInfo.title}</h2>
                    </div>

                    {!isCartEmpty && (
                        <div className="sapo-cart-head-actions">
                            {!cartInfo.isTakeaway && (
                                <button
                                    type="button"
                                    className="sapo-head-btn"
                                    onClick={handleOpenTableModal}
                                    title="Chuyển hoặc gộp bàn"
                                >
                                    Chuyển / Gộp
                                </button>
                            )}
                            <button
                                type="button"
                                className="sapo-head-btn danger"
                                onClick={handleClearCurrentCart}
                                title="Hủy đơn này"
                            >
                                Hủy
                            </button>
                        </div>
                    )}
                </div>

                <div className="sapo-cart-head-row2">
                    <span className="sapo-cart-subtitle">
                        {cartInfo.subtitle}
                    </span>
                    {checkInTime && !isCartEmpty && (
                        <span className="sapo-cart-time-sub">
                            {formatSittingDisplay(checkInTime)}
                        </span>
                    )}
                </div>
            </div>

            {/* Cart Items List: Flat, sleek receipt rows */}
            <div className="sapo-cart-items-minimal">
                {isCartEmpty ? (
                    <div className="sapo-cart-empty-minimal">
                        <div className="sapo-cart-empty-text">Chưa có món nào</div>
                    </div>
                ) : (
                    cartItems.map(item => {
                        const itemSubtotal = (Number(item.price) || 0) * item.quantity;
                        return (
                            <div key={item.id} className="sapo-cart-row">
                                <div className="sapo-cart-row-main">
                                    {/* Capsule stepper on left */}
                                    <div className="sapo-mini-stepper">
                                        <button
                                            type="button"
                                            className="sapo-mini-step-btn"
                                            onClick={() => updateQuantity(cartKey, item.id, -1)}
                                        >
                                            -
                                        </button>
                                        <span className="sapo-mini-step-val">{item.quantity}</span>
                                        <button
                                            type="button"
                                            className="sapo-mini-step-btn"
                                            onClick={() => updateQuantity(cartKey, item.id, 1)}
                                        >
                                            +
                                        </button>
                                    </div>

                                    {/* Item Info in center */}
                                    <div className="sapo-cart-row-info">
                                        <div className="sapo-cart-row-title-line">
                                            <span className="sapo-cart-row-name">{item.name}</span>
                                        </div>

                                        <div className="sapo-cart-row-subline">
                                            {item.note ? (
                                                <button
                                                    type="button"
                                                    className="sapo-note-text-link active"
                                                    onClick={() => setNoteModalItem(item)}
                                                >
                                                    {item.note}
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="sapo-note-text-link"
                                                    onClick={() => setNoteModalItem(item)}
                                                >
                                                    + Ghi chú
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Price and delete on right */}
                                    <div className="sapo-cart-row-right">
                                        <span className="sapo-cart-row-price">
                                            {formatCurrency(itemSubtotal)}
                                        </span>
                                        <button
                                            type="button"
                                            className="sapo-row-del-btn"
                                            onClick={() => handleDeleteItem(item.id)}
                                            title="Xóa món khỏi đơn"
                                        >
                                            x
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Footer: Streamlined Summary and Single-Row Action Buttons */}
            <div className="sapo-cart-footer-minimal">
                <div className="sapo-cart-summary-minimal">
                    {/* Discount line if active */}
                    {billDiscount > 0 ? (
                        <div className="sapo-sum-line discount">
                            <span>Giảm giá ({billDiscount}%):</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span className="sapo-sum-val discount">-{formatCurrency(discountAmount)}</span>
                                <button
                                    type="button"
                                    className="sapo-mini-link danger"
                                    onClick={() => applyDiscountValue(0)}
                                >
                                    [Bỏ]
                                </button>
                            </div>
                        </div>
                    ) : showDiscountDrawer ? (
                        <div className="sapo-inline-discount-picker">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                                <span style={{ fontSize: 12, fontWeight: 750, color: 'var(--sapo-muted)' }}>Mức giảm giá:</span>
                                <button type="button" className="sapo-mini-link" onClick={() => setShowDiscountDrawer(false)}>Đóng</button>
                            </div>
                            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                                {discountPresets.map(preset => (
                                    <button
                                        key={preset.value}
                                        type="button"
                                        onClick={() => { applyDiscountValue(preset.value); setShowDiscountDrawer(false); }}
                                        className="sapo-btn"
                                        style={{ padding: '3px 8px', fontSize: 12, fontWeight: 800, flex: 1 }}
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={billDiscount || ''}
                                    onChange={e => handleDiscountChange(e.target.value)}
                                    className="sapo-input"
                                    style={{ width: 44, padding: '3px', fontSize: 12, textAlign: 'center', fontWeight: 800 }}
                                />
                                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--sapo-muted)' }}>%</span>
                            </div>
                        </div>
                    ) : null}

                    {/* Subtotal if discount applied */}
                    {billDiscount > 0 && (
                        <div className="sapo-sum-line subtotal">
                            <span>Tạm tính ({cartItems.reduce((s, i) => s + i.quantity, 0)} món):</span>
                            <span className="sapo-sum-val">{formatCurrency(totalAmount)}</span>
                        </div>
                    )}

                    {/* Total Line */}
                    <div className="sapo-sum-line total">
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                            <span className="sapo-sum-total-label">Tổng cộng:</span>
                            {!showDiscountDrawer && billDiscount === 0 && !isCartEmpty && (
                                <button
                                    type="button"
                                    className="sapo-mini-link"
                                    onClick={() => setShowDiscountDrawer(true)}
                                >
                                    + Giảm giá
                                </button>
                            )}
                        </div>
                        <span className="sapo-sum-total-val">{formatCurrency(finalAmount)}</span>
                    </div>
                </div>

                {/* Single-Row Action Panel: Never stacks multiple button rows */}
                <div className="sapo-cart-single-action-row">
                    {isCartEmpty ? (
                        <button
                            type="button"
                            disabled
                            className="sapo-btn sapo-btn-full"
                            style={{ padding: '12px', fontSize: '14.5px', fontWeight: 850, opacity: 0.5, cursor: 'not-allowed' }}
                        >
                            Thanh toán
                        </button>
                    ) : currentUser?.role === 'STAFF' ? (
                        <button
                            type="button"
                            onClick={handleSendKitchen}
                            className="sapo-btn sapo-btn-primary"
                            style={{
                                flex: 1,
                                padding: '10px 14px',
                                fontSize: '14px',
                                fontWeight: 600
                            }}
                        >
                            {kdsDispatchMeta.btnLabel}
                        </button>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={handleSendKitchen}
                                className="sapo-btn"
                                style={{
                                    flex: 1,
                                    padding: '10px 8px',
                                    fontSize: '13.5px',
                                    fontWeight: 600,
                                    color: '#1d4ed8',
                                    background: '#eff6ff',
                                    borderColor: '#bfdbfe'
                                }}
                            >
                                {kdsDispatchMeta.btnLabel}
                            </button>
                            <button
                                type="button"
                                onClick={handleCheckoutClick}
                                className="sapo-btn sapo-btn-primary sapo-cart-btn-pay"
                                style={{ flex: 1.35, padding: '10px 10px', fontSize: '14px', fontWeight: 600 }}
                            >
                                Thanh toán
                            </button>
                        </>
                    )}
                </div>
            </div>

            <NoteModal
                isOpen={!!noteModalItem}
                onClose={() => setNoteModalItem(null)}
                item={noteModalItem}
                onSave={(itemId, newNote, extraPrice) => {
                    updateItemDetails(cartKey, itemId, { note: newNote, extraPrice: extraPrice || 0 });
                    addToast('Đã lưu ghi chú món', 'success');
                }}
            />

            <PinPadModal
                isOpen={!!pinAction}
                onClose={() => setPinAction(null)}
                title="Yêu cầu quyền Quản lý"
                subtitle={
                    pinAction?.type === 'CANCEL'
                        ? `Nhập mã PIN Quản lý để hủy đơn đã lưu [${cartKey}]`
                        : `Nhập mã PIN Quản lý để áp dụng giảm giá ${pinAction?.payload}%`
                }
                onVerify={handleVerifySecurityPin}
            />

            {/* Smart Unified Table Action Modal (Mounted directly to document.body to prevent clipping) */}
            {tableModalOpen && createPortal(
                <div
                    className="sapo-modal-overlay"
                    onClick={() => { setTableModalOpen(false); setSelectedTarget(null); }}
                    style={{ zIndex: 99999 }}
                >
                    <div className="sapo-table-action-modal-clean" onClick={e => e.stopPropagation()}>
                        {/* Header: Title + Close */}
                        <div className="sapo-clean-modal-head">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 16, fontWeight: 850, color: 'var(--sapo-text)' }}>Chuyển / Gộp bàn</span>
                                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--sapo-blue)', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: 999 }}>
                                    {cartInfo.title} • {formatCurrency(totalAmount)}
                                </span>
                            </div>
                            <button
                                type="button"
                                className="sapo-clean-close-btn"
                                onClick={() => { setTableModalOpen(false); setSelectedTarget(null); }}
                            >
                                Đóng
                            </button>
                        </div>

                        {/* Area Filter Pills */}
                        <div className="sapo-clean-area-pills">
                            {areas.filter(a => a !== 'Mang về').map(area => (
                                <button
                                    key={area}
                                    type="button"
                                    onClick={() => { setActionArea(area); setSelectedTarget(null); }}
                                    className={`sapo-clean-pill ${actionArea === area ? 'active' : ''}`}
                                >
                                    {area}
                                </button>
                            ))}
                        </div>

                        {/* Clean Table Grid */}
                        <div className="sapo-clean-table-grid">
                            {currentAreaTableList.map(item => {
                                const isSelected = selectedTarget?.targetKey === item.targetKey;
                                const isDisabled = item.isCurrent;

                                return (
                                    <button
                                        key={item.targetTable}
                                        type="button"
                                        disabled={isDisabled}
                                        onClick={() => handleSelectTargetTable(actionArea, item.targetTable)}
                                        className={`sapo-clean-tile ${item.hasOrder ? 'occupied' : ''} ${isSelected ? 'selected' : ''}`}
                                    >
                                        {item.isCurrent ? (
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                                <span className="sapo-clean-tile-name" style={{ color: '#64748b' }}>{item.targetTable}</span>
                                                <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700 }}>Đang chọn</span>
                                            </div>
                                        ) : item.hasOrder ? (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                                    <span className="sapo-clean-tile-name">{item.targetTable}</span>
                                                    <span className="sapo-badge sapo-badge-blue" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                                                        {item.count} món
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: 13, fontWeight: 850, color: 'var(--sapo-blue)' }}>
                                                    {formatCurrency(item.total)}
                                                </div>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                                                <span className="sapo-clean-tile-name" style={{ fontSize: 15, fontWeight: 750, color: '#334155' }}>
                                                    {item.targetTable}
                                                </span>
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Clean Confirmation Bar */}
                        {selectedTarget && (
                            <div className={`sapo-clean-confirm-bar ${selectedTarget.hasOrder ? 'merge-mode' : ''}`}>
                                <div className="sapo-clean-confirm-text">
                                    {selectedTarget.hasOrder ? (
                                        <div>
                                            <div>Gộp vào <strong>{selectedTarget.targetTable}</strong> ({formatCurrency(selectedTarget.total)})</div>
                                            <div style={{ fontSize: 11.5, opacity: 0.85, marginTop: 1 }}>
                                                Tổng sau gộp: <strong>{formatCurrency(totalAmount + selectedTarget.total)}</strong>
                                            </div>
                                        </div>
                                    ) : (
                                        <span>Chuyển đơn từ <strong>{cartInfo.title}</strong> sang <strong>{selectedTarget.targetTable}</strong></span>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    className="sapo-btn sapo-btn-primary"
                                    onClick={handleExecuteTableAction}
                                    style={{ padding: '8px 18px', fontSize: 13.5, fontWeight: 850, whiteSpace: 'nowrap' }}
                                >
                                    {selectedTarget.hasOrder ? 'Gộp bàn' : 'Chuyển bàn'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>,
                document.body
            )}
        </aside>
    );
}
