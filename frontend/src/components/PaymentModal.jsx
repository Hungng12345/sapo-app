import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatCurrency } from '../utils/formatters';
import { playPaymentSuccessSound } from '../utils/soundService';

const PAYMENT_METHODS = [
    { id: 'CASH', label: 'Tiền mặt' },
    { id: 'TRANSFER', label: 'Chuyển khoản QR' },
    { id: 'CARD', label: 'Thẻ / POS' }
];

export default function PaymentModal({
    isOpen,
    onClose,
    onConfirm,
    cartKey,
    subtotal,
    discountPercent,
    finalAmount
}) {
    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [cashReceived, setCashReceived] = useState('');
    const [processing, setProcessing] = useState(false);
    const [showCopyToast, setShowCopyToast] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setPaymentMethod('CASH');
            setCashReceived('');
            setProcessing(false);
            setShowCopyToast(false);
        }
    }, [isOpen]);

    const discountAmount = subtotal * discountPercent / 100;
    const received = Number(cashReceived) || 0;
    const change = paymentMethod === 'CASH' && received > 0 ? Math.max(0, received - finalAmount) : 0;
    const canPay = paymentMethod !== 'CASH' || received === 0 || received >= finalAmount;

    const handleConfirm = useCallback(async (showReceipt = false) => {
        if (!canPay || processing) return;
        setProcessing(true);
        try {
            await onConfirm({
                paymentMethod,
                cashReceived: received || finalAmount,
                change,
                showReceipt
            });
            playPaymentSuccessSound();
        } finally {
            setProcessing(false);
        }
    }, [canPay, processing, onConfirm, paymentMethod, received, finalAmount, change]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
            } else if (e.key === 'Enter' && e.target?.tagName !== 'BUTTON') {
                e.preventDefault();
                handleConfirm(false);
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, onClose, handleConfirm]);

    if (!isOpen || typeof document === 'undefined') return null;

    const rawSuggestions = [
        Math.ceil(finalAmount / 10000) * 10000,
        Math.ceil(finalAmount / 50000) * 50000,
        Math.ceil(finalAmount / 100000) * 100000,
        100000,
        200000,
        500000
    ];
    const quickAmounts = Array.from(new Set(rawSuggestions))
        .filter(v => v > finalAmount)
        .sort((a, b) => a - b)
        .slice(0, 3);

    const handleCopySTK = () => {
        const text = '0123456789';
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).catch(() => {});
        } else {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            } catch {}
        }
        setShowCopyToast(true);
        setTimeout(() => setShowCopyToast(false), 1500);
    };

    const qrUrl = `https://img.vietqr.io/image/vietcombank-0123456789-qr_only.png?amount=${finalAmount}&addInfo=${encodeURIComponent(`TT ${cartKey}`)}&accountName=CTY%20TNHH%20NUOC%20SAPO`;

    const displayLocation =
        cartKey && cartKey.includes(' - ')
            ? `${cartKey.split(' - ').slice(-1)[0]} • ${cartKey.split(' - ')[0]}`
            : cartKey || 'Mang về';

    return createPortal(
        <div className="sapo-modal-overlay" onClick={onClose}>
            <div
                className="sapo-modal sapo-payment-modal"
                style={{ width: 490, maxWidth: 'calc(100vw - 24px)', boxSizing: 'border-box', userSelect: 'none' }}
                onClick={e => e.stopPropagation()}
            >
                <div className="sapo-payment-header">
                    <div>
                        <div className="sapo-payment-label">Thanh toán</div>
                        <div className="sapo-payment-location">{displayLocation}</div>
                    </div>
                    <button type="button" className="sapo-btn" onClick={onClose} style={{ padding: '4px 10px', fontSize: 12 }}>
                        Đóng
                    </button>
                </div>

                <div className="sapo-payment-body">
                    <div className="sapo-payment-summary">
                        {discountPercent > 0 && (
                            <>
                                <div className="sapo-payment-row">
                                    <span>Tạm tính</span>
                                    <span>{formatCurrency(subtotal)}</span>
                                </div>
                                <div className="sapo-payment-row sapo-payment-discount">
                                    <span>Giảm giá ({discountPercent}%)</span>
                                    <span>-{formatCurrency(discountAmount)}</span>
                                </div>
                            </>
                        )}
                        <div className="sapo-payment-total">
                            <span>Tổng cộng</span>
                            <span className="sapo-payment-amount">{formatCurrency(finalAmount)}</span>
                        </div>
                    </div>

                    <div className="sapo-payment-section">
                        <div className="sapo-payment-methods">
                            {PAYMENT_METHODS.map(method => (
                                <button
                                    key={method.id}
                                    type="button"
                                    className={`sapo-payment-method ${paymentMethod === method.id ? 'active' : ''}`}
                                    onClick={() => setPaymentMethod(method.id)}
                                    style={{ padding: '12px 8px' }}
                                >
                                    <span style={{ fontSize: 13.5, fontWeight: 800 }}>{method.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {paymentMethod === 'CASH' && (
                        <div className="sapo-payment-section">
                            <div className="sapo-payment-section-title" style={{ marginBottom: 6 }}>
                                Tiền khách đưa
                            </div>

                            <div style={{ display: 'flex', gap: 8 }}>
                                <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
                                    <input
                                        className="sapo-input sapo-payment-cash-input"
                                        type="text"
                                        inputMode="numeric"
                                        placeholder={Number(finalAmount || 0).toLocaleString('vi-VN')}
                                        value={cashReceived ? Number(cashReceived).toLocaleString('vi-VN') : ''}
                                        onChange={e => {
                                            const val = e.target.value.replace(/\D/g, '');
                                            setCashReceived(val);
                                        }}
                                        style={{ width: '100%', boxSizing: 'border-box', fontSize: 17, fontWeight: 800, textAlign: 'right', paddingRight: 32 }}
                                    />
                                    <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13.5, fontWeight: 800, color: 'var(--sapo-muted)', pointerEvents: 'none' }}>
                                        đ
                                    </span>
                                </div>
                                {cashReceived && (
                                    <button
                                        type="button"
                                        className="sapo-btn"
                                        onClick={() => setCashReceived('')}
                                        style={{ padding: '0 12px', color: 'var(--sapo-muted)', fontSize: 12.5 }}
                                    >
                                        Xóa
                                    </button>
                                )}
                            </div>

                            <div className="sapo-payment-quick-amounts" style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                <button
                                    type="button"
                                    className={`sapo-btn ${cashReceived === '' || received === finalAmount ? 'sapo-btn-primary' : ''}`}
                                    onClick={() => setCashReceived('')}
                                    style={{ fontSize: 12.5, padding: '6px 11px', fontWeight: 750 }}
                                >
                                    Vừa đủ
                                </button>
                                {quickAmounts.map(amount => (
                                    <button
                                        key={amount}
                                        type="button"
                                        className={`sapo-btn ${received === amount ? 'sapo-btn-primary' : ''}`}
                                        onClick={() => setCashReceived(String(amount))}
                                        style={{ fontSize: 12.5, padding: '6px 11px', fontWeight: 750 }}
                                    >
                                        {formatCurrency(amount)}
                                    </button>
                                ))}
                            </div>

                            {received > 0 && (
                                <div className={`sapo-payment-change ${canPay ? 'ok' : 'warn'}`} style={{ marginTop: 8, fontSize: 14.5 }}>
                                    {received < finalAmount ? (
                                        <span>Còn thiếu: <strong>{formatCurrency(finalAmount - received)}</strong></span>
                                    ) : (
                                        <span>Tiền thừa trả khách: <strong>{formatCurrency(change)}</strong></span>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {paymentMethod === 'TRANSFER' && (
                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                background: '#f8fafc',
                                padding: '14px 12px',
                                borderRadius: 14,
                                border: '1px solid #e2e8f0',
                                position: 'relative'
                            }}
                        >
                            {showCopyToast && (
                                <div
                                    style={{
                                        position: 'absolute',
                                        top: 10,
                                        background: '#0f172a',
                                        color: '#ffffff',
                                        padding: '4px 12px',
                                        borderRadius: 999,
                                        fontSize: 12,
                                        fontWeight: 700,
                                        zIndex: 10
                                    }}
                                >
                                    Đã sao chép STK!
                                </div>
                            )}

                            <div style={{ background: '#ffffff', padding: 8, borderRadius: 12, border: '1px solid #cbd5e1' }}>
                                <img
                                    src={qrUrl}
                                    alt="Mã QR Vietcombank"
                                    style={{ width: 165, height: 165, objectFit: 'contain', display: 'block' }}
                                />
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                                <span style={{ color: '#0088ff' }}>Vietcombank</span>
                                <span style={{ color: '#94a3b8' }}>•</span>
                                <span>0123456789</span>
                                <button
                                    type="button"
                                    className="sapo-btn"
                                    onClick={handleCopySTK}
                                    style={{ padding: '2px 8px', fontSize: 11.5, borderRadius: 6, background: '#eff6ff', color: '#0088ff', borderColor: '#bfdbfe' }}
                                >
                                    Sao chép
                                </button>
                            </div>
                        </div>
                    )}

                    {paymentMethod === 'CARD' && (
                        <div style={{ padding: '14px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center', fontSize: 13.5, fontWeight: 500, color: '#475569' }}>
                            Quẹt thẻ POS
                        </div>
                    )}
                </div>

                <div className="sapo-payment-footer" style={{ display: 'flex', gap: 8 }}>
                    <button
                        type="button"
                        className="sapo-btn"
                        disabled={!canPay || processing}
                        onClick={() => handleConfirm(true)}
                        style={{ padding: '10px 14px', fontSize: 13, fontWeight: 600 }}
                    >
                        In bill
                    </button>
                    <button
                        type="button"
                        className="sapo-btn sapo-btn-primary"
                        disabled={!canPay || processing}
                        onClick={() => handleConfirm(false)}
                        style={{ flex: 1, padding: '10px 16px', fontSize: 14, fontWeight: 600 }}
                    >
                        {processing ? 'Đang xử lý...' : 'Thanh toán'}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
