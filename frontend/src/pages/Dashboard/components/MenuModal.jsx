import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { isFoodItem } from '../../../components/ProductSection';
import { formatCurrency } from '../../../utils/formatters';

const BAR_CATEGORIES = ['Cà phê', 'Trà & Trà sữa', 'Nước ép & Sinh tố', 'Đá xay', 'Cocktail / Mocktail', 'Đồ uống có cồn', 'Topping'];
const KITCHEN_CATEGORIES = ['Món chính', 'Ăn vặt', 'Bánh ngọt', 'Khai vị', 'Mì & Phở', 'Cơm', 'Đồ nướng', 'Lẩu'];

export default function MenuModal({ isOpen, onClose, editingItem, onSave, onDelete, menu = [] }) {
    const [formData, setFormData] = useState({
        name: '',
        category: 'Cà phê',
        price: '',
        imageUrl: '',
        itemType: 'DRINK',
        discount: 0
    });

    const categories = useMemo(() => {
        const existing = Array.from(new Set(menu.map(item => item.category).filter(Boolean)));
        const defaults = ['Cà phê', 'Trà & Trà sữa', 'Nước ép & Sinh tố', 'Món chính', 'Ăn vặt', 'Bánh ngọt', 'Khai vị', 'Topping'];
        return Array.from(new Set([...existing, ...defaults]));
    }, [menu]);

    useEffect(() => {
        if (editingItem) {
            const isFood = editingItem.itemType === 'FOOD' || isFoodItem(editingItem);
            setFormData({
                name: editingItem.name || '',
                category: editingItem.category || (isFood ? 'Món chính' : 'Cà phê'),
                price: editingItem.price != null ? String(editingItem.price) : '',
                imageUrl: editingItem.imageUrl || '',
                itemType: editingItem.itemType || (isFood ? 'FOOD' : 'DRINK'),
                discount: editingItem.discount != null ? Number(editingItem.discount) : 0
            });
        } else {
            setFormData({
                name: '',
                category: 'Cà phê',
                price: '',
                imageUrl: '',
                itemType: 'DRINK',
                discount: 0
            });
        }
    }, [editingItem, isOpen]);

    const handleImageChange = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => setFormData(prev => ({ ...prev, imageUrl: reader.result }));
        reader.readAsDataURL(file);
    };

    const handleRemoveImage = () => {
        setFormData(prev => ({ ...prev, imageUrl: '' }));
    };

    const handleSelectType = (type) => {
        const isSwitchingToFood = type === 'FOOD';
        setFormData(prev => {
            const nextCategory = isSwitchingToFood ? 'Món chính' : 'Cà phê';
            return {
                ...prev,
                itemType: type,
                category: prev.category && prev.category !== 'Cà phê' && prev.category !== 'Món chính' ? prev.category : nextCategory
            };
        });
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!formData.name.trim()) {
            alert('Vui lòng nhập tên món.');
            return;
        }
        if (!formData.category.trim()) {
            alert('Vui lòng chọn hoặc nhập danh mục.');
            return;
        }
        if (formData.price === '' || formData.price === null) {
            alert('Vui lòng nhập giá bán.');
            return;
        }

        const numericPrice = parseFloat(formData.price);
        if (Number.isNaN(numericPrice) || numericPrice < 0) {
            alert('Giá bán phải là số không âm.');
            return;
        }

        const payload = {
            ...(editingItem && editingItem.id ? { id: editingItem.id } : {}),
            name: formData.name.trim(),
            category: formData.category.trim(),
            price: numericPrice,
            imageUrl: formData.imageUrl || '',
            itemType: formData.itemType || 'DRINK',
            discount: parseInt(formData.discount, 10) || 0
        };

        onSave(payload);
    };

    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, onClose]);

    if (!isOpen || typeof document === 'undefined') return null;

    const isFood = formData.itemType === 'FOOD';
    const numPrice = parseFloat(formData.price) || 0;
    const discountPercent = Math.min(100, Math.max(0, parseInt(formData.discount, 10) || 0));
    const finalPrice = discountPercent > 0 ? numPrice * (100 - discountPercent) / 100 : numPrice;
    const suggestedCategories = isFood ? KITCHEN_CATEGORIES : BAR_CATEGORIES;

    return createPortal(
        <div className="sapo-modal-overlay" onClick={onClose}>
            <form
                onSubmit={handleSubmit}
                className="sapo-modal"
                style={{ width: 460, maxWidth: '94vw', padding: 0, overflow: 'hidden' }}
                onClick={e => e.stopPropagation()}
            >
                <div style={{ padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid var(--sapo-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--sapo-text)' }}>
                            {editingItem ? 'Sửa món' : 'Thêm món mới'}
                        </h2>
                        {editingItem && (
                            <span className="sapo-badge" style={{ background: '#e2e8f0', color: '#475569', fontSize: 11, padding: '2px 6px' }}>
                                #{editingItem.id}
                            </span>
                        )}
                    </div>
                    <button type="button" onClick={onClose} className="sapo-btn sapo-modal-close">✕</button>
                </div>

                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '78vh', overflowY: 'auto' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <label style={{ color: '#334155', fontSize: 12.5, fontWeight: 600 }}>
                            Trạm chế biến *
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <button
                                type="button"
                                onClick={() => handleSelectType('DRINK')}
                                className="sapo-btn"
                                style={{
                                    border: `1.5px solid ${!isFood ? '#0088ff' : '#e2e8f0'}`,
                                    background: !isFood ? '#eff6ff' : '#ffffff',
                                    color: !isFood ? '#0088ff' : '#334155',
                                    borderRadius: 10,
                                    padding: '8px 12px',
                                    fontSize: 13,
                                    fontWeight: 600
                                }}
                            >
                                Quầy Bar
                            </button>
                            <button
                                type="button"
                                onClick={() => handleSelectType('FOOD')}
                                className="sapo-btn"
                                style={{
                                    border: `1.5px solid ${isFood ? '#ea580c' : '#e2e8f0'}`,
                                    background: isFood ? '#fff7ed' : '#ffffff',
                                    color: isFood ? '#ea580c' : '#334155',
                                    borderRadius: 10,
                                    padding: '8px 12px',
                                    fontSize: 13,
                                    fontWeight: 600
                                }}
                            >
                                Nhà Bếp
                            </button>
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <label style={{ color: '#334155', fontSize: 12.5, fontWeight: 600 }}>
                                Tên món *
                            </label>
                            <input
                                className="sapo-input"
                                placeholder="VD: Trà đào cam sả"
                                value={formData.name}
                                onChange={event => setFormData({ ...formData, name: event.target.value })}
                                autoFocus
                                style={{ fontSize: 13.5, fontWeight: 600, height: 38 }}
                            />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <label style={{ color: '#334155', fontSize: 12.5, fontWeight: 600 }}>
                                Danh mục *
                            </label>
                            <input
                                className="sapo-input"
                                list="categories-list"
                                placeholder="Chọn hoặc nhập tên danh mục..."
                                value={formData.category}
                                onChange={event => setFormData({ ...formData, category: event.target.value })}
                                style={{ height: 38, fontSize: 13 }}
                            />
                            <datalist id="categories-list">
                                {categories.map(category => <option key={category} value={category} />)}
                            </datalist>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4 }}>
                                {suggestedCategories.map(cat => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, category: cat })}
                                        className="sapo-btn"
                                        style={{
                                            padding: '3px 8px',
                                            fontSize: 11.5,
                                            borderRadius: 6,
                                            fontWeight: formData.category === cat ? 600 : 500,
                                            background: formData.category === cat ? (isFood ? '#ffedd5' : '#dbeafe') : '#f1f5f9',
                                            color: formData.category === cat ? (isFood ? '#c2410c' : '#0369a1') : '#475569',
                                            borderColor: formData.category === cat ? (isFood ? '#fed7aa' : '#bfdbfe') : '#e2e8f0'
                                        }}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, background: '#f8fafc', padding: 12, borderRadius: 10, border: '1px solid var(--sapo-border)' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <label style={{ color: '#334155', fontSize: 12, fontWeight: 600 }}>
                                Giá bán (VNĐ) *
                            </label>
                            <input
                                className="sapo-input"
                                type="number"
                                min="0"
                                step="1000"
                                placeholder="35000"
                                value={formData.price}
                                onChange={event => setFormData({ ...formData, price: event.target.value })}
                                style={{ fontSize: 14, fontWeight: 600, height: 38, color: '#0f172a' }}
                            />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <label style={{ color: '#334155', fontSize: 12, fontWeight: 600 }}>
                                Giảm giá (%)
                            </label>
                            <input
                                className="sapo-input"
                                type="number"
                                min="0"
                                max="100"
                                value={formData.discount}
                                onChange={event => setFormData({ ...formData, discount: parseInt(event.target.value, 10) || 0 })}
                                style={{ fontSize: 14, fontWeight: 700, height: 38 }}
                            />
                            {discountPercent > 0 && (
                                <div style={{ fontSize: 11.5, color: 'var(--sapo-red)', fontWeight: 600 }}>
                                    Còn: {formatCurrency(finalPrice)}
                                </div>
                            )}
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 12px', border: '1px solid var(--sapo-border)', borderRadius: 10, background: '#ffffff' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 44, height: 44, borderRadius: 8, border: '1px solid var(--sapo-border)', background: '#F8FAFC', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#94a3b8', fontSize: 11.5, fontWeight: 600 }}>
                                {formData.imageUrl ? (
                                    <img src={formData.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <span>{isFood ? 'Bếp' : 'Bar'}</span>
                                )}
                            </div>
                            <span style={{ fontSize: 12.5, color: '#475569', fontWeight: 500 }}>Ảnh đại diện món</span>
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <label className="sapo-btn" style={{ padding: '6px 12px', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                                Chọn ảnh
                                <input type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
                            </label>
                            {formData.imageUrl && (
                                <button
                                    type="button"
                                    className="sapo-btn sapo-btn-danger"
                                    onClick={handleRemoveImage}
                                    style={{ padding: '6px 10px', fontSize: 12 }}
                                >
                                    Xóa
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <div style={{ padding: '12px 16px', background: '#f8fafc', borderTop: '1px solid var(--sapo-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    {editingItem && editingItem.id ? (
                        <button
                            type="button"
                            className="sapo-btn sapo-btn-danger"
                            onClick={() => onDelete(editingItem.id)}
                            style={{ padding: '8px 14px', fontSize: 13 }}
                        >
                            Xóa món
                        </button>
                    ) : (
                        <div />
                    )}

                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="sapo-btn" onClick={onClose} style={{ padding: '8px 16px', fontSize: 13 }}>
                            Hủy
                        </button>
                        <button type="submit" className="sapo-btn sapo-btn-primary" style={{ padding: '8px 20px', fontSize: 13 }}>
                            {editingItem ? 'Lưu thay đổi' : 'Thêm món'}
                        </button>
                    </div>
                </div>
            </form>
        </div>,
        document.body
    );
}
