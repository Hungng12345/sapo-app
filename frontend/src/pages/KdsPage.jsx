import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { isFoodItem } from '../components/ProductSection';
import {
    playNewOrderSound,
    playReadySound,
    isSoundEnabled,
    setSoundEnabled
} from '../utils/soundService';

const getTicketWaitMinutes = (createdAt) => {
    if (!createdAt) return 0;
    const diffMs = Math.max(0, Date.now() - new Date(createdAt).getTime());
    return Math.floor(diffMs / 60000);
};

export default function KdsPage() {
    const { addToast } = useToast();
    const [stationFilter, setStationFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ACTIVE');
    const [tickets, setTickets] = useState([]);
    const [, setTicker] = useState(0);
    const [soundOn, setSoundOn] = useState(isSoundEnabled());

    const loadTickets = () => {
        try {
            const saved = localStorage.getItem('sapo_kds_tickets');
            if (saved) {
                const parsed = JSON.parse(saved);
                setTickets(Array.isArray(parsed) ? parsed : []);
            } else {
                setTickets([]);
            }
        } catch {
            setTickets([]);
        }
    };

    useEffect(() => {
        loadTickets();
        const handleUpdate = (e) => {
            loadTickets();
            if (e?.detail?.isNewOrder) {
                playNewOrderSound();
            }
        };
        const handleSoundSetting = () => {
            setSoundOn(isSoundEnabled());
        };
        window.addEventListener('sapo_kds_updated', handleUpdate);
        window.addEventListener('sapo_sound_setting_changed', handleSoundSetting);
        return () => {
            window.removeEventListener('sapo_kds_updated', handleUpdate);
            window.removeEventListener('sapo_sound_setting_changed', handleSoundSetting);
        };
    }, []);

    useEffect(() => {
        const timer = setInterval(() => {
            setTicker(t => t + 1);
        }, 30000);
        return () => clearInterval(timer);
    }, []);

    const handleToggleSound = () => {
        const next = !soundOn;
        setSoundOn(next);
        setSoundEnabled(next);
        if (next) {
            playNewOrderSound();
            addToast('Đã bật âm báo Bếp & Bar', 'success');
        } else {
            addToast('Đã tắt âm báo Bếp & Bar', 'info');
        }
    };

    const updateTicketStatus = (ticketId, nextStatus) => {
        const updated = tickets.map(t => {
            if (t.id === ticketId) {
                return { ...t, status: nextStatus, updatedAt: new Date().toISOString() };
            }
            return t;
        });
        setTickets(updated);
        localStorage.setItem('sapo_kds_tickets', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('sapo_kds_updated'));

        if (nextStatus === 'READY') {
            playReadySound();
            addToast(`Phiếu ${ticketId}: Đã hoàn thành chế biến`, 'success');
        } else if (nextStatus === 'IN_PROGRESS') {
            addToast(`Phiếu ${ticketId}: Bắt đầu chế biến`, 'info');
        } else if (nextStatus === 'SERVED') {
            addToast(`Phiếu ${ticketId}: Đã giao cho khách`, 'success');
        }
    };

    const handleClearServedTickets = () => {
        const remaining = tickets.filter(t => t.status !== 'SERVED');
        setTickets(remaining);
        localStorage.setItem('sapo_kds_tickets', JSON.stringify(remaining));
        window.dispatchEvent(new CustomEvent('sapo_kds_updated'));
        addToast('Đã dọn danh sách phiếu đã giao', 'info');
    };

    const filterTicketItemsByStation = (items = [], station = stationFilter) => {
        if (station === 'BAR') {
            return items.filter(i => !isFoodItem(i));
        }
        if (station === 'KITCHEN') {
            return items.filter(i => isFoodItem(i));
        }
        return items;
    };

    const stationMatchedTickets = tickets.filter(
        t => filterTicketItemsByStation(t.items, stationFilter).length > 0
    );

    const activeCount = stationMatchedTickets.filter(
        t => t.status === 'PENDING' || t.status === 'IN_PROGRESS'
    ).length;
    const readyCount = stationMatchedTickets.filter(t => t.status === 'READY').length;
    const servedCount = stationMatchedTickets.filter(t => t.status === 'SERVED').length;
    const totalServedAll = tickets.filter(t => t.status === 'SERVED').length;

    const activeBarCount = tickets.filter(
        t => (t.status === 'PENDING' || t.status === 'IN_PROGRESS') && filterTicketItemsByStation(t.items, 'BAR').length > 0
    ).length;
    const activeKitchenCount = tickets.filter(
        t => (t.status === 'PENDING' || t.status === 'IN_PROGRESS') && filterTicketItemsByStation(t.items, 'KITCHEN').length > 0
    ).length;

    const filteredTickets = stationMatchedTickets.filter(ticket => {
        if (statusFilter === 'ACTIVE') {
            return ticket.status === 'PENDING' || ticket.status === 'IN_PROGRESS';
        }
        if (statusFilter === 'READY') {
            return ticket.status === 'READY';
        }
        if (statusFilter === 'SERVED') {
            return ticket.status === 'SERVED';
        }
        return true;
    });

    const emptyTitle =
        statusFilter === 'ACTIVE'
            ? 'Không có phiếu chờ'
            : statusFilter === 'READY'
            ? 'Không có món chờ giao'
            : 'Chưa có phiếu đã giao';

    return (
        <div className="sapo-kds-page">
            {/* 1 thanh điều khiển duy nhất */}
            <div className="sapo-kds-topbar" style={{ padding: '12px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <h1 className="sapo-page-title" style={{ margin: 0 }}>
                        Bếp &amp; Bar
                    </h1>

                    <div className="sapo-kds-segmented" role="tablist">
                        <button
                            type="button"
                            onClick={() => setStatusFilter('ACTIVE')}
                            className={`sapo-kds-seg-btn ${statusFilter === 'ACTIVE' ? 'active' : ''}`}
                        >
                            <span>Đang làm</span>
                            <span className="sapo-kds-seg-count">{activeCount}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('READY')}
                            className={`sapo-kds-seg-btn ${statusFilter === 'READY' ? 'active' : ''}`}
                        >
                            <span>Xong</span>
                            <span className="sapo-kds-seg-count">{readyCount}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('SERVED')}
                            className={`sapo-kds-seg-btn ${statusFilter === 'SERVED' ? 'active' : ''}`}
                        >
                            <span>Đã giao</span>
                            <span className="sapo-kds-seg-count">{servedCount}</span>
                        </button>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div className="sapo-kds-segmented" role="tablist">
                        <button
                            type="button"
                            onClick={() => setStationFilter('ALL')}
                            className={`sapo-kds-seg-btn ${stationFilter === 'ALL' ? 'active' : ''}`}
                        >
                            Tất cả
                        </button>
                        <button
                            type="button"
                            onClick={() => setStationFilter('BAR')}
                            className={`sapo-kds-seg-btn ${stationFilter === 'BAR' ? 'active' : ''}`}
                        >
                            Bar {activeBarCount > 0 ? `(${activeBarCount})` : ''}
                        </button>
                        <button
                            type="button"
                            onClick={() => setStationFilter('KITCHEN')}
                            className={`sapo-kds-seg-btn ${stationFilter === 'KITCHEN' ? 'active' : ''}`}
                        >
                            Bếp {activeKitchenCount > 0 ? `(${activeKitchenCount})` : ''}
                        </button>
                    </div>

                    {totalServedAll > 0 && (
                        <button
                            type="button"
                            className="sapo-btn"
                            onClick={handleClearServedTickets}
                            style={{ padding: '6px 12px', fontSize: 12.5, color: 'var(--sapo-muted)' }}
                        >
                            Dọn cũ
                        </button>
                    )}

                    <button
                        type="button"
                        className="sapo-btn"
                        onClick={handleToggleSound}
                        style={{
                            padding: '6px 12px',
                            fontSize: 13,
                            fontWeight: 600,
                            background: soundOn ? '#eff6ff' : '#ffffff',
                            color: soundOn ? '#1d4ed8' : 'var(--sapo-muted)',
                            borderColor: soundOn ? '#bfdbfe' : 'var(--sapo-border)'
                        }}
                    >
                        {soundOn ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                            </svg>
                        ) : (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                                <line x1="2" y1="2" x2="22" y2="22" />
                            </svg>
                        )}
                        <span>{soundOn ? 'Âm báo' : 'Tắt âm'}</span>
                    </button>
                </div>
            </div>

            {/* Danh sách phiếu món */}
            <div className="sapo-kds-body">
                {filteredTickets.length === 0 ? (
                    <div className="sapo-kds-empty-wrap">
                        <div className="sapo-kds-empty-card" style={{ padding: '28px 24px', maxWidth: 340 }}>
                            <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--sapo-muted)' }}>
                                {emptyTitle}
                            </div>
                            {statusFilter === 'ACTIVE' && readyCount > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setStatusFilter('READY')}
                                    className="sapo-btn"
                                    style={{ marginTop: 12, padding: '6px 12px', fontSize: 12.5 }}
                                >
                                    Xem {readyCount} phiếu chờ giao
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="sapo-kds-grid">
                        {filteredTickets.map(ticket => {
                            const waitMinutes = getTicketWaitMinutes(ticket.createdAt);
                            const timeFormatted = ticket.createdAt
                                ? new Date(ticket.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                                : '';
                            const itemsToDisplay = filterTicketItemsByStation(ticket.items);

                            const hasDrinks = itemsToDisplay.some(i => !isFoodItem(i));
                            const hasFood = itemsToDisplay.some(i => isFoodItem(i));
                            const stationTag = hasDrinks && hasFood ? 'BAR & BẾP' : hasFood ? 'BẾP' : 'BAR';
                            const stationTagColor = hasDrinks && hasFood ? '#7c3aed' : hasFood ? '#ea580c' : '#0088ff';
                            const stationTagBg = hasDrinks && hasFood ? '#f5f3ff' : hasFood ? '#fff7ed' : '#eff6ff';
                            const stationTagBorder = hasDrinks && hasFood ? '#ddd6fe' : hasFood ? '#fed7aa' : '#bfdbfe';

                            let timerBg = '#ecfdf5';
                            let timerColor = '#059669';
                            let timerBorder = '#a7f3d0';
                            if (ticket.status === 'SERVED') {
                                timerBg = '#f1f5f9';
                                timerColor = '#64748b';
                                timerBorder = '#e2e8f0';
                            } else if (waitMinutes >= 15) {
                                timerBg = '#fef2f2';
                                timerColor = '#dc2626';
                                timerBorder = '#fecaca';
                            } else if (waitMinutes >= 8) {
                                timerBg = '#fffbeb';
                                timerColor = '#d97706';
                                timerBorder = '#fde68a';
                            }

                            let accentColor = '#0088ff';
                            let statusText = 'Chờ chế biến';
                            let statusColor = '#0088ff';
                            let statusBg = '#eff6ff';
                            if (ticket.status === 'IN_PROGRESS') {
                                accentColor = '#f59e0b';
                                statusText = 'Đang chế biến';
                                statusColor = '#d97706';
                                statusBg = '#fffbeb';
                            } else if (ticket.status === 'READY') {
                                accentColor = '#10b981';
                                statusText = 'Chờ phục vụ';
                                statusColor = '#059669';
                                statusBg = '#ecfdf5';
                            } else if (ticket.status === 'SERVED') {
                                accentColor = '#94a3b8';
                                statusText = 'Đã phục vụ';
                                statusColor = '#64748b';
                                statusBg = '#f8fafc';
                            }

                            return (
                                <div
                                    key={ticket.id}
                                    className="sapo-kds-ticket"
                                    style={{
                                        borderColor:
                                            ticket.status === 'READY'
                                                ? '#86efac'
                                                : ticket.status === 'IN_PROGRESS'
                                                ? '#fcd34d'
                                                : 'var(--sapo-border)'
                                    }}
                                >
                                    {/* Viền màu trạng thái trên đỉnh thẻ */}
                                    <div style={{ height: 4, background: accentColor, width: '100%' }} />

                                    {/* Đầu thẻ */}
                                    <div
                                        style={{
                                            padding: '12px 16px',
                                            background: '#ffffff',
                                            borderBottom: '1px solid var(--sapo-border-soft)',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'flex-start',
                                            gap: 10
                                        }}
                                    >
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                                                <span style={{ fontSize: 16, fontWeight: 850, color: 'var(--sapo-text)' }}>
                                                    {ticket.cartKey}
                                                </span>
                                                <span
                                                    style={{
                                                        fontSize: 10.5,
                                                        fontWeight: 800,
                                                        padding: '2px 7px',
                                                        borderRadius: 6,
                                                        background: stationTagBg,
                                                        color: stationTagColor,
                                                        border: `1px solid ${stationTagBorder}`
                                                    }}
                                                >
                                                    {stationTag}
                                                </span>
                                            </div>
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 8,
                                                    fontSize: 12,
                                                    color: 'var(--sapo-muted)',
                                                    marginTop: 4,
                                                    fontWeight: 600
                                                }}
                                            >
                                                <span>#{ticket.id}</span>
                                                <span>•</span>
                                                <span>{timeFormatted}</span>
                                                <span
                                                    style={{
                                                        padding: '1px 7px',
                                                        borderRadius: 999,
                                                        background: statusBg,
                                                        color: statusColor,
                                                        fontSize: 11,
                                                        fontWeight: 750
                                                    }}
                                                >
                                                    {statusText}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            style={{
                                                background: timerBg,
                                                color: timerColor,
                                                border: `1px solid ${timerBorder}`,
                                                fontWeight: 800,
                                                fontSize: 12,
                                                padding: '4px 9px',
                                                borderRadius: 8,
                                                whiteSpace: 'nowrap',
                                                flexShrink: 0
                                            }}
                                        >
                                            {waitMinutes} phút
                                        </span>
                                    </div>

                                    {/* Danh sách món trong phiếu */}
                                    <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                                        {itemsToDisplay.map((item, idx) => {
                                            const food = isFoodItem(item);
                                            return (
                                                <div
                                                    key={idx}
                                                    style={{
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'flex-start',
                                                        gap: 10,
                                                        paddingBottom: idx < itemsToDisplay.length - 1 ? 10 : 0,
                                                        borderBottom: idx < itemsToDisplay.length - 1 ? '1px dashed var(--sapo-border)' : 'none'
                                                    }}
                                                >
                                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1, minWidth: 0 }}>
                                                        <span
                                                            style={{
                                                                minWidth: 28,
                                                                height: 26,
                                                                padding: '0 6px',
                                                                borderRadius: 7,
                                                                background: '#eff6ff',
                                                                color: 'var(--sapo-blue)',
                                                                fontSize: 13.5,
                                                                fontWeight: 850,
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                flexShrink: 0
                                                            }}
                                                        >
                                                            x{item.quantity}
                                                        </span>
                                                        <div style={{ flex: 1, minWidth: 0 }}>
                                                            <div style={{ fontSize: 14.5, fontWeight: 750, color: 'var(--sapo-text)', lineHeight: 1.35 }}>
                                                                {item.name}
                                                            </div>
                                                            {item.note && (
                                                                <div
                                                                    style={{
                                                                        marginTop: 4,
                                                                        fontSize: 12,
                                                                        color: '#b45309',
                                                                        background: '#fffbeb',
                                                                        border: '1px solid #fde68a',
                                                                        borderRadius: 6,
                                                                        padding: '2px 8px',
                                                                        fontWeight: 650,
                                                                        display: 'inline-block'
                                                                    }}
                                                                >
                                                                    Ghi chú: {item.note}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <span
                                                        style={{
                                                            fontSize: 11,
                                                            fontWeight: 750,
                                                            padding: '2px 7px',
                                                            borderRadius: 6,
                                                            background: food ? '#fff7ed' : '#f0f9ff',
                                                            color: food ? '#ea580c' : '#0284c7',
                                                            border: `1px solid ${food ? '#fed7aa' : '#bae6fd'}`,
                                                            flexShrink: 0
                                                        }}
                                                    >
                                                        {food ? 'Bếp' : 'Bar'}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Chân thẻ - Nút thao tác */}
                                    <div
                                        style={{
                                            padding: '10px 16px',
                                            background: 'var(--sapo-soft)',
                                            borderTop: '1px solid var(--sapo-border-soft)',
                                            display: 'flex',
                                            gap: 8
                                        }}
                                    >
                                        {ticket.status === 'PENDING' && (
                                            <button
                                                type="button"
                                                onClick={() => updateTicketStatus(ticket.id, 'IN_PROGRESS')}
                                                className="sapo-btn sapo-btn-primary"
                                                style={{ flex: 1, padding: '9px 12px', fontSize: 13, fontWeight: 800 }}
                                            >
                                                Bắt đầu chế biến
                                            </button>
                                        )}

                                        {ticket.status === 'IN_PROGRESS' && (
                                            <button
                                                type="button"
                                                onClick={() => updateTicketStatus(ticket.id, 'READY')}
                                                className="sapo-btn"
                                                style={{
                                                    flex: 1,
                                                    padding: '9px 12px',
                                                    fontSize: 13,
                                                    fontWeight: 800,
                                                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                                    color: '#fff',
                                                    border: 'none',
                                                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)'
                                                }}
                                            >
                                                Hoàn thành món
                                            </button>
                                        )}

                                        {ticket.status === 'READY' && (
                                            <button
                                                type="button"
                                                onClick={() => updateTicketStatus(ticket.id, 'SERVED')}
                                                className="sapo-btn"
                                                style={{
                                                    flex: 1,
                                                    padding: '9px 12px',
                                                    fontSize: 13,
                                                    fontWeight: 800,
                                                    background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                                                    color: '#fff',
                                                    border: 'none',
                                                    boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)'
                                                }}
                                            >
                                                Xác nhận đã giao
                                            </button>
                                        )}

                                        {ticket.status === 'SERVED' && (
                                            <div
                                                style={{
                                                    textAlign: 'center',
                                                    width: '100%',
                                                    fontSize: 12.5,
                                                    color: '#64748b',
                                                    fontWeight: 750,
                                                    padding: '4px 0'
                                                }}
                                            >
                                                ✓ Đã phục vụ hoàn tất
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
