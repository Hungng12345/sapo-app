import React, { useMemo, useState } from 'react';
import { menuApi } from '../../api/menuApi';
import { formatCurrency } from '../../utils/formatters';
import MenuModal from './components/MenuModal';
import { isFoodItem } from '../../components/ProductSection';
import { useToast } from '../../context/ToastContext';

export default function MenuManagement({ menu = [], fetchMenuData }) {
    const { addToast } = useToast();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('Tất cả');
    const [typeFilter, setTypeFilter] = useState('ALL');

    const categories = useMemo(() => {
        return ['Tất cả', ...Array.from(new Set(menu.map(item => item.category).filter(Boolean)))];
    }, [menu]);

    const filteredMenu = menu.filter(item => {
        const query = searchQuery.trim().toLowerCase();
        const matchesQuery = !query || (item.name || '').toLowerCase().includes(query);
        const matchesCategory = categoryFilter === 'Tất cả' || item.category === categoryFilter;
        const isFood = isFoodItem(item);
        const matchesType = typeFilter === 'ALL' || (typeFilter === 'FOOD' ? isFood : !isFood);
        return matchesQuery && matchesCategory && matchesType;
    });

    const handleOpenAdd = () => {
        setEditingItem(null);
        setIsModalOpen(true);
    };

    const handleOpenEdit = (item) => {
        setEditingItem({ ...item });
        setIsModalOpen(true);
    };

    const handleSave = async (payload) => {
        try {
            await menuApi.saveOrUpdate(payload);
            addToast(payload.id ? `Đã cập nhật món "${payload.name}"!` : `Đã thêm món "${payload.name}"!`, 'success');
            setIsModalOpen(false);
            if (typeof fetchMenuData === 'function') await fetchMenuData();
        } catch (error) {
            console.error('Lỗi lưu món:', error);
            addToast('Không thể lưu sản phẩm vào cơ sở dữ liệu.', 'error');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa món này khỏi thực đơn?')) return;
        try {
            await menuApi.delete(id);
            addToast('Đã xóa món khỏi thực đơn.', 'info');
            setIsModalOpen(false);
            if (typeof fetchMenuData === 'function') await fetchMenuData();
        } catch {
            addToast('Không thể xóa sản phẩm.', 'error');
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <h1 className="sapo-page-title" style={{ margin: 0 }}>Sản phẩm</h1>
                    <span style={{ fontSize: 13, color: 'var(--sapo-muted)', fontWeight: 500 }}>
                        {filteredMenu.length} món
                    </span>
                </div>
                <button
                    type="button"
                    className="sapo-btn sapo-btn-primary"
                    onClick={handleOpenAdd}
                    style={{ padding: '6px 14px', fontSize: 13, height: 36, flexShrink: 0 }}
                >
                    + Thêm món
                </button>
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
                        placeholder="Tìm tên món ăn, đồ uống..."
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
                    <button
                        type="button"
                        onClick={() => setTypeFilter('ALL')}
                        className={`sapo-kds-seg-btn ${typeFilter === 'ALL' ? 'active' : ''}`}
                    >
                        Tất cả
                    </button>
                    <button
                        type="button"
                        onClick={() => setTypeFilter('DRINK')}
                        className={`sapo-kds-seg-btn ${typeFilter === 'DRINK' ? 'active' : ''}`}
                    >
                        Quầy Bar
                    </button>
                    <button
                        type="button"
                        onClick={() => setTypeFilter('FOOD')}
                        className={`sapo-kds-seg-btn ${typeFilter === 'FOOD' ? 'active' : ''}`}
                    >
                        Nhà Bếp
                    </button>
                </div>

                <select
                    className="sapo-input sapo-filter-select"
                    value={categoryFilter}
                    onChange={event => setCategoryFilter(event.target.value)}
                    style={{ height: 38, fontSize: 13, minWidth: 180 }}
                >
                    {categories.map(category => <option key={category} value={category}>{category}</option>)}
                </select>
            </div>

            <div className="sapo-card sapo-hide-mobile" style={{ overflow: 'hidden' }}>
                <table className="sapo-table" style={{ width: '100%' }}>
                    <thead>
                    <tr>
                        <th style={{ width: '40%' }}>Sản phẩm</th>
                        <th style={{ width: '12%', textAlign: 'center' }}>Bộ phận</th>
                        <th style={{ width: '20%' }}>Danh mục</th>
                        <th style={{ width: '15%', textAlign: 'right' }}>Giá bán</th>
                        <th style={{ width: '13%', textAlign: 'center' }}>Thao tác</th>
                    </tr>
                    </thead>
                    <tbody>
                    {filteredMenu.length === 0 ? (
                        <tr><td colSpan="5" style={{ textAlign: 'center', color: '#94A3B8', padding: 32 }}>Không có sản phẩm</td></tr>
                    ) : filteredMenu.map(item => {
                        const isFood = isFoodItem(item);
                        return (
                            <tr key={item.id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                        <div style={{ width: 40, height: 40, borderRadius: 8, overflow: 'hidden', border: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            {item.imageUrl ? (
                                                <img src={item.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <span style={{ fontSize: 11.5, fontWeight: 600, color: '#64748B' }}>{isFood ? 'Bếp' : 'Bar'}</span>
                                            )}
                                        </div>
                                        <span style={{ fontWeight: 600, color: '#0F172A', fontSize: 14 }}>
                                            {item.name}
                                        </span>
                                    </div>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                    <span
                                        className="sapo-badge"
                                        style={isFood
                                            ? { background: '#fff7ed', color: '#c2410c' }
                                            : { background: '#eff6ff', color: '#1d4ed8' }}
                                    >
                                        {isFood ? 'Bếp' : 'Bar'}
                                    </span>
                                </td>
                                <td><span style={{ fontSize: 13, color: '#475569' }}>{item.category || '—'}</span></td>
                                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                    <span style={{ color: '#0F172A', fontWeight: 600, fontSize: 14 }}>{formatCurrency(item.price)}</span>
                                    {item.discount > 0 && (
                                        <span className="sapo-badge sapo-badge-red" style={{ fontSize: 11, marginLeft: 6 }}>-{item.discount}%</span>
                                    )}
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                    <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                                        <button
                                            type="button"
                                            className="sapo-btn"
                                            onClick={() => handleOpenEdit(item)}
                                            style={{ padding: '4px 10px', fontSize: 12.5, color: '#1d4ed8' }}
                                        >
                                            Sửa
                                        </button>
                                        <button
                                            type="button"
                                            className="sapo-btn sapo-btn-danger"
                                            onClick={() => handleDelete(item.id)}
                                            style={{ padding: '4px 10px', fontSize: 12.5 }}
                                        >
                                            Xóa
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>

            <div className="sapo-hide-desktop" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {filteredMenu.length === 0 ? (
                    <div className="sapo-card" style={{ textAlign: 'center', color: '#94A3B8', padding: 28 }}>
                        Không có sản phẩm phù hợp.
                    </div>
                ) : filteredMenu.map(item => {
                    const isFood = isFoodItem(item);
                    return (
                        <div
                            key={item.id}
                            className="sapo-card"
                            style={{
                                padding: '10px 12px',
                                display: 'flex',
                                gap: 10,
                                alignItems: 'center',
                                background: '#ffffff',
                                borderRadius: 12
                            }}
                        >
                            <div style={{ width: 46, height: 46, borderRadius: 9, overflow: 'hidden', border: '1px solid #E6EDF5', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94A3B8', flexShrink: 0 }}>
                                {item.imageUrl ? (
                                    <img src={item.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <span style={{ fontSize: 11.5, fontWeight: 600, color: isFood ? '#ea580c' : '#0088ff' }}>{isFood ? 'Bếp' : 'Bar'}</span>
                                )}
                            </div>
                            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                                    <span style={{ fontWeight: 600, color: '#0F172A', fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {item.name}
                                    </span>
                                    <span style={{ color: isFood ? '#ea580c' : '#0088ff', fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>
                                        {formatCurrency(item.price)}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                    <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                                        <span style={{
                                            fontSize: 11,
                                            fontWeight: 600,
                                            padding: '2px 7px',
                                            borderRadius: 5,
                                            background: isFood ? '#fff7ed' : '#eff6ff',
                                            color: isFood ? '#ea580c' : '#0088ff'
                                        }}>
                                            {isFood ? 'Bếp' : 'Bar'}
                                        </span>
                                        <span className="sapo-badge sapo-badge-blue" style={{ fontSize: 11, padding: '2px 8px', fontWeight: 500 }}>
                                            {item.category || 'Khác'}
                                        </span>
                                        {item.discount > 0 && (
                                            <span className="sapo-badge sapo-badge-red" style={{ fontSize: 11, padding: '2px 7px' }}>
                                                -{item.discount}%
                                            </span>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                                        <button
                                            type="button"
                                            className="sapo-btn"
                                            onClick={() => handleOpenEdit(item)}
                                            style={{ padding: '4px 10px', fontSize: 12, color: 'var(--sapo-blue)' }}
                                        >
                                            Sửa
                                        </button>
                                        <button
                                            type="button"
                                            className="sapo-btn sapo-btn-danger"
                                            onClick={() => handleDelete(item.id)}
                                            style={{ padding: '4px 10px', fontSize: 12 }}
                                        >
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <MenuModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                editingItem={editingItem}
                onSave={handleSave}
                onDelete={handleDelete}
                menu={menu}
            />
        </div>
    );
}
