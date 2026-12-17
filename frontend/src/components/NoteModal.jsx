import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { isFoodItem } from './ProductSection';
import { formatCurrency } from '../utils/formatters';

const DRINK_OPTIONS = [
    { label: 'Ít đá', tag: 'Ít đá', extra: 0 },
    { label: 'Không đá', tag: 'Không đá', extra: 0 },
    { label: 'Đá riêng', tag: 'Đá riêng', extra: 0 },
    { label: 'Ít đường', tag: 'Ít đường', extra: 0 },
    { label: 'Không đường', tag: 'Không đường', extra: 0 },
    { label: 'Trân châu (+5k)', tag: 'Thêm trân châu', extra: 5000 },
    { label: 'Kem cheese (+10k)', tag: 'Thêm kem cheese', extra: 10000 },
    { label: 'Mang về', tag: 'Mang về', extra: 0 }
];

const FOOD_OPTIONS = [
    { label: 'Không hành', tag: 'Không hành', extra: 0 },
    { label: 'Ít cay', tag: 'Ít cay', extra: 0 },
    { label: 'Không cay', tag: 'Không cay', extra: 0 },
    { label: 'Thêm trứng (+7k)', tag: 'Thêm trứng', extra: 7000 },
    { label: 'Mang về', tag: 'Mang về', extra: 0 }
];

export default function NoteModal({ isOpen, onClose, onSave, item }) {
    const [noteText, setNoteText] = useState('');
    const [extraPrice, setExtraPrice] = useState(0);

    useEffect(() => {
        if (isOpen && item) {
            setNoteText(item.note || '');
            setExtraPrice(item.extraPrice || 0);
        }
    }, [isOpen, item]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, onClose]);

    if (!isOpen || !item || typeof document === 'undefined') return null;

    const isFood = isFoodItem(item);
    const options = isFood ? FOOD_OPTIONS : DRINK_OPTIONS;
    const baseUnitPrice = item.basePrice ?? Math.max(0, (item.price || 0) - (item.extraPrice || 0));

    const handleToggleOption = (opt) => {
        const tag = opt.tag || opt.label;
        const exists = noteText.includes(tag);

        if (exists) {
            const nextText = noteText
                .replace(tag, '')
                .replace(/,\s*,/g, ',')
                .replace(/^[\s,]+|[\s,]+$/g, '')
                .trim();
            setNoteText(nextText);
            if (opt.extra) {
                setExtraPrice(prev => Math.max(0, prev - opt.extra));
            }
        } else {
            const nextText = noteText ? `${noteText}, ${tag}` : tag;
            setNoteText(nextText);
            if (opt.extra) {
                setExtraPrice(prev => prev + opt.extra);
            }
        }
    };

    const handleClearNote = () => {
        setNoteText('');
        setExtraPrice(0);
    };

    const handleConfirm = () => {
        if (typeof onSave === 'function') {
            onSave(item.id, noteText.trim(), extraPrice);
        }
        onClose();
    };

    return createPortal(
        <div className="sapo-modal-overlay" onClick={onClose}>
            <div
                className="sapo-modal"
                style={{ width: 440, maxWidth: 'calc(100vw - 24px)', padding: 0, overflow: 'hidden' }}
                onClick={e => e.stopPropagation()}
            >
                <div style={{ padding: '14px 18px', background: '#f8fafc', borderBottom: '1px solid var(--sapo-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--sapo-text)' }}>
                            {item.name}
                        </h3>
                        <div style={{ fontSize: 12.5, color: 'var(--sapo-muted)', marginTop: 2 }}>
                            {formatCurrency(baseUnitPrice)}
                        </div>
                    </div>
                    <button type="button" className="sapo-btn" onClick={onClose} style={{ padding: '4px 10px', fontSize: 12.5 }}>
                        Đóng
                    </button>
                </div>

                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {options.map(opt => {
                            const tag = opt.tag || opt.label;
                            const active = noteText.includes(tag);
                            return (
                                <button
                                    key={opt.label}
                                    type="button"
                                    onClick={() => handleToggleOption(opt)}
                                    className={`sapo-btn ${active ? 'sapo-btn-primary' : ''}`}
                                    style={{
                                        padding: '6px 11px',
                                        fontSize: 12.5,
                                        fontWeight: active ? 600 : 500,
                                        borderRadius: 7
                                    }}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label style={{ fontSize: 12.5, fontWeight: 600, color: '#475569' }}>
                                Ghi chú
                            </label>
                            {noteText && (
                                <button
                                    type="button"
                                    onClick={handleClearNote}
                                    style={{ border: 'none', background: 'none', color: 'var(--sapo-red)', cursor: 'pointer', fontSize: 12, fontWeight: 600, padding: 0 }}
                                >
                                    Xóa
                                </button>
                            )}
                        </div>
                        <input
                            className="sapo-input"
                            type="text"
                            placeholder="Nhập ghi chú món..."
                            value={noteText}
                            onChange={e => setNoteText(e.target.value)}
                            style={{ width: '100%', fontSize: 13.5, padding: '8px 12px' }}
                            autoFocus
                        />
                    </div>

                    {extraPrice > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ecfdf5', padding: '8px 12px', borderRadius: 8, border: '1px solid #a7f3d0', fontSize: 13 }}>
                            <span style={{ color: '#047857', fontWeight: 600 }}>Phụ thu thêm</span>
                            <strong style={{ color: '#047857', fontSize: 14 }}>+{formatCurrency(extraPrice)}</strong>
                        </div>
                    )}
                </div>

                <div style={{ padding: '12px 18px', background: '#f8fafc', borderTop: '1px solid var(--sapo-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--sapo-text)' }}>
                        Đơn giá: <strong style={{ color: '#1d4ed8', fontSize: 15 }}>{formatCurrency(baseUnitPrice + extraPrice)}</strong>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="sapo-btn" onClick={onClose} style={{ padding: '7px 14px', fontSize: 13 }}>
                            Hủy
                        </button>
                        <button type="button" className="sapo-btn sapo-btn-primary" onClick={handleConfirm} style={{ padding: '7px 18px', fontSize: 13, fontWeight: 600 }}>
                            Lưu
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
