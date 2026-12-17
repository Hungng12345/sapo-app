import React from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '../../utils/formatters';

export default function MonthlyRevenueChart({ monthlyData = [] }) {
    const formatYAxis = (value) => {
        if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
        if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
        return value;
    };

    const CustomTooltip = ({ active, payload }) => {
        if (!active || !payload?.length) return null;
        const dataItem = payload[0].payload;
        return (
            <div style={{
                background: '#FFFFFF',
                color: '#0F172A',
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid #E2E8F0',
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.1)',
                fontSize: 12,
                fontWeight: 700
            }}>
                <div style={{ color: '#64748B' }}>
                    {String(dataItem.month).includes('Tháng') ? dataItem.month : `Tháng ${dataItem.month}`}
                </div>
                <div style={{ marginTop: 4 }}>Doanh thu: {formatCurrency(payload[0].value)}</div>
                {dataItem.orders !== undefined && (
                    <div style={{ marginTop: 2, color: '#64748B', fontWeight: 500 }}>Số đơn: {dataItem.orders}</div>
                )}
            </div>
        );
    };

    return (
        <div className="sapo-card sapo-revenue-chart-card" style={{
            width: '100%',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            boxSizing: 'border-box'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Doanh thu theo tháng</h2>
                <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>VNĐ</span>
            </div>

            {monthlyData.length === 0 ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94A3B8', border: '1px dashed #E2E8F0', borderRadius: 8, fontWeight: 500, fontSize: 13 }}>
                    Chưa có dữ liệu
                </div>
            ) : (
                <div style={{ flex: 1, width: '100%', minWidth: 0, minHeight: 260 }}>
                    <ResponsiveContainer width="100%" height={260} minWidth={0}>
                        <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                            <XAxis
                                dataKey="month"
                                stroke="#94A3B8"
                                fontSize={12}
                                fontWeight={500}
                                tickLine={false}
                                axisLine={false}
                                dy={8}
                                tickFormatter={(value) => String(value).includes('Tháng') ? value : `Tháng ${value}`}
                            />
                            <YAxis
                                stroke="#94A3B8"
                                fontSize={12}
                                fontWeight={500}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={formatYAxis}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC', radius: 6 }} />
                            <Bar dataKey="revenue" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={38} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
}
