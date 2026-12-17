import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useToast } from './ToastContext';

const AuthContext = createContext();

export const ROLES = {
    ADMIN: { label: 'Quản lý', color: '#dc2626', bg: '#fef2f2', badgeClass: 'sapo-badge-red' },
    CASHIER: { label: 'Thu ngân', color: '#0088ff', bg: '#eff6ff', badgeClass: 'sapo-badge-blue' },
    STAFF: { label: 'Phục vụ', color: '#10b981', bg: '#ecfdf5', badgeClass: 'sapo-badge-green' },
    KITCHEN: { label: 'Bếp / Bar', color: '#ea580c', bg: '#fff7ed', badgeClass: 'sapo-badge-amber' }
};

export const ROLE_LABELS = ROLES;

const DEFAULT_USERS = [
    { id: 'usr-1', name: 'Nguyễn Văn Quản Lý', role: 'ADMIN', pin: '1234', title: 'Chủ quán / Quản trị' },
    { id: 'usr-2', name: 'Trần Thu Ngân', role: 'CASHIER', pin: '2222', title: 'Thu ngân chính' },
    { id: 'usr-3', name: 'Lê Phục Vụ', role: 'STAFF', pin: '3333', title: 'Nhân viên bàn' },
    { id: 'usr-4', name: 'Phạm Bếp Trưởng', role: 'KITCHEN', pin: '4444', title: 'Trưởng bếp & Bar' }
];

const DEFAULT_POLICIES = {
    requireManagerForCancel: true,     // Yêu cầu PIN Quản lý khi hủy toàn bộ đơn đã lưu
    requireManagerForDiscount: true,   // Yêu cầu PIN Quản lý khi giảm giá > 20%
    requireManagerForDashboard: false, // Yêu cầu PIN Quản lý khi xem Quản trị/Doanh thu
    autoLockMinutes: 0
};

export function AuthProvider({ children }) {
    const { addToast } = useToast();

    const [users, setUsers] = useState(() => {
        try {
            const saved = localStorage.getItem('sapo_auth_users');
            const parsed = saved ? JSON.parse(saved) : null;
            if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(u => u && typeof u === 'object' && u.id)) {
                return parsed;
            }
            return DEFAULT_USERS;
        } catch {
            return DEFAULT_USERS;
        }
    });

    const [currentUser, setCurrentUser] = useState(() => {
        try {
            const savedId = localStorage.getItem('sapo_current_user_id');
            const found = users.find(u => u.id === savedId);
            return found || users[0] || DEFAULT_USERS[0];
        } catch {
            return users[0] || DEFAULT_USERS[0];
        }
    });

    const [policies, setPolicies] = useState(() => {
        try {
            const saved = localStorage.getItem('sapo_security_policies');
            const parsed = saved ? JSON.parse(saved) : null;
            return (parsed && typeof parsed === 'object' && !Array.isArray(parsed))
                ? { ...DEFAULT_POLICIES, ...parsed }
                : DEFAULT_POLICIES;
        } catch {
            return DEFAULT_POLICIES;
        }
    });

    const [auditLogs, setAuditLogs] = useState(() => {
        try {
            const saved = localStorage.getItem('sapo_audit_logs');
            const parsed = saved ? JSON.parse(saved) : null;
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem('sapo_auth_users', JSON.stringify(users));
    }, [users]);

    useEffect(() => {
        if (currentUser) {
            localStorage.setItem('sapo_current_user_id', currentUser.id);
        }
    }, [currentUser]);

    useEffect(() => {
        localStorage.setItem('sapo_security_policies', JSON.stringify(policies));
    }, [policies]);

    useEffect(() => {
        localStorage.setItem('sapo_audit_logs', JSON.stringify(auditLogs));
    }, [auditLogs]);

    const logSecurityAction = useCallback((action, detail, status = 'SUCCESS', targetUser = null) => {
        const actingUser = targetUser || currentUser;
        const newLog = {
            id: 'LOG-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase(),
            timestamp: new Date().toISOString(),
            userName: actingUser ? actingUser.name : 'Hệ thống',
            userRole: actingUser ? actingUser.role : 'SYSTEM',
            action,
            detail: detail || '',
            status // SUCCESS | REJECTED | WARNING
        };
        setAuditLogs(prev => [newLog, ...prev.slice(0, 499)]);
    }, [currentUser]);

    const verifyUserPin = useCallback((userId, pin) => {
        const user = users.find(u => u.id === userId);
        if (!user) return false;
        const trimmed = String(pin).trim();
        const isMatch = String(user.pin || '1234').trim() === trimmed;
        const isAdminOverride = users.some(u => u.role === 'ADMIN' && String(u.pin || '1234').trim() === trimmed);
        return isMatch || isAdminOverride;
    }, [users]);

    const verifyManagerPin = useCallback((pin, actionDesc = 'Phê duyệt quyền Quản lý') => {
        const trimmed = String(pin).trim();
        const matchingAdmin = users.find(u => u.role === 'ADMIN' && String(u.pin || '1234').trim() === trimmed);
        if (matchingAdmin) {
            logSecurityAction('Xác thực quyền Quản lý', `${actionDesc} bởi ${matchingAdmin.name}`, 'SUCCESS', matchingAdmin);
            return { success: true, valid: true, manager: matchingAdmin, admin: matchingAdmin };
        }
        logSecurityAction('Xác thực quyền Quản lý thất bại', `Nhập sai mã PIN khi ${actionDesc}`, 'REJECTED');
        return { success: false, valid: false, message: 'Mã PIN Quản lý không chính xác (Mặc định: 1234).' };
    }, [users, logSecurityAction]);

    const switchUser = useCallback((userId, pin) => {
        const targetUser = users.find(u => u.id === userId);
        if (!targetUser) return { success: false, message: 'Không tìm thấy nhân viên.' };

        const trimmedPin = String(pin).trim();
        const isTargetPinMatch = String(targetUser.pin || '1234').trim() === trimmedPin;
        const isAdminOverride = users.some(u => u.role === 'ADMIN' && String(u.pin || '1234').trim() === trimmedPin);

        if (!isTargetPinMatch && !isAdminOverride) {
            logSecurityAction('Đăng nhập ca trực thất bại', `Thử đăng nhập vào tài khoản ${targetUser.name}`, 'REJECTED');
            return { success: false, message: 'Mã PIN không chính xác.' };
        }

        setCurrentUser(targetUser);
        logSecurityAction('Đổi ca / Đăng nhập', `Chuyển sang ca trực của ${targetUser.name} (${targetUser.role})`, 'SUCCESS', targetUser);
        addToast(`Đã chuyển ca trực: ${targetUser.name}`, 'success');
        return { success: true, user: targetUser };
    }, [users, logSecurityAction, addToast]);

    const addUser = useCallback((userData) => {
        const newId = 'usr-' + Date.now().toString(36);
        const newUser = {
            id: newId,
            name: userData.name.trim(),
            role: userData.role || 'STAFF',
            pin: String(userData.pin || '1234').trim(),
            title: userData.title?.trim() || ROLES[userData.role]?.label || 'Nhân viên'
        };
        setUsers(prev => [...prev, newUser]);
        logSecurityAction('Thêm nhân viên mới', `Tạo tài khoản ${newUser.name} (${newUser.role})`, 'SUCCESS');
        addToast(`Đã thêm nhân viên: ${newUser.name}`, 'success');
        return newUser;
    }, [logSecurityAction, addToast]);

    const updateUser = useCallback((id, updates) => {
        setUsers(prev => prev.map(u => {
            if (u.id === id) {
                const updated = {
                    ...u,
                    ...updates,
                    name: updates.name ? updates.name.trim() : u.name,
                    pin: updates.pin ? String(updates.pin).trim() : u.pin
                };
                if (currentUser && currentUser.id === id) {
                    setCurrentUser(updated);
                }
                return updated;
            }
            return u;
        }));
        logSecurityAction('Cập nhật tài khoản', `Cập nhật thông tin nhân viên ID ${id}`, 'SUCCESS');
        addToast('Đã lưu thay đổi nhân viên.', 'success');
    }, [currentUser, logSecurityAction, addToast]);

    const deleteUser = useCallback((id) => {
        const userToDelete = users.find(u => u.id === id);
        if (!userToDelete) return;
        if (users.length <= 1) {
            addToast('Hệ thống cần ít nhất 1 tài khoản quản trị.', 'warning');
            return;
        }
        if (userToDelete.role === 'ADMIN' && users.filter(u => u.role === 'ADMIN').length <= 1) {
            addToast('Không thể xóa Quản trị viên duy nhất.', 'warning');
            return;
        }

        setUsers(prev => prev.filter(u => u.id !== id));
        if (currentUser && currentUser.id === id) {
            const fallback = users.find(u => u.id !== id);
            setCurrentUser(fallback);
        }
        logSecurityAction('Xóa nhân viên', `Đã xóa tài khoản ${userToDelete.name}`, 'WARNING');
        addToast(`Đã xóa nhân viên ${userToDelete.name}.`, 'info');
    }, [users, currentUser, logSecurityAction, addToast]);

    const updatePolicies = useCallback((newPolicies) => {
        setPolicies(prev => {
            const updated = { ...prev, ...newPolicies };
            logSecurityAction('Cập nhật chính sách an ninh', 'Thay đổi cấu hình bảo mật hệ thống', 'SUCCESS');
            return updated;
        });
        addToast('Đã lưu chính sách bảo mật.', 'success');
    }, [logSecurityAction, addToast]);

    const clearAuditLogs = useCallback(() => {
        setAuditLogs([]);
        localStorage.removeItem('sapo_audit_logs');
        logSecurityAction('Xóa nhật ký kiểm toán', 'Làm sạch toàn bộ lịch sử thao tác', 'WARNING');
        addToast('Đã xóa sạch nhật ký kiểm toán.', 'info');
    }, [logSecurityAction, addToast]);

    const hasRole = useCallback((allowedRoles) => {
        if (!currentUser) return false;
        if (currentUser.role === 'ADMIN') return true;
        if (Array.isArray(allowedRoles)) {
            return allowedRoles.includes(currentUser.role);
        }
        return currentUser.role === allowedRoles;
    }, [currentUser]);

    return (
        <AuthContext.Provider value={{
            users,
            currentUser,
            policies,
            auditLogs,
            roles: ROLES,
            hasRole,
            verifyUserPin,
            verifyManagerPin,
            switchUser,
            addUser,
            updateUser,
            deleteUser,
            updatePolicies,
            clearAuditLogs,
            logSecurityAction
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
