import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';

export default function PinPadModal({
    isOpen,
    onClose,
    onVerify,
    onSuccess,
    title = 'Xác thực mã PIN',
    subtitle = '',
    description = '',
    requireRole = 'ADMIN',
    targetUserId = null
}) {
    const { verifyManagerPin, verifyUserPin, users, currentUser } = useAuth();
    const [pin, setPin] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [shake, setShake] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setPin('');
            setErrorMsg('');
            setShake(false);
        }
    }, [isOpen]);

    const triggerError = useCallback((msg) => {
        setErrorMsg(msg);
        setShake(true);
        setTimeout(() => {
            setShake(false);
            setPin('');
        }, 500);
    }, []);

    const validatePin = useCallback((inputPin) => {
        if (typeof onVerify === 'function') {
            const res = onVerify(inputPin);
            if (res && (res.success || res.valid)) {
                if (typeof onSuccess === 'function') {
                    onSuccess(res.admin || res.manager || res.user);
                }
                onClose();
            } else {
                triggerError(res?.message || 'Mã PIN không chính xác');
            }
            return;
        }

        if (requireRole === 'ADMIN') {
            const res = verifyManagerPin(inputPin);
            if (res.valid || res.success) {
                if (typeof onSuccess === 'function') onSuccess(res.admin || res.manager);
                onClose();
            } else {
                triggerError(res.message || 'Mã PIN Quản lý không đúng');
            }
        } else if (targetUserId) {
            const valid = verifyUserPin(targetUserId, inputPin);
            if (valid) {
                const u = users.find(x => x.id === targetUserId);
                if (typeof onSuccess === 'function') onSuccess(u);
                onClose();
            } else {
                triggerError('Mã PIN không chính xác');
            }
        } else if (currentUser) {
            const valid = verifyUserPin(currentUser.id, inputPin);
            if (valid) {
                if (typeof onSuccess === 'function') onSuccess(currentUser);
                onClose();
            } else {
                triggerError('Mã PIN không chính xác');
            }
        } else {
            triggerError('Lỗi xác thực');
        }
    }, [onVerify, onSuccess, onClose, requireRole, verifyManagerPin, targetUserId, verifyUserPin, users, currentUser, triggerError]);

    const handlePressDigit = useCallback((digit) => {
        setPin(prev => {
            if (prev.length >= 4) return prev;
            const nextPin = prev + digit;
            setErrorMsg('');
            if (nextPin.length === 4) {
                setTimeout(() => validatePin(nextPin), 0);
            }
            return nextPin;
        });
    }, [validatePin]);

    const handleBackspace = useCallback(() => {
        setPin(prev => prev.slice(0, -1));
        setErrorMsg('');
    }, []);

    const handleClear = useCallback(() => {
        setPin('');
        setErrorMsg('');
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (e.key >= '0' && e.key <= '9') {
                handlePressDigit(e.key);
            } else if (e.key === 'Backspace') {
                handleBackspace();
            } else if (e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, handlePressDigit, handleBackspace, onClose]);

    if (!isOpen || typeof document === 'undefined') return null;

    const displaySub = subtitle || description || (requireRole === 'ADMIN' ? 'Nhập mã PIN Quản lý (Mặc định: 1234)' : 'Nhập 4 số PIN');

    return createPortal(
        <div
            className="sapo-modal-overlay"
            onClick={onClose}
        >
            <div
                className={`sapo-modal ${shake ? 'sapo-shake-anim' : ''}`}
                style={{
                    width: 370,
                    maxWidth: 'calc(100vw - 24px)',
                    padding: 20,
                    textAlign: 'center',
                    borderRadius: 16
                }}
                onClick={e => e.stopPropagation()}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, gap: 8 }}>
                    <div style={{ textAlign: 'left' }}>
                        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--sapo-text)' }}>
                            {title}
                        </h3>
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--sapo-muted)' }}>
                            {displaySub}
                        </p>
                    </div>
                    <button type="button" className="sapo-btn" onClick={onClose} style={{ fontSize: 12.5, padding: '4px 10px' }}>
                        Đóng
                    </button>
                </div>

                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: 12,
                    margin: '12px 0',
                    padding: '14px',
                    background: '#f8fafc',
                    borderRadius: 12,
                    border: '1px solid var(--sapo-border)'
                }}>
                    {[0, 1, 2, 3].map(index => {
                        const filled = pin.length > index;
                        return (
                            <div
                                key={index}
                                style={{
                                    width: 42,
                                    height: 46,
                                    borderRadius: 9,
                                    border: filled ? '2px solid var(--sapo-blue)' : '1.5px solid #cbd5e1',
                                    background: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                {filled && (
                                    <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--sapo-blue)' }} />
                                )}
                            </div>
                        );
                    })}
                </div>

                {errorMsg && (
                    <div style={{ color: 'var(--sapo-red)', fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
                        {errorMsg}
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 8 }}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                        <button
                            key={num}
                            type="button"
                            onClick={() => handlePressDigit(String(num))}
                            className="sapo-btn"
                            style={{ height: 50, fontSize: 19, fontWeight: 600, background: '#f8fafc' }}
                        >
                            {num}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={handleClear}
                        className="sapo-btn"
                        style={{ height: 50, fontSize: 13.5, fontWeight: 600, color: 'var(--sapo-muted)', background: '#f1f5f9' }}
                    >
                        Xóa
                    </button>
                    <button
                        type="button"
                        onClick={() => handlePressDigit('0')}
                        className="sapo-btn"
                        style={{ height: 50, fontSize: 19, fontWeight: 600, background: '#f8fafc' }}
                    >
                        0
                    </button>
                    <button
                        type="button"
                        onClick={handleBackspace}
                        className="sapo-btn sapo-btn-danger"
                        style={{ height: 50, fontSize: 13.5, fontWeight: 600 }}
                    >
                        Lùi
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
