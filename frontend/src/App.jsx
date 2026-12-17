import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import PosPage from './pages/PosPage';
import DashboardPage from './pages/Dashboard/DashboardPage';
import KdsPage from './pages/KdsPage';
import ReservationsPage from './pages/ReservationsPage';
import { AuthProvider } from './context/AuthContext';
import { ShiftProvider } from './context/ShiftContext';
import { ToastProvider } from './context/ToastContext';
import { menuApi } from './api/menuApi';
import { DEFAULT_MENU } from './data/defaultMenu';
import './styles/sapoTheme.css';

const getValidCachedMenu = () => {
    try {
        const cached = localStorage.getItem('sapo_cached_menu');
        if (cached) {
            const parsed = JSON.parse(cached);
            const hasValidImages = Array.isArray(parsed) && parsed.some(item => (item.imageUrl || item.image_url) && (item.imageUrl || item.image_url).includes('/images/menu/'));
            if (Array.isArray(parsed) && parsed.length >= DEFAULT_MENU.length && hasValidImages) {
                return parsed;
            }
        }
    } catch {}
    localStorage.setItem('sapo_cached_menu', JSON.stringify(DEFAULT_MENU));
    return DEFAULT_MENU;
};

export default function App() {
    const [currentView, setCurrentView] = useState('pos');
    const [menu, setMenu] = useState(getValidCachedMenu);
    const [posTarget, setPosTarget] = useState(null);
    const [isPosOrdering, setIsPosOrdering] = useState(false);

    const initData = async (presetMenu) => {
        if (Array.isArray(presetMenu) && presetMenu.length > 0) {
            setMenu(presetMenu);
            localStorage.setItem('sapo_cached_menu', JSON.stringify(presetMenu));
            return;
        }
        try {
            const menuRes = await menuApi.getAll();
            if (Array.isArray(menuRes) && menuRes.length > 0) {
                const enriched = menuRes.map(item => {
                    const img = item.imageUrl || item.image_url;
                    if (!img) {
                        const matched = DEFAULT_MENU.find(d => d.id === item.id || d.name === item.name);
                        if (matched) return { ...item, imageUrl: matched.imageUrl, image_url: matched.imageUrl };
                    }
                    return item;
                });
                setMenu(enriched);
                localStorage.setItem('sapo_cached_menu', JSON.stringify(enriched));
            } else {
                setMenu(getValidCachedMenu());
            }
        } catch (err) {
            console.error('Lỗi đồng bộ thực đơn:', err);
            setMenu(getValidCachedMenu());
        }
    };

    const handleCheckInToPos = (area, tableName) => {
        setPosTarget({ area, table: tableName });
        setCurrentView('pos');
    };

    useEffect(() => {
        initData();
    }, [currentView]);

    return (
        <ToastProvider>
            <AuthProvider>
                <ShiftProvider>
                    <div
                        className="sapo-app"
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            height: '100vh',
                            position: 'relative',
                            overflow: 'hidden',
                            backgroundColor: 'var(--sapo-bg)'
                        }}
                    >
                        <div className={`sapo-header-wrap ${isPosOrdering && currentView === 'pos' ? 'sapo-hide-on-mobile-ordering' : ''}`}>
                            <Header
                                currentView={currentView}
                                setCurrentView={setCurrentView}
                            />
                        </div>

                        <div className="sapo-main-body" style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                            {currentView === 'pos' && (
                                <PosPage
                                    menu={menu}
                                    initData={initData}
                                    initialTarget={posTarget}
                                    onClearInitialTarget={() => setPosTarget(null)}
                                    onOrderingChange={setIsPosOrdering}
                                />
                            )}
                            {currentView === 'kds' && (
                                <KdsPage />
                            )}
                            {currentView === 'reservations' && (
                                <ReservationsPage onCheckInToPos={handleCheckInToPos} />
                            )}
                            {currentView === 'dashboard' && (
                                <DashboardPage menu={menu} fetchMenuData={initData} />
                            )}
                        </div>

                        <BottomNav
                            currentView={currentView}
                            setCurrentView={setCurrentView}
                        />
                    </div>
                </ShiftProvider>
            </AuthProvider>
        </ToastProvider>
    );
}
