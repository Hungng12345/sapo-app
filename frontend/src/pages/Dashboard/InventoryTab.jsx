import React, { useEffect, useState } from 'react';
import { inventoryApi } from '../../api/inventoryApi';
import { useToast } from '../../context/ToastContext';

const DEFAULT_AREAS = [
    'Tầng 1 - Sảnh Cafe',
    'Sân Vườn Cafe',
    'Tầng 2 - Nhà Hàng',
    'Tầng 3 - Phòng VIP',
    'Mang về'
];
const DEFAULT_COUNTS = {
    'Tầng 1 - Sảnh Cafe': 8,
    'Sân Vườn Cafe': 6,
    'Tầng 2 - Nhà Hàng': 6,
    'Tầng 3 - Phòng VIP': 3,
    'Mang về': 1
};

export default function InventoryTab() {
    const { addToast } = useToast();
    const [areas, setAreas] = useState(() => {
        try {
            const saved = localStorage.getItem('pos_areas_config');
            const parsed = saved ? JSON.parse(saved) : null;
            return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_AREAS;
        } catch {
            return DEFAULT_AREAS;
        }
    });
    const [tableCounts, setTableCounts] = useState(() => {
        try {
            const saved = localStorage.getItem('pos_table_counts_config');
            const parsed = saved ? JSON.parse(saved) : null;
            return parsed && typeof parsed === 'object' ? parsed : DEFAULT_COUNTS;
        } catch {
            return DEFAULT_COUNTS;
        }
    });
    const [newAreaName, setNewAreaName] = useState('');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const loadConfig = async () => {
        try {
            const [areasRes, countsRes] = await Promise.all([
                inventoryApi.getAreas(),
                inventoryApi.getTableCounts()
            ]);
            if (Array.isArray(areasRes) && areasRes.length > 0) {
                setAreas(areasRes);
                localStorage.setItem('pos_areas_config', JSON.stringify(areasRes));
            }
            if (countsRes && typeof countsRes === 'object') {
                setTableCounts(countsRes);
                localStorage.setItem('pos_table_counts_config', JSON.stringify(countsRes));
            }
        } catch {
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadConfig();
    }, []);

    const persistConfig = async (nextAreas, nextCounts) => {
        setSaving(true);
        try {
            localStorage.setItem('pos_areas_config', JSON.stringify(nextAreas));
            localStorage.setItem('pos_table_counts_config', JSON.stringify(nextCounts));
            window.dispatchEvent(new CustomEvent('sapo_config_updated'));
            await inventoryApi.saveSetup({ areas: nextAreas, tableCounts: nextCounts }).catch(() => {});
        } finally {
            setSaving(false);
        }
    };

    const handleAddArea = async (event) => {
        event.preventDefault();
        const trimmedName = newAreaName.trim();
        if (!trimmedName) {
            addToast('Vui lòng nhập tên khu vực mới.', 'warning');
            return;
        }

        if (areas.includes(trimmedName)) {
            addToast('Tên khu vực này đã tồn tại.', 'warning');
            return;
        }

        const mangVeIndex = areas.indexOf('Mang về');
        const nextAreas = [...areas];
        if (mangVeIndex !== -1) {
            nextAreas.splice(mangVeIndex, 0, trimmedName);
        } else {
            nextAreas.push(trimmedName);
        }

        const nextCounts = { ...tableCounts, [trimmedName]: 6 };
        setAreas(nextAreas);
        setTableCounts(nextCounts);
        setNewAreaName('');
        await persistConfig(nextAreas, nextCounts);
        addToast(`Đã thêm khu vực "${trimmedName}" (6 bàn)`, 'success');
    };

    const handleUpdateCount = async (areaName, delta) => {
        if (areaName === 'Mang về') return;

        const currentCount = tableCounts[areaName] || 0;
        const nextCount = currentCount + delta;
        if (nextCount < 1) {
            addToast('Mỗi khu vực cần tối thiểu 1 bàn.', 'warning');
            return;
        }

        const nextCounts = { ...tableCounts, [areaName]: nextCount };
        setTableCounts(nextCounts);
        await persistConfig(areas, nextCounts);
    };

    const handleDeleteArea = async (areaName) => {
        if (areaName === 'Mang về') return;
        if (!window.confirm(`Bạn có chắc muốn xóa khu vực "${areaName}"?`)) return;

        const nextAreas = areas.filter(area => area !== areaName);
        const nextCounts = { ...tableCounts };
        delete nextCounts[areaName];
        setAreas(nextAreas);
        setTableCounts(nextCounts);
        await persistConfig(nextAreas, nextCounts);
        addToast(`Đã xóa khu vực "${areaName}"`, 'info');
    };

    const totalTables = areas.reduce((sum, a) => sum + (a === 'Mang về' ? 0 : (tableCounts[a] || 0)), 0);

    if (loading) {
        return <div style={{ color: '#64748B', fontWeight: 700 }}>Đang tải cấu hình phòng bàn...</div>;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <h1 className="sapo-page-title" style={{ margin: 0 }}>Phòng bàn</h1>
                    <span style={{ fontSize: 13, color: 'var(--sapo-muted)', fontWeight: 500 }}>
                        {areas.length} khu vực • {totalTables} bàn
                    </span>
                </div>
                {saving && <span style={{ fontSize: 12.5, color: 'var(--sapo-muted)' }}>Đang lưu...</span>}
            </div>

            <form
                onSubmit={handleAddArea}
                className="sapo-card"
                style={{
                    padding: 14,
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    background: '#ffffff',
                    borderRadius: 14
                }}
            >
                <div style={{ flex: 1, minWidth: 0 }}>
                    <input
                        className="sapo-input"
                        placeholder="Nhập tên khu vực mới (VD: Tầng 4 - Sân thượng)..."
                        value={newAreaName}
                        onChange={event => setNewAreaName(event.target.value)}
                        style={{ width: '100%', height: 40, fontSize: 13.5 }}
                    />
                </div>
                <button
                    type="submit"
                    className="sapo-btn sapo-btn-primary"
                    style={{ padding: '0 18px', height: 40, fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                    + Thêm khu vực
                </button>
            </form>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: 14
            }}>
                {areas.map(area => {
                    const isDefaultArea = area === 'Mang về';
                    const count = tableCounts[area] || 0;

                    return (
                        <div
                            key={area}
                            className="sapo-card"
                            style={{
                                padding: 16,
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: 14,
                                minHeight: 112,
                                boxSizing: 'border-box',
                                background: '#ffffff',
                                borderRadius: 12,
                                border: '1px solid var(--sapo-border)'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                                <div style={{ fontSize: 15, fontWeight: 600, color: '#0f172a', lineHeight: 1.35 }}>
                                    {area}
                                </div>

                                {!isDefaultArea && (
                                    <button
                                        type="button"
                                        disabled={saving}
                                        className="sapo-btn sapo-btn-danger"
                                        onClick={() => handleDeleteArea(area)}
                                        style={{ padding: '4px 10px', fontSize: 12, borderRadius: 7, flexShrink: 0 }}
                                    >
                                        Xóa
                                    </button>
                                )}
                            </div>

                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 12,
                                background: '#f8fafc',
                                padding: '8px 12px',
                                borderRadius: 9,
                                border: '1px solid #f1f5f9'
                            }}>
                                <span style={{ fontSize: 13, fontWeight: 500, color: '#64748b', whiteSpace: 'nowrap' }}>
                                    {isDefaultArea ? 'Quầy nhận đơn' : 'Số bàn'}
                                </span>

                                {isDefaultArea ? (
                                    <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>
                                        1 quầy
                                    </span>
                                ) : (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <button
                                            type="button"
                                            disabled={saving || count <= 1}
                                            className="sapo-btn"
                                            onClick={() => handleUpdateCount(area, -1)}
                                            style={{
                                                width: 30,
                                                height: 30,
                                                padding: 0,
                                                fontSize: 15,
                                                borderRadius: 7,
                                                background: '#ffffff'
                                            }}
                                        >
                                            −
                                        </button>
                                        <span style={{ minWidth: 52, textAlign: 'center', fontSize: 14, fontWeight: 700, color: '#1d4ed8', background: '#eff6ff', padding: '4px 8px', borderRadius: 7 }}>
                                            {count} bàn
                                        </span>
                                        <button
                                            type="button"
                                            disabled={saving}
                                            className="sapo-btn"
                                            onClick={() => handleUpdateCount(area, 1)}
                                            style={{
                                                width: 30,
                                                height: 30,
                                                padding: 0,
                                                fontSize: 15,
                                                borderRadius: 7,
                                                background: '#ffffff'
                                            }}
                                        >
                                            +
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
