import React, { useEffect, useState } from 'react';
import { inventoryApi, getStockHistory } from '../../api/inventoryApi';
import { useToast } from '../../context/ToastContext';

const CONFIG_NAMES = ['pos_areas_config', 'pos_table_counts_config'];

const getLocalDatetimeInputValue = (date = new Date()) => {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
};

const formatStockDateTime = (isoString) => {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '—';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy} • ${hh}:${min}`;
};

export default function StockTab() {
    const { addToast } = useToast();
    const [items, setItems] = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState('stock');
    const [form, setForm] = useState({
        name: '',
        unit: 'kg',
        quantity: '',
        importedAt: getLocalDatetimeInputValue()
    });
    const [editingId, setEditingId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterLowStockOnly, setFilterLowStockOnly] = useState(false);

    const fetchItems = async () => {
        try {
            setLoading(true);
            const data = await inventoryApi.getAll();
            setItems((data || []).filter(item => !CONFIG_NAMES.includes(item.name)));
            setHistory(getStockHistory());
        } catch (error) {
            console.error('Fetch stock error:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchItems();
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();
        const trimmedName = form.name.trim();
        if (!trimmedName) {
            addToast('Vui lòng nhập tên nguyên liệu.', 'warning');
            return;
        }

        const quantity = parseFloat(form.quantity);
        if (Number.isNaN(quantity) || quantity < 0) {
            addToast('Số lượng không hợp lệ.', 'warning');
            return;
        }

        const parsedDate = editingId && form.importedAt ? new Date(form.importedAt) : new Date();
        const isoTime = !isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : new Date().toISOString();

        try {
            await inventoryApi.importItem({
                id: editingId || undefined,
                name: trimmedName,
                unit: form.unit,
                quantity,
                updatedAt: isoTime
            });
            addToast(editingId ? `Đã cập nhật "${trimmedName}"` : `Đã nhập kho "${trimmedName}"`, 'success');
            setForm({ name: '', unit: 'kg', quantity: '', importedAt: getLocalDatetimeInputValue() });
            setEditingId(null);
            await fetchItems();
        } catch {
            addToast('Không thể lưu nguyên liệu.', 'error');
        }
    };

    const handleEdit = (item) => {
        setEditingId(item.id);
        setForm({
            name: item.name,
            unit: item.unit || 'kg',
            quantity: String(item.quantity),
            importedAt: item.updatedAt ? getLocalDatetimeInputValue(item.updatedAt) : getLocalDatetimeInputValue()
        });
        setViewMode('stock');
    };

    const handleQuickAdjust = async (item, delta) => {
        const nextQty = Math.max(0, parseFloat((item.quantity + delta).toFixed(2)));
        const nowIso = new Date().toISOString();
        try {
            await inventoryApi.importItem({
                id: item.id,
                name: item.name,
                unit: item.unit,
                quantity: nextQty,
                updatedAt: nowIso,
                isQuickAdjust: true
            });
            addToast(`Đã ${delta > 0 ? 'nhập thêm' : 'xuất bớt'} ${Math.abs(delta)} ${item.unit} ${item.name}`, 'info', 1500);
            setItems(prev => prev.map(i => i.id === item.id ? { ...i, quantity: nextQty, updatedAt: nowIso } : i));
            setHistory(getStockHistory());
        } catch {
            addToast('Không thể điều chỉnh số lượng.', 'error');
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Xóa nguyên liệu "${name}" khỏi kho?`)) return;
        try {
            await inventoryApi.delete(id);
            addToast(`Đã xóa ${name}`, 'info');
            await fetchItems();
        } catch {
            addToast('Không thể xóa nguyên liệu.', 'error');
        }
    };

    const lowStockItems = items.filter(item => item.quantity <= 10);

    const filteredItems = items.filter(item => {
        const query = searchQuery.trim().toLowerCase();
        const matchSearch = !query || item.name.toLowerCase().includes(query) || (item.unit || '').toLowerCase().includes(query);
        const matchLow = !filterLowStockOnly || item.quantity <= 10;
        return matchSearch && matchLow;
    });

    const filteredHistory = history.filter(h => {
        const query = searchQuery.trim().toLowerCase();
        return !query || (h.name || '').toLowerCase().includes(query);
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <h1 className="sapo-page-title" style={{ margin: 0 }}>Kho hàng</h1>
                    <span style={{ fontSize: 13, color: 'var(--sapo-muted)', fontWeight: 500 }}>
                        {items.length} mặt hàng
                    </span>
                </div>

                <div className="sapo-kds-segmented">
                    <button
                        type="button"
                        onClick={() => setViewMode('stock')}
                        className={`sapo-kds-seg-btn ${viewMode === 'stock' ? 'active' : ''}`}
                    >
                        <span>Tồn kho</span>
                        <span className="sapo-kds-seg-count">{items.length}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('history')}
                        className={`sapo-kds-seg-btn ${viewMode === 'history' ? 'active' : ''}`}
                    >
                        <span>Lịch sử</span>
                        <span className="sapo-kds-seg-count">{history.length}</span>
                    </button>
                </div>
            </div>

            {viewMode === 'stock' && (
                <form onSubmit={handleSubmit} className="sapo-card sapo-stock-form-card" style={{ padding: 14, borderRadius: 12 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                        <span style={{ color: '#475569', fontSize: 12, fontWeight: 600 }}>Tên nguyên liệu</span>
                        <input
                            className="sapo-input"
                            placeholder="VD: Cà phê hạt, Sữa đặc..."
                            value={form.name}
                            onChange={e => setForm({ ...form, name: e.target.value })}
                            style={{ height: 38, fontSize: 13, width: '100%', boxSizing: 'border-box' }}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                        <span style={{ color: '#475569', fontSize: 12, fontWeight: 600 }}>Số lượng</span>
                        <input
                            className="sapo-input"
                            type="number"
                            min="0"
                            step="0.1"
                            placeholder="10"
                            value={form.quantity}
                            onChange={e => setForm({ ...form, quantity: e.target.value })}
                            style={{ height: 38, fontSize: 13, width: '100%', boxSizing: 'border-box' }}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                        <span style={{ color: '#475569', fontSize: 12, fontWeight: 600 }}>Đơn vị</span>
                        <select
                            className="sapo-input"
                            value={form.unit}
                            onChange={e => setForm({ ...form, unit: e.target.value })}
                            style={{ height: 38, fontSize: 13, width: '100%', boxSizing: 'border-box' }}
                        >
                            <option value="kg">kg</option>
                            <option value="lít">lít</option>
                            <option value="chai">chai</option>
                            <option value="lon">lon</option>
                            <option value="hộp">hộp</option>
                            <option value="gói">gói</option>
                            <option value="bình">bình</option>
                            <option value="thùng">thùng</option>
                            <option value="cái">cái</option>
                        </select>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                        {editingId && (
                            <button
                                type="button"
                                className="sapo-btn"
                                onClick={() => {
                                    setEditingId(null);
                                    setForm({ name: '', unit: 'kg', quantity: '', importedAt: getLocalDatetimeInputValue() });
                                }}
                                style={{ height: 38, padding: '0 12px', fontSize: 13 }}
                            >
                                Hủy
                            </button>
                        )}
                        <button
                            type="submit"
                            className="sapo-btn sapo-btn-primary"
                            style={{ padding: '0 18px', height: 38, fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}
                        >
                            {editingId ? 'Lưu' : '+ Nhập kho'}
                        </button>
                    </div>
                </form>
            )}

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#ffffff', padding: '10px 12px', borderRadius: 12, border: '1px solid var(--sapo-border)' }}>
                <div className="sapo-search-wrapper" style={{ flex: 1, minWidth: 0 }}>
                    <div className="sapo-search-icon">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                    </div>
                    <input
                        className="sapo-input"
                        placeholder={viewMode === 'stock' ? 'Tìm tên nguyên liệu, đơn vị...' : 'Tìm trong lịch sử nhập/xuất kho...'}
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
                {viewMode === 'stock' && (
                    <button
                        type="button"
                        onClick={() => setFilterLowStockOnly(!filterLowStockOnly)}
                        className={`sapo-btn ${filterLowStockOnly ? 'sapo-btn-primary' : ''}`}
                        style={{ padding: '0 12px', height: 38, fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
                    >
                        {filterLowStockOnly ? 'Xem tất cả' : `Sắp hết (${lowStockItems.length})`}
                    </button>
                )}
            </div>

            {viewMode === 'stock' ? (
                <>
                    <div className="sapo-card sapo-hide-mobile" style={{ overflow: 'hidden' }}>
                        {loading ? (
                            <div style={{ padding: 28, textAlign: 'center', color: '#64748B', fontWeight: 500 }}>Đang tải kho nguyên liệu...</div>
                        ) : (
                            <table className="sapo-table">
                                <thead>
                                <tr>
                                    <th>Nguyên liệu</th>
                                    <th style={{ width: 140, textAlign: 'right' }}>Tồn kho</th>
                                    <th style={{ width: 170 }}>Cập nhật</th>
                                    <th style={{ width: 110, textAlign: 'center' }}>Trạng thái</th>
                                    <th style={{ width: 210, textAlign: 'center' }}>Thao tác</th>
                                </tr>
                                </thead>
                                <tbody>
                                {filteredItems.length === 0 ? (
                                    <tr><td colSpan="5" style={{ textAlign: 'center', color: '#94A3B8', padding: 32 }}>Chưa có nguyên liệu</td></tr>
                                ) : filteredItems.map(item => (
                                    <tr key={item.id}>
                                        <td style={{ color: '#0F172A', fontWeight: 600, fontSize: 14 }}>{item.name}</td>
                                        <td style={{ textAlign: 'right', color: '#1d4ed8', fontWeight: 700, fontSize: 14.5 }}>
                                            {item.quantity} <span style={{ fontWeight: 500, color: '#64748B', fontSize: 13 }}>{item.unit}</span>
                                        </td>
                                        <td style={{ color: '#64748B', fontSize: 12.5 }}>
                                            {formatStockDateTime(item.updatedAt)}
                                        </td>
                                        <td style={{ textAlign: 'center' }}>
                                            <span
                                                className="sapo-badge"
                                                style={item.quantity <= 10
                                                    ? { background: '#fef3c7', color: '#b45309', fontSize: 11.5 }
                                                    : { background: '#ecfdf5', color: '#047857', fontSize: 11.5 }}
                                            >
                                                {item.quantity <= 10 ? 'Sắp hết' : 'Đủ hàng'}
                                            </span>
                                        </td>
                                        <td style={{ textAlign: 'center' }}>
                                            <div style={{ display: 'inline-flex', gap: 5 }}>
                                                <button type="button" className="sapo-btn" onClick={() => handleQuickAdjust(item, -1)} style={{ padding: '4px 8px', fontSize: 12 }}>-1</button>
                                                <button type="button" className="sapo-btn" onClick={() => handleQuickAdjust(item, 1)} style={{ padding: '4px 8px', fontSize: 12 }}>+1</button>
                                                <button type="button" className="sapo-btn" onClick={() => handleEdit(item)} style={{ padding: '4px 10px', fontSize: 12.5, color: '#1d4ed8' }}>
                                                    Sửa
                                                </button>
                                                <button type="button" className="sapo-btn sapo-btn-danger" onClick={() => handleDelete(item.id, item.name)} style={{ padding: '4px 10px', fontSize: 12.5 }}>
                                                    Xóa
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    <div className="sapo-hide-desktop" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {loading ? (
                            <div className="sapo-card" style={{ padding: 24, textAlign: 'center', color: '#64748B', fontWeight: 500 }}>Đang tải kho...</div>
                        ) : filteredItems.length === 0 ? (
                            <div className="sapo-card" style={{ textAlign: 'center', color: '#94A3B8', padding: 24 }}>Chưa có nguyên liệu phù hợp.</div>
                        ) : (
                            filteredItems.map(item => (
                                <div
                                    key={item.id}
                                    className="sapo-card"
                                    style={{
                                        padding: '11px 13px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: 8,
                                        background: '#ffffff',
                                        borderRadius: 12
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div style={{ fontSize: 14, fontWeight: 600, color: '#0F172A', lineHeight: 1.3 }}>
                                                {item.name}
                                            </div>
                                            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 3 }}>
                                                Nhập/CN: <strong style={{ color: '#475569', fontWeight: 600 }}>{formatStockDateTime(item.updatedAt)}</strong>
                                            </div>
                                        </div>

                                        <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <span className={`sapo-badge ${item.quantity <= 10 ? 'sapo-badge-amber' : 'sapo-badge-green'}`} style={{ fontSize: 10.5, padding: '2px 7px' }}>
                                                {item.quantity <= 10 ? 'Sắp hết' : 'Đủ'}
                                            </span>
                                            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--sapo-blue)' }}>
                                                {item.quantity} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>{item.unit}</span>
                                            </span>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
                                        <div style={{ display: 'flex', gap: 5 }}>
                                            <button type="button" className="sapo-btn" onClick={() => handleQuickAdjust(item, -1)} style={{ padding: '4px 10px', fontSize: 12 }}>-1</button>
                                            <button type="button" className="sapo-btn" onClick={() => handleQuickAdjust(item, 1)} style={{ padding: '4px 10px', fontSize: 12 }}>+1</button>
                                            <button type="button" className="sapo-btn" onClick={() => handleQuickAdjust(item, 5)} style={{ padding: '4px 10px', fontSize: 12 }}>+5</button>
                                        </div>
                                        <div style={{ display: 'flex', gap: 5 }}>
                                            <button
                                                type="button"
                                                className="sapo-btn"
                                                onClick={() => handleEdit(item)}
                                                style={{ padding: '4px 10px', fontSize: 12, color: 'var(--sapo-blue)' }}
                                            >
                                                Sửa
                                            </button>
                                            <button
                                                type="button"
                                                className="sapo-btn sapo-btn-danger"
                                                onClick={() => handleDelete(item.id, item.name)}
                                                style={{ padding: '4px 10px', fontSize: 12 }}
                                            >
                                                Xóa
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {filteredHistory.length === 0 ? (
                        <div className="sapo-card" style={{ padding: 28, textAlign: 'center', color: '#94A3B8' }}>
                            Chưa có lịch sử nhập kho.
                        </div>
                    ) : (
                        filteredHistory.map(entry => {
                            const isPositive = Number(entry.changeQty) >= 0;
                            return (
                                <div
                                    key={entry.id}
                                    className="sapo-card"
                                    style={{
                                        padding: '11px 14px',
                                        borderRadius: 12,
                                        background: '#ffffff',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: 10
                                    }}
                                >
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: 14, fontWeight: 600, color: '#0F172A' }}>
                                                {entry.name}
                                            </span>
                                            <span className={`sapo-badge ${entry.type === 'IMPORT' ? 'sapo-badge-green' : 'sapo-badge-blue'}`} style={{ fontSize: 10.5, padding: '2px 7px' }}>
                                                {entry.type === 'IMPORT' ? 'Nhập kho' : entry.type === 'ADJUST' ? 'Điều chỉnh' : 'Cập nhật'}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
                                            {formatStockDateTime(entry.timestamp)}
                                        </div>
                                    </div>

                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <div style={{ fontSize: 14, fontWeight: 700, color: isPositive ? '#059669' : '#dc2626' }}>
                                            {isPositive ? `+${entry.changeQty}` : entry.changeQty} {entry.unit}
                                        </div>
                                        <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 1 }}>
                                            Tồn: <strong style={{ color: 'var(--sapo-blue)' }}>{entry.finalQty} {entry.unit}</strong>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
}
