import React, { useMemo, useState, useRef, useEffect } from 'react';
import { formatCurrency } from '../utils/formatters';

export const isFoodItem = (item) => {
    if (!item) return false;
    if (item.itemType === 'FOOD' || item.item_type === 'FOOD' || item.isFood === true) return true;
    if (item.itemType === 'DRINK' || item.item_type === 'DRINK' || item.isFood === false) return false;
    const cat = (item.category || '').toLowerCase();
    const nm = (item.name || '').toLowerCase();
    return cat.includes('ăn') || cat.includes('bánh') || cat.includes('mì') || cat.includes('phở') ||
           cat.includes('cơm') || cat.includes('thực phẩm') || cat.includes('món') || cat.includes('khai vị') ||
           cat.includes('bếp') || cat.includes('lẩu') || cat.includes('nướng') || cat.includes('hải sản') ||
           nm.includes('bánh') || nm.includes('mì') || nm.includes('phở') || nm.includes('cơm') ||
           nm.includes('hạt') || nm.includes('khoai') || nm.includes('gà') || nm.includes('bò') ||
           nm.includes('snack') || nm.includes('nem') || nm.includes('khô gà') || nm.includes('hướng dương') ||
           nm.includes('xúc xích') || nm.includes('pizza') || nm.includes('pasta') || nm.includes('lẩu');
};

export default function ProductSection({ menu = [], addToCart, cartKey, cartItems = [], prominent = false }) {
    const [mainType, setMainType] = useState('ALL'); // 'ALL' | 'DRINK' | 'FOOD'
    const [selectedCategory, setSelectedCategory] = useState('Tất cả');
    const [searchQuery, setSearchQuery] = useState('');
    const searchInputRef = useRef(null);

    useEffect(() => {
        const handleSearchFocus = (e) => {
            if (e.key === 'F1') {
                e.preventDefault();
                searchInputRef.current?.focus();
                searchInputRef.current?.select();
            }
        };
        const handleCustomFocus = () => {
            searchInputRef.current?.focus();
            searchInputRef.current?.select();
        };
        window.addEventListener('keydown', handleSearchFocus);
        window.addEventListener('sapo_focus_search', handleCustomFocus);
        return () => {
            window.removeEventListener('keydown', handleSearchFocus);
            window.removeEventListener('sapo_focus_search', handleCustomFocus);
        };
    }, []);

    const safeMenu = useMemo(() => menu || [], [menu]);

    const typeFilteredMenu = useMemo(() => {
        if (mainType === 'DRINK') {
            return safeMenu.filter(item => !isFoodItem(item));
        }
        if (mainType === 'FOOD') {
            return safeMenu.filter(item => isFoodItem(item));
        }
        return safeMenu;
    }, [safeMenu, mainType]);

    const categories = useMemo(() => {
        return ['Tất cả', ...Array.from(new Set(typeFilteredMenu.map(item => item.category).filter(Boolean)))];
    }, [typeFilteredMenu]);

    const filteredMenu = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return typeFilteredMenu.filter(item => {
            const name = (item.name || '').toLowerCase();
            const matchesCategory = selectedCategory === 'Tất cả' || item.category === selectedCategory;
            const matchesSearch = !query || name.includes(query);
            return matchesCategory && matchesSearch;
        });
    }, [typeFilteredMenu, selectedCategory, searchQuery]);

    const renderProductCard = (item) => {
        const hasDiscount = Boolean(item.discount && item.discount > 0);
        const discountPercent = item.discount || 0;
        const finalPrice = hasDiscount ? Math.round(item.price * (100 - discountPercent) / 100) : item.price;
        const isFood = isFoodItem(item);

        const cartQuantity = cartItems
            .filter(ci => ci.menuItemId === item.id || ci.id === item.id)
            .reduce((sum, ci) => sum + (ci.quantity || 0), 0);

        return (
            <button
                key={item.id}
                type="button"
                onClick={() => addToCart(cartKey, { ...item, basePrice: finalPrice, price: finalPrice, discount: 0, isFood })}
                className={`sapo-card sapo-product-card ${prominent ? 'sapo-product-card-prominent' : ''}`}
                style={{
                    border: cartQuantity > 0 ? '2px solid var(--sapo-blue)' : '1px solid var(--sapo-border)',
                    boxShadow: cartQuantity > 0 ? '0 4px 16px rgba(0, 136, 255, 0.16)' : undefined,
                    position: 'relative'
                }}
            >
                {hasDiscount && (
                    <span
                        style={{
                            position: 'absolute',
                            top: 8,
                            left: 8,
                            zIndex: 10,
                            fontSize: 11,
                            fontWeight: 900,
                            padding: '2px 7px',
                            borderRadius: 6,
                            background: '#ef4444',
                            color: '#fff',
                            boxShadow: '0 2px 6px rgba(239, 68, 68, 0.35)'
                        }}
                    >
                        -{item.discount}%
                    </span>
                )}

                {cartQuantity > 0 && (
                    <span
                        className="sapo-badge-bounce"
                        style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            zIndex: 10,
                            background: 'var(--sapo-blue)',
                            color: '#FFFFFF',
                            borderRadius: '50%',
                            width: '23px',
                            height: '23px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '12px',
                            border: '2px solid #FFFFFF'
                        }}
                    >
                        {cartQuantity}
                    </span>
                )}

                <div className="sapo-product-image" style={{ height: 100, borderRadius: 10, overflow: 'hidden', width: '100%', background: '#f1f5f9' }}>
                    {item.imageUrl ? (
                        <img
                            src={item.imageUrl}
                            alt={item.name}
                            loading="lazy"
                            onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                if (e.currentTarget.nextSibling) {
                                    e.currentTarget.nextSibling.style.display = 'flex';
                                }
                            }}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    ) : null}
                    <div
                        className="sapo-product-image-fallback"
                        style={{
                            display: item.imageUrl ? 'none' : 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '100%',
                            height: '100%',
                            background: isFood ? 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)' : 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                            color: isFood ? '#ea580c' : '#0088ff',
                            fontWeight: 700,
                            fontSize: 16,
                            flexDirection: 'column',
                            gap: 2
                        }}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.6 }}>
                            {isFood ? (
                                <>
                                    <path d="M18 8h1a4 4 0 1 1 0 8h-1" />
                                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                                    <line x1="6" y1="2" x2="6" y2="4" />
                                    <line x1="10" y1="2" x2="10" y2="4" />
                                    <line x1="14" y1="2" x2="14" y2="4" />
                                </>
                            ) : (
                                <>
                                    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                                    <line x1="6" y1="2" x2="6" y2="4" />
                                    <line x1="10" y1="2" x2="10" y2="4" />
                                </>
                            )}
                        </svg>
                    </div>
                </div>

                <div className="sapo-product-info-overlay" style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div
                        title={item.name}
                        className="sapo-product-name"
                        style={{
                            fontSize: '13.5px',
                            fontWeight: 500,
                            color: '#1e293b',
                            lineHeight: '1.35',
                            minHeight: '35px',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            margin: 0
                        }}
                    >
                        {item.name}
                    </div>

                    <div className="sapo-product-price-row" style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
                        <span
                            className="sapo-product-price"
                            style={{
                                color: '#0f172a',
                                fontSize: '14px',
                                fontWeight: 600
                            }}
                        >
                            {formatCurrency(finalPrice)}
                        </span>
                        {hasDiscount && (
                            <span className="sapo-product-price-old" style={{ fontSize: '11px', color: '#94a3b8', textDecoration: 'line-through' }}>
                                {formatCurrency(item.price)}
                            </span>
                        )}
                    </div>
                </div>
            </button>
        );
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, height: '100%' }}>
            {/* 1 thanh lọc duy nhất: Nhóm món + Danh mục + Tìm kiếm */}
            <div className="sapo-product-toolbar" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div className="sapo-kds-segmented">
                    <button
                        type="button"
                        onClick={() => { setMainType('ALL'); setSelectedCategory('Tất cả'); }}
                        className={`sapo-kds-seg-btn ${mainType === 'ALL' ? 'active' : ''}`}
                    >
                        Tất cả
                    </button>
                    <button
                        type="button"
                        onClick={() => { setMainType('DRINK'); setSelectedCategory('Tất cả'); }}
                        className={`sapo-kds-seg-btn ${mainType === 'DRINK' ? 'active' : ''}`}
                    >
                        Đồ uống
                    </button>
                    <button
                        type="button"
                        onClick={() => { setMainType('FOOD'); setSelectedCategory('Tất cả'); }}
                        className={`sapo-kds-seg-btn ${mainType === 'FOOD' ? 'active' : ''}`}
                    >
                        Món ăn
                    </button>
                </div>

                <select
                    className="sapo-input"
                    value={selectedCategory}
                    onChange={e => setSelectedCategory(e.target.value)}
                    style={{ height: 36, fontSize: 13, minWidth: 155 }}
                >
                    {categories.map(cat => (
                        <option key={cat} value={cat}>
                            {cat === 'Tất cả' ? 'Tất cả danh mục' : cat}
                        </option>
                    ))}
                </select>

                {/* Search Input */}
                <div className="sapo-product-search-wrap" style={{ flex: 1, minWidth: 180, position: 'relative' }}>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <svg
                            style={{
                                position: 'absolute',
                                left: 11,
                                color: '#94a3b8',
                                pointerEvents: 'none',
                                width: 15,
                                height: 15
                            }}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            ref={searchInputRef}
                            className="sapo-input"
                            type="text"
                            placeholder="Tìm món..."
                            value={searchQuery}
                            onChange={event => setSearchQuery(event.target.value)}
                            style={{
                                width: '100%',
                                fontSize: 13.5,
                                paddingLeft: 34,
                                paddingRight: searchQuery ? 32 : 12,
                                height: 36,
                                borderRadius: 9,
                                borderColor: '#cbd5e1'
                            }}
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                style={{
                                    position: 'absolute',
                                    right: 8,
                                    border: 'none',
                                    background: '#e2e8f0',
                                    color: '#475569',
                                    cursor: 'pointer',
                                    fontSize: 12,
                                    fontWeight: 700,
                                    width: 20,
                                    height: 20,
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: 0
                                }}
                            >
                                ×
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Product Cards Grid */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '2px 4px 76px 4px' }}>
                {filteredMenu.length === 0 ? (
                    <div
                        className="sapo-card"
                        style={{
                            padding: 40,
                            textAlign: 'center',
                            color: '#94A3B8',
                            fontWeight: 650,
                            fontSize: 14,
                            borderRadius: 14,
                            background: '#ffffff'
                        }}
                    >
                        Không tìm thấy món phù hợp.
                    </div>
                ) : (
                    <div className={prominent ? 'sapo-product-grid-prominent' : 'sapo-product-grid'}>
                        {filteredMenu.map(renderProductCard)}
                    </div>
                )}
            </div>
        </div>
    );
}
