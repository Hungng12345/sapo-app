import React, { useState } from 'react';
import AnalyticsTab from './AnalyticsTab';
import MenuManagerTab from './MenuManager.jsx';
import InventoryTab from './InventoryTab';
import OrdersTab from './OrdersTab';
import StockTab from './StockTab';
import SecurityTab from './SecurityTab';

export default function DashboardPage({ menu, fetchMenuData }) {
    const [activeTab, setActiveTab] = useState('analytics');

    const tabs = [
        { id: 'analytics', label: 'Tổng quan' },
        { id: 'orders', label: 'Đơn hàng' },
        { id: 'menu', label: 'Sản phẩm' },
        { id: 'stock', label: 'Kho hàng' },
        { id: 'inventory', label: 'Phòng bàn' },
        { id: 'security', label: 'Nhân viên' }
    ];

    return (
        <div className="sapo-dashboard-layout">
            <aside className="sapo-dashboard-sidebar">
                <div className="sapo-dashboard-sidebar-header">
                    <div className="sapo-sidebar-label">Quản trị</div>
                    <div className="sapo-dashboard-store-name">Sapo F&B</div>
                </div>

                <nav className="sapo-dashboard-nav">
                    {tabs.map(tab => {
                        const selected = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`sapo-dashboard-nav-item ${selected ? 'active' : ''}`}
                            >
                                <span className="sapo-dashboard-nav-label">{tab.label}</span>
                            </button>
                        );
                    })}
                </nav>
            </aside>

            <main className="sapo-dashboard-main">
                {activeTab === 'analytics' && <AnalyticsTab />}
                {activeTab === 'orders' && <OrdersTab />}
                {activeTab === 'menu' && <MenuManagerTab menu={menu} fetchMenuData={fetchMenuData} />}
                {activeTab === 'stock' && <StockTab />}
                {activeTab === 'inventory' && <InventoryTab />}
                {activeTab === 'security' && <SecurityTab />}
            </main>
        </div>
    );
}
