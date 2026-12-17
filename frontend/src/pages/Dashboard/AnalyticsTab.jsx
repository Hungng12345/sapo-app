import React, { useEffect, useState } from 'react';
import { analyticsApi } from '../../api/analyticsApi';
import { orderApi } from '../../api/orderApi';
import MonthlyRevenueChart from './MonthlyRevenueChart';
import { formatCurrency } from '../../utils/formatters';

export default function AnalyticsTab() {
    const [overview, setOverview] = useState({
        today: 0,
        thisMonth: 0,
        total: 0,
        todayOrders: 0,
        monthOrders: 0,
        totalOrders: 0
    });
    const [monthlyData, setMonthlyData] = useState([]);
    const [topSellingItems, setTopSellingItems] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [resOverview, resMonthly, resTopSelling, allOrders] = await Promise.all([
                analyticsApi.getOverview().catch(() => null),
                analyticsApi.getMonthlyRevenue().catch(() => null),
                analyticsApi.getTopSelling().catch(() => null),
                orderApi.getAll().catch(() => [])
            ]);

            const now = new Date();
            const todayY = now.getFullYear();
            const todayM = now.getMonth();
            const todayD = now.getDate();

            let calcTodayRev = 0;
            let calcTodayOrd = 0;
            let calcMonthRev = 0;
            let calcMonthOrd = 0;
            let calcTotalRev = 0;
            const ordersList = Array.isArray(allOrders) ? allOrders : [];
            const calcTotalOrd = ordersList.length;

            const monthMap = new Map();
            const itemSalesMap = new Map();

            ordersList.forEach(order => {
                const amount = Number(order.totalAmount) || 0;
                calcTotalRev += amount;

                const rawDate = order.orderDate || order.createdAt || order.checkInTime;
                const d = rawDate ? new Date(rawDate) : now;
                const validDate = isNaN(d.getTime()) ? now : d;

                const y = validDate.getFullYear();
                const m = validDate.getMonth();
                const day = validDate.getDate();

                if (y === todayY && m === todayM && day === todayD) {
                    calcTodayRev += amount;
                    calcTodayOrd += 1;
                }
                if (y === todayY && m === todayM) {
                    calcMonthRev += amount;
                    calcMonthOrd += 1;
                }

                const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
                const monthLabel = `Tháng ${m + 1}`;
                const existingMonth = monthMap.get(monthKey) || { month: monthLabel, revenue: 0, orders: 0, sortKey: monthKey };
                existingMonth.revenue += amount;
                existingMonth.orders += 1;
                monthMap.set(monthKey, existingMonth);

                (order.orderDetails || []).forEach(detail => {
                    const key = detail.menuItemId || detail.name;
                    if (!key) return;
                    const existingItem = itemSalesMap.get(key) || {
                        id: detail.menuItemId || key,
                        name: detail.name || 'Món ăn',
                        soldQty: 0,
                        price: Number(detail.price) || 0
                    };
                    existingItem.soldQty += Number(detail.quantity) || 1;
                    itemSalesMap.set(key, existingItem);
                });
            });

            const computedMonthly = Array.from(monthMap.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
            const finalMonthly = computedMonthly.length > 0 ? computedMonthly : (resMonthly || []);

            const monthlyTotalOrders = finalMonthly.reduce((sum, item) => sum + (Number(item.orders) || 0), 0);
            const currentMonthItem = finalMonthly.find(item => String(item.month).endsWith(String(todayM + 1)));

            const finalToday = Math.max(calcTodayRev, resOverview?.today || 0);
            const finalTodayOrders = Math.max(calcTodayOrd, resOverview?.todayOrders || 0);
            const finalThisMonth = Math.max(calcMonthRev, resOverview?.month || 0);
            const finalMonthOrders = Math.max(calcMonthOrd, currentMonthItem?.orders || 0, finalTodayOrders);
            const finalTotal = Math.max(calcTotalRev, resOverview?.total || 0);
            const finalTotalOrders = Math.max(calcTotalOrd, monthlyTotalOrders, finalMonthOrders);

            setOverview({
                today: finalToday,
                thisMonth: finalThisMonth,
                total: finalTotal,
                todayOrders: finalTodayOrders,
                monthOrders: finalMonthOrders,
                totalOrders: finalTotalOrders
            });

            setMonthlyData(finalMonthly);

            if (Array.isArray(resTopSelling) && resTopSelling.length > 0) {
                setTopSellingItems(resTopSelling);
            } else {
                const computedTop = Array.from(itemSalesMap.values())
                    .sort((a, b) => b.soldQty - a.soldQty)
                    .slice(0, 5);
                setTopSellingItems(computedTop);
            }
        } catch (error) {
            console.error('[Analytics Error]:', error);
        } finally {
            setLoading(false);
        }
    };

    const metricCards = [
        {
            title: 'Hôm nay',
            value: formatCurrency(overview.today),
            note: `${overview.todayOrders} đơn`,
            accent: '#059669',
            softBg: '#ecfdf5'
        },
        {
            title: 'Tháng này',
            value: formatCurrency(overview.thisMonth),
            note: `${overview.monthOrders} đơn`,
            accent: '#2563eb',
            softBg: '#eff6ff'
        },
        {
            title: 'Tổng doanh thu',
            value: formatCurrency(overview.total),
            note: `${overview.totalOrders} đơn`,
            accent: '#1d4ed8',
            softBg: '#eff6ff'
        }
    ];

    if (loading) {
        return <div style={{ color: '#64748B', fontWeight: 500, padding: 12 }}>Đang tải...</div>;
    }

    const maxSoldQty = Math.max(...topSellingItems.map(item => item.soldQty || 0), 1);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h1 className="sapo-page-title">Tổng quan</h1>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                {metricCards.map(card => (
                    <div
                        key={card.title}
                        className="sapo-card sapo-metric-card"
                        style={{ boxSizing: 'border-box', borderTop: `3px solid ${card.accent}`, padding: '16px 18px' }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className="sapo-metric-title" style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>{card.title}</span>
                            <span style={{ fontSize: 12, fontWeight: 600, color: card.accent, background: card.softBg, padding: '2px 8px', borderRadius: 999 }}>
                                {card.note}
                            </span>
                        </div>
                        <div className="sapo-metric-val" style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginTop: 10 }}>
                            {card.value}
                        </div>
                    </div>
                ))}
            </div>

            <div className="sapo-analytics-charts-grid">
                <MonthlyRevenueChart monthlyData={monthlyData} />

                <div className="sapo-card" style={{ padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Món bán chạy</h2>
                        <span style={{ fontSize: 12, color: '#1d4ed8', background: '#eff6ff', padding: '2px 8px', borderRadius: 999, fontWeight: 600 }}>
                            Top {topSellingItems.length}
                        </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
                        {topSellingItems.length === 0 ? (
                            <div style={{ padding: '20px 10px', textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
                                Chưa có dữ liệu
                            </div>
                        ) : topSellingItems.map((item, idx) => {
                            const progressWidth = ((item.soldQty || 0) / maxSoldQty) * 100;
                            return (
                                <div key={item.id || idx} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                            <span style={{
                                                width: 22,
                                                height: 22,
                                                borderRadius: 6,
                                                background: idx === 0 ? '#dbeafe' : '#f1f5f9',
                                                color: idx === 0 ? '#1d4ed8' : '#475569',
                                                fontSize: 11.5,
                                                fontWeight: 700,
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0
                                            }}>
                                                {idx + 1}
                                            </span>
                                            <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {item.name}
                                            </span>
                                        </div>
                                        <div style={{ color: '#1d4ed8', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
                                            {item.soldQty || 0}
                                        </div>
                                    </div>
                                    <div style={{ height: 6, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                                        <div style={{ width: `${progressWidth}%`, height: '100%', background: '#2563EB', borderRadius: 999 }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
