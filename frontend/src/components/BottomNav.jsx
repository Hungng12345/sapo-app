import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import PinPadModal from './PinPadModal';

export default function BottomNav({ currentView, setCurrentView }) {
    const { currentUser, policies } = useAuth();
    const [dashboardPinModalOpen, setDashboardPinModalOpen] = useState(false);

    const safePolicies = policies || {};
    const allNavItems = [
        {
            id: 'pos',
            label: 'Bán hàng',
            roles: ['ADMIN', 'CASHIER', 'STAFF'],
            icon: (
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
            )
        },
        {
            id: 'kds',
            label: 'Bếp & Bar',
            roles: ['ADMIN', 'CASHIER', 'KITCHEN'],
            icon: (
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8h1a4 4 0 1 1 0 8h-1" />
                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                    <line x1="6" y1="2" x2="6" y2="4" />
                    <line x1="10" y1="2" x2="10" y2="4" />
                    <line x1="14" y1="2" x2="14" y2="4" />
                </svg>
            )
        },
        {
            id: 'reservations',
            label: 'Đặt bàn',
            roles: ['ADMIN', 'CASHIER', 'STAFF'],
            icon: (
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
            )
        },
        {
            id: 'dashboard',
            label: 'Quản trị',
            roles: ['ADMIN'],
            icon: (
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                </svg>
            )
        }
    ];

    const navItems = allNavItems.filter(item => !currentUser || item.roles.includes(currentUser.role));

    const handleNavClick = (viewId) => {
        if (viewId === 'dashboard') {
            if (safePolicies.requireManagerForDashboard && currentUser?.role !== 'ADMIN') {
                setDashboardPinModalOpen(true);
                return;
            }
        }
        setCurrentView(viewId);
    };

    return (
        <>
            <nav className="sapo-bottom-nav sapo-hide-desktop">
                {navItems.map(item => {
                    const active = currentView === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            className={`sapo-bottom-nav-item ${active ? 'active' : ''}`}
                            onClick={() => handleNavClick(item.id)}
                        >
                            <span className="sapo-bottom-nav-icon">{item.icon}</span>
                            <span className="sapo-bottom-nav-label">{item.label}</span>
                            {active && <span className="sapo-bottom-nav-active-pill" />}
                        </button>
                    );
                })}
            </nav>

            {dashboardPinModalOpen && (
                <PinPadModal
                    isOpen={dashboardPinModalOpen}
                    onClose={() => setDashboardPinModalOpen(false)}
                    onSuccess={() => {
                        setCurrentView('dashboard');
                    }}
                    title="Xác thực Quản lý"
                    description="Nhập mã PIN để vào Quản trị"
                    requireRole="ADMIN"
                />
            )}
        </>
    );
}
