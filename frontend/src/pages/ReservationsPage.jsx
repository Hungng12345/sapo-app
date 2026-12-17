import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import { reservationApi } from '../api/reservationApi';
import { inventoryApi } from '../api/inventoryApi';

const getLocalDateStr = (value = new Date()) => {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const DEFAULT_AREAS = [
    'Tầng 1 - Sảnh Cafe',
    'Sân Vườn Cafe',
    'Tầng 2 - Nhà Hàng',
    'Tầng 3 - Phòng VIP'
];

const DEFAULT_COUNTS = {
    'Tầng 1 - Sảnh Cafe': 8,
    'Sân Vườn Cafe': 6,
    'Tầng 2 - Nhà Hàng': 6,
    'Tầng 3 - Phòng VIP': 3
};

export default function ReservationsPage({ onCheckInToPos }) {
    const { addToast } = useToast();
    const [reservations, setReservations] = useState([]);
    const [filterDate, setFilterDate] = useState('TODAY');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingReservation, setEditingReservation] = useState(null);

    const [areas, setAreas] = useState(DEFAULT_AREAS);
    const [tableCounts, setTableCounts] = useState(DEFAULT_COUNTS);

    const [form, setForm] = useState({
        customerName: '',
        customerPhone: '',
        area: DEFAULT_AREAS[0],
        tableName: 'Bàn 1',
        guestCount: '2',
        reservationDate: getLocalDateStr(),
        reservationHour: '19:00',
        depositAmount: '',
        note: ''
    });

    const loadData = async () => {
        try {
            const [list, areasRes, countsRes] = await Promise.all([
                reservationApi.getAll(),
                inventoryApi.getAreas().catch(() => null),
                inventoryApi.getTableCounts().catch(() => null)
            ]);
            setReservations(Array.isArray(list) ? list : []);

            if (Array.isArray(areasRes) && areasRes.length > 0) {
                const dineInAreas = areasRes.filter(a => a !== 'Mang về');
                if (dineInAreas.length > 0) setAreas(dineInAreas);
                localStorage.setItem('pos_areas_config', JSON.stringify(areasRes));
            } else {
                const savedAreas = localStorage.getItem('pos_areas_config');
                if (savedAreas) {
                    const parsedAreas = JSON.parse(savedAreas).filter(a => a !== 'Mang về');
                    if (parsedAreas.length > 0) setAreas(parsedAreas);
                }
            }

            if (countsRes && typeof countsRes === 'object') {
                setTableCounts({ ...DEFAULT_COUNTS, ...countsRes });
                localStorage.setItem('pos_table_counts_config', JSON.stringify(countsRes));
            } else {
                const savedCounts = localStorage.getItem('pos_table_counts_config');
                if (savedCounts) {
                    setTableCounts({ ...DEFAULT_COUNTS, ...JSON.parse(savedCounts) });
                }
            }
        } catch {
            setReservations([]);
        }
    };

    useEffect(() => {
        loadData();
        const handleUpdate = () => loadData();
        window.addEventListener('sapo_reservations_updated', handleUpdate);
        window.addEventListener('sapo_config_updated', handleUpdate);
        return () => {
            window.removeEventListener('sapo_reservations_updated', handleUpdate);
            window.removeEventListener('sapo_config_updated', handleUpdate);
        };
    }, []);

    const handleOpenAdd = () => {
        setEditingReservation(null);
        const defaultArea = areas[0] || DEFAULT_AREAS[0];
        setForm({
            customerName: '',
            customerPhone: '',
            area: defaultArea,
            tableName: 'Bàn 1',
            guestCount: '2',
            reservationDate: getLocalDateStr(),
            reservationHour: '19:00',
            depositAmount: '',
            note: ''
        });
        setIsModalOpen(true);
    };

    const handleOpenEdit = (res) => {
        setEditingReservation(res);
        const dt = res.reservationTime ? new Date(res.reservationTime) : new Date();
        const dateStr = !isNaN(dt.getTime()) ? getLocalDateStr(dt) : getLocalDateStr();
        const hourStr = !isNaN(dt.getTime())
            ? `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
            : '19:00';
        setForm({
            customerName: res.customerName || '',
            customerPhone: res.customerPhone || '',
            area: res.area || areas[0] || DEFAULT_AREAS[0],
            tableName: res.tableName || 'Bàn 1',
            guestCount: String(res.guestCount || 2),
            reservationDate: dateStr,
            reservationHour: hourStr,
            depositAmount: res.depositAmount ? String(res.depositAmount) : '',
            note: res.note || ''
        });
        setIsModalOpen(true);
    };

    const handleSubmitForm = async (e) => {
        e.preventDefault();
        if (!form.customerName.trim() || !form.customerPhone.trim() || !form.area || !form.tableName) {
            addToast('Vui lòng điền Tên khách và Số điện thoại.', 'warning');
            return;
        }

        const dateTimeStr = `${form.reservationDate}T${form.reservationHour}:00`;
        const resTime = new Date(dateTimeStr).toISOString();
        const payload = {
            customerName: form.customerName.trim(),
            customerPhone: form.customerPhone.trim(),
            area: form.area,
            tableName: form.tableName,
            guestCount: parseInt(form.guestCount, 10) || 2,
            reservationTime: resTime,
            depositAmount: parseFloat(form.depositAmount) || 0,
            note: form.note.trim(),
            status: editingReservation?.status || 'CONFIRMED'
        };

        try {
            if (editingReservation) {
                await reservationApi.update(editingReservation.id, payload);
                addToast(`Đã cập nhật đặt bàn #${editingReservation.id}`, 'success');
            } else {
                await reservationApi.create(payload);
                addToast(`Đã thêm đặt bàn cho ${payload.customerName}`, 'success');
            }

            await loadData();
            setIsModalOpen(false);
        } catch (err) {
            addToast(err?.message || 'Không thể lưu phiếu đặt bàn.', 'error');
        }
    };

    const handleCheckIn = async (res) => {
        try {
            await reservationApi.updateStatus(res.id, 'CHECKED_IN');
            addToast(`Khách ${res.customerName} đã nhận ${res.tableName}`, 'success');
            if (typeof onCheckInToPos === 'function') {
                onCheckInToPos(res.area, res.tableName, res);
            }
        } catch (err) {
            addToast(err?.message || 'Không thể xác nhận nhận bàn.', 'error');
        }
    };

    const handleDelete = async (resId) => {
        if (!window.confirm('Xóa phiếu đặt bàn này?')) return;
        try {
            await reservationApi.delete(resId);
            await loadData();
            addToast('Đã xóa phiếu đặt bàn', 'info');
        } catch (err) {
            addToast(err?.message || 'Không thể xóa phiếu đặt bàn.', 'error');
        }
    };

    const todayStr = useMemo(() => getLocalDateStr(), []);

    const filteredReservations = useMemo(() => {
        return reservations.filter(r => {
            const resDate = getLocalDateStr(r.reservationTime);
            if (filterDate === 'TODAY') return resDate === todayStr;
            if (filterDate === 'UPCOMING') return resDate >= todayStr;
            return true;
        });
    }, [reservations, filterDate, todayStr]);

    const tablesListForSelectedArea = form.area === 'Mang về'
        ? ['Mang về']
        : Array.from({ length: tableCounts[form.area] || 6 }, (_, i) => `Bàn ${i + 1}`);

    const todayCount = reservations.filter(r => getLocalDateStr(r.reservationTime) === todayStr).length;

    useEffect(() => {
        if (!isModalOpen) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') setIsModalOpen(false);
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isModalOpen]);

    const fieldLabelStyle = { fontSize: 12.5, fontWeight: 700, color: '#475569' };
    const inputFullStyle = { width: '100%', minWidth: 0, boxSizing: 'border-box', height: 40, fontSize: 13.5 };

    const upcomingCount = reservations.filter(r => getLocalDateStr(r.reservationTime) >= todayStr).length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--sapo-bg)', overflow: 'hidden' }}>
            {/* 1 thanh trên cùng gọn: Tiêu đề + Bộ lọc + Nút tạo */}
            <div className="sapo-kds-topbar" style={{ padding: '12px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <h1 className="sapo-page-title" style={{ margin: 0 }}>
                        Đặt bàn
                    </h1>

                    <div className="sapo-kds-segmented">
                        <button
                            type="button"
                            onClick={() => setFilterDate('TODAY')}
                            className={`sapo-kds-seg-btn ${filterDate === 'TODAY' ? 'active' : ''}`}
                        >
                            <span>Hôm nay</span>
                            <span className="sapo-kds-seg-count">{todayCount}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterDate('UPCOMING')}
                            className={`sapo-kds-seg-btn ${filterDate === 'UPCOMING' ? 'active' : ''}`}
                        >
                            <span>Sắp tới</span>
                            <span className="sapo-kds-seg-count">{upcomingCount}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilterDate('ALL')}
                            className={`sapo-kds-seg-btn ${filterDate === 'ALL' ? 'active' : ''}`}
                        >
                            <span>Tất cả</span>
                            <span className="sapo-kds-seg-count">{reservations.length}</span>
                        </button>
                    </div>
                </div>

                <button
                    type="button"
                    className="sapo-btn sapo-btn-primary"
                    onClick={handleOpenAdd}
                    style={{ padding: '7px 14px', fontSize: 13, fontWeight: 600 }}
                >
                    + Đặt bàn
                </button>
            </div>

            <div className="sapo-kds-body">
                {filteredReservations.length === 0 ? (
                    <div className="sapo-kds-empty-wrap">
                        <div className="sapo-kds-empty-card" style={{ padding: '28px 24px', maxWidth: 340 }}>
                            <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--sapo-muted)' }}>
                                Chưa có phiếu đặt bàn
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="sapo-res-grid" style={{ marginTop: 0 }}>
                        {filteredReservations.map(res => {
                            const resDateObj = res.reservationTime ? new Date(res.reservationTime) : null;
                            const timeStr = resDateObj ? resDateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—';
                            const isToday = getLocalDateStr(res.reservationTime) === todayStr;
                            const dateStr = resDateObj ? (isToday ? 'Hôm nay' : resDateObj.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })) : '—';

                            return (
                                <div key={res.id} className="sapo-res-card">
                                    <div className="sapo-res-card-header">
                                        <span className="sapo-res-card-time">
                                            {timeStr} • {dateStr}
                                        </span>
                                        <span className={`sapo-badge ${res.status === 'CHECKED_IN' ? 'sapo-badge-green' : res.status === 'CONFIRMED' ? 'sapo-badge-blue' : 'sapo-badge-red'}`} style={{ fontSize: 11, padding: '2px 8px' }}>
                                            {res.status === 'CHECKED_IN' ? 'Đã nhận bàn' : res.status === 'CONFIRMED' ? 'Đã xác nhận' : 'Đã hủy'}
                                        </span>
                                    </div>

                                    <div className="sapo-res-card-body">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                                            <span className="sapo-res-card-name">{res.customerName}</span>
                                            <span className="sapo-res-card-table">{res.tableName} • {res.area}</span>
                                        </div>
                                        <div className="sapo-res-card-meta">
                                            <span>{res.customerPhone}</span>
                                            <span>•</span>
                                            <span>{res.guestCount} khách</span>
                                            {res.depositAmount > 0 && (
                                                <>
                                                    <span>•</span>
                                                    <span style={{ color: 'var(--sapo-green)', fontWeight: 700 }}>
                                                        Cọc: {formatCurrency(res.depositAmount)}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        {res.note && (
                                            <div style={{ fontSize: 12, color: 'var(--sapo-amber)', fontWeight: 600, marginTop: 2 }}>
                                                Ghi chú: {res.note}
                                            </div>
                                        )}
                                    </div>

                                    <div className="sapo-res-card-actions">
                                        <span style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 600 }}>#{res.id}</span>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            {res.status === 'CONFIRMED' && (
                                                <button
                                                    type="button"
                                                    className="sapo-btn sapo-btn-primary"
                                                    onClick={() => handleCheckIn(res)}
                                                    style={{ padding: '4px 12px', fontSize: 12 }}
                                                >
                                                    Nhận bàn
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="sapo-btn"
                                                onClick={() => handleOpenEdit(res)}
                                                style={{ padding: '4px 8px', fontSize: 12 }}
                                            >
                                                Sửa
                                            </button>
                                            <button
                                                type="button"
                                                className="sapo-btn sapo-btn-danger"
                                                onClick={() => handleDelete(res.id)}
                                                style={{ padding: '4px 8px', fontSize: 12 }}
                                            >
                                                Xóa
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {isModalOpen && typeof document !== 'undefined' && createPortal(
                <div className="sapo-modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <form
                        onSubmit={handleSubmitForm}
                        className="sapo-modal sapo-payment-modal"
                        style={{ width: 500, maxWidth: 'calc(100vw - 24px)' }}
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="sapo-payment-header" style={{ padding: '16px 20px' }}>
                            <div>
                                <div className="sapo-payment-location" style={{ fontSize: 17.5, marginTop: 0 }}>
                                    {editingReservation ? 'Cập nhật phiếu đặt bàn' : 'Tạo phiếu đặt bàn mới'}
                                </div>
                            </div>
                            <button type="button" className="sapo-btn" onClick={() => setIsModalOpen(false)} style={{ padding: '4px 10px', fontSize: 12.5 }}>
                                Đóng
                            </button>
                        </div>

                        <div className="sapo-payment-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 20px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                                    <span style={fieldLabelStyle}>Tên khách hàng *</span>
                                    <input
                                        className="sapo-input"
                                        style={inputFullStyle}
                                        placeholder="VD: Anh Minh"
                                        value={form.customerName}
                                        onChange={e => setForm({ ...form, customerName: e.target.value })}
                                        autoFocus
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                                    <span style={fieldLabelStyle}>Số điện thoại *</span>
                                    <input
                                        className="sapo-input"
                                        type="tel"
                                        style={inputFullStyle}
                                        placeholder="VD: 0912 345 678"
                                        value={form.customerPhone}
                                        onChange={e => setForm({ ...form, customerPhone: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                                    <span style={fieldLabelStyle}>Khu vực</span>
                                    <select
                                        className="sapo-input"
                                        style={inputFullStyle}
                                        value={form.area}
                                        onChange={e => setForm({ ...form, area: e.target.value, tableName: 'Bàn 1' })}
                                    >
                                        {areas.map(a => <option key={a} value={a}>{a}</option>)}
                                    </select>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                                    <span style={fieldLabelStyle}>Bàn</span>
                                    <select
                                        className="sapo-input"
                                        style={inputFullStyle}
                                        value={form.tableName}
                                        onChange={e => setForm({ ...form, tableName: e.target.value })}
                                    >
                                        {tablesListForSelectedArea.map(t => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                                    <span style={fieldLabelStyle}>Ngày hẹn</span>
                                    <input
                                        className="sapo-input"
                                        type="date"
                                        style={inputFullStyle}
                                        value={form.reservationDate}
                                        onChange={e => setForm({ ...form, reservationDate: e.target.value })}
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                                    <span style={fieldLabelStyle}>Giờ đến</span>
                                    <input
                                        className="sapo-input"
                                        type="time"
                                        style={inputFullStyle}
                                        value={form.reservationHour}
                                        onChange={e => setForm({ ...form, reservationHour: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                                    <span style={fieldLabelStyle}>Số khách</span>
                                    <input
                                        className="sapo-input"
                                        type="number"
                                        min="1"
                                        placeholder="2"
                                        style={inputFullStyle}
                                        value={form.guestCount}
                                        onChange={e => setForm({ ...form, guestCount: e.target.value })}
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                                    <span style={fieldLabelStyle}>Ghi chú</span>
                                    <input
                                        className="sapo-input"
                                        style={inputFullStyle}
                                        placeholder="VD: Bàn gần cửa sổ..."
                                        value={form.note}
                                        onChange={e => setForm({ ...form, note: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="sapo-payment-footer" style={{ padding: '14px 20px' }}>
                            <button type="button" className="sapo-btn" onClick={() => setIsModalOpen(false)} style={{ padding: '10px 18px' }}>
                                Hủy
                            </button>
                            <button type="submit" className="sapo-btn sapo-btn-primary" style={{ flex: 1, padding: '10px', fontSize: 14, fontWeight: 600 }}>
                                Lưu
                            </button>
                        </div>
                    </form>
                </div>,
                document.body
            )}
        </div>
    );
}
