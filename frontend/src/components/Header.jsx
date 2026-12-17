import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PinPadModal from './PinPadModal';
import ShiftHandoverModal from './ShiftHandoverModal';

export default function Header({ currentView, setCurrentView }) {
    const [shiftHandoverOpen, setShiftHandoverOpen] = useState(false);
    const [pinModalOpen, setPinModalOpen] = useState(false);
    const [pendingDashboardNav, setPendingDashboardNav] = useState(false);
    const [dashboardUnlocked, setDashboardUnlocked] = useState(false);

    const { currentUser, verifyManagerPin, policies, roles } = useAuth();
    const { addToast } = useToast();

    const safePolicies = policies || {};
    const allNavItems = [
        { id: 'pos', label: 'Bán hàng', roles: ['ADMIN', 'CASHIER', 'STAFF'] },
        { id: 'kds', label: 'Bếp & Bar', roles: ['ADMIN', 'CASHIER', 'KITCHEN'] },
        { id: 'reservations', label: 'Đặt bàn', roles: ['ADMIN', 'CASHIER', 'STAFF'] },
        { id: 'dashboard', label: 'Quản trị', roles: safePolicies.requireManagerForDashboard ? ['ADMIN', 'CASHIER'] : ['ADMIN'] }
    ];

    const navItems = allNavItems.filter(item => {
        if (!currentUser) return true;
        return item.roles.includes(currentUser.role);
    });

    const currentUserId = currentUser?.id;
    const currentUserRole = currentUser?.role;
    useEffect(() => {
        setDashboardUnlocked(false);
    }, [currentUserId]);

    useEffect(() => {
        if (currentView !== 'dashboard' && dashboardUnlocked) {
            setDashboardUnlocked(false);
        }
    }, [currentView, dashboardUnlocked]);

    useEffect(() => {
        if (!currentUserRole) return;
        if (currentUserRole === 'KITCHEN' && currentView !== 'kds') {
            setCurrentView('kds');
        } else if (currentUserRole === 'STAFF' && (currentView === 'dashboard' || currentView === 'kds')) {
            setCurrentView('pos');
        } else if (currentUserRole === 'CASHIER' && currentView === 'dashboard' && !dashboardUnlocked) {
            setCurrentView('pos');
        }
    }, [currentUserRole, currentView, setCurrentView, dashboardUnlocked]);

    const handleNavClick = (id) => {
        if (id === 'dashboard' && safePolicies.requireManagerForDashboard && currentUser?.role !== 'ADMIN' && !dashboardUnlocked) {
            setPendingDashboardNav(true);
            setPinModalOpen(true);
            return;
        }
        setCurrentView(id);
    };

    const handleVerifyPin = (pin) => {
        if (pendingDashboardNav) {
            const res = verifyManagerPin(pin, 'Truy cập trang Quản trị hệ thống');
            if (res.success) {
                setDashboardUnlocked(true);
                setPinModalOpen(false);
                setPendingDashboardNav(false);
                setCurrentView('dashboard');
                addToast(`Đã xác thực quyền Quản lý (${res.manager.name})`, 'success');
                return { success: true };
            }
            return res;
        }
        return { success: false, message: 'Lỗi xác thực.' };
    };

    const roleMeta = (roles && currentUser && roles[currentUser.role]) || (roles && roles.ADMIN) || { label: 'Quản lý', color: '#dc2626', bg: '#fef2f2' };

    return (
        <header className="sapo-header">
            <div className="sapo-header-left">
                <button type="button" onClick={() => setCurrentView(currentUser?.role === 'KITCHEN' ? 'kds' : 'pos')} className="sapo-header-logo">
                    <span className="sapo-header-logo-text">
                        <span className="sapo-header-logo-brand">sapo</span>
                        <span className="sapo-header-logo-sub">F&amp;B</span>
                    </span>
                </button>

                <nav className="sapo-header-nav sapo-hide-mobile">
                    {navItems.map(item => {
                        const active = currentView === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleNavClick(item.id)}
                                className={`sapo-header-nav-item ${active ? 'active' : ''}`}
                            >
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </nav>
            </div>

            <div className="sapo-header-right">
                <button
                    type="button"
                    onClick={() => setShiftHandoverOpen(true)}
                    className="sapo-btn sapo-user-switch-trigger"
                    style={{
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '5px 12px',
                        height: 36,
                        borderRadius: 9,
                        borderColor: '#cbd5e1',
                        background: '#ffffff'
                    }}
                >
                    <span
                        className="sapo-hide-mobile"
                        style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: '#1d4ed8',
                            background: '#eff6ff',
                            padding: '2px 8px',
                            borderRadius: 6,
                            flexShrink: 0
                        }}
                    >
                        {roleMeta.label}
                    </span>
                    <span
                        style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: 'var(--sapo-text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: 200
                        }}
                    >
                        {currentUser?.name}
                    </span>
                </button>
            </div>

            {/* Modal Bàn giao & Kết ca trực chuẩn F&B */}
            <ShiftHandoverModal
                isOpen={shiftHandoverOpen}
                onClose={() => setShiftHandoverOpen(false)}
            />

            {/* Modal Xác thực Quản lý cho Dashboard */}
            <PinPadModal
                isOpen={pinModalOpen}
                onClose={() => {
                    setPinModalOpen(false);
                    setPendingDashboardNav(false);
                }}
                title="Xác thực mã PIN Quản lý"
                subtitle="Khu vực Quản trị yêu cầu xác thực mã PIN Quản lý (Mặc định: 1234)"
                onVerify={handleVerifyPin}
            />
        </header>
    );
}
