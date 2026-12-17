import React, { useState } from 'react';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';

const ROLE_PILL_STYLES = {
    ADMIN: { background: '#eff6ff', color: '#1d4ed8' },
    CASHIER: { background: '#ecfdf5', color: '#047857' },
    STAFF: { background: '#f1f5f9', color: '#475569' },
    KITCHEN: { background: '#fff7ed', color: '#c2410c' }
};

export default function SecurityTab() {
    const {
        users,
        policies,
        addUser,
        updateUser,
        deleteUser,
        updatePolicies
    } = useAuth();

    const [activeSubTab, setActiveSubTab] = useState('users');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: '', role: 'STAFF', pin: '' });
    const [editingUserId, setEditingUserId] = useState(null);
    const [showPins, setShowPins] = useState({});

    const handleToggleShowPin = (id) => {
        setShowPins(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;

        if (form.pin && form.pin.length !== 4) {
            alert('Mã PIN phải gồm đúng 4 chữ số.');
            return;
        }

        if (editingUserId) {
            updateUser(editingUserId, form);
            setEditingUserId(null);
        } else {
            addUser(form);
        }
        setForm({ name: '', role: 'STAFF', pin: '' });
        setShowForm(false);
    };

    const handleStartEdit = (user) => {
        setEditingUserId(user.id);
        setForm({
            name: user.name,
            role: user.role,
            pin: user.pin
        });
        setShowForm(true);
    };

    const handleCancelEdit = () => {
        setEditingUserId(null);
        setForm({ name: '', role: 'STAFF', pin: '' });
        setShowForm(false);
    };

    const policyItems = [
        {
            key: 'requireManagerForCancel',
            title: 'Yêu cầu PIN Quản lý khi hủy đơn đã lưu'
        },
        {
            key: 'requireManagerForDiscount',
            title: 'Yêu cầu PIN Quản lý khi giảm giá > 20%'
        },
        {
            key: 'requireManagerForDashboard',
            title: 'Yêu cầu PIN Quản lý khi mở Quản trị'
        }
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <h1 className="sapo-page-title" style={{ margin: 0 }}>Nhân viên</h1>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div className="sapo-kds-segmented">
                        <button
                            type="button"
                            onClick={() => setActiveSubTab('users')}
                            className={`sapo-kds-seg-btn ${activeSubTab === 'users' ? 'active' : ''}`}
                        >
                            <span>Tài khoản</span>
                            <span className="sapo-kds-seg-count">{users.length}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSubTab('policies')}
                            className={`sapo-kds-seg-btn ${activeSubTab === 'policies' ? 'active' : ''}`}
                        >
                            <span>Quy định PIN</span>
                        </button>
                    </div>

                    {activeSubTab === 'users' && !showForm && (
                        <button
                            type="button"
                            className="sapo-btn sapo-btn-primary"
                            onClick={() => {
                                setEditingUserId(null);
                                setForm({ name: '', role: 'STAFF', pin: '' });
                                setShowForm(true);
                            }}
                            style={{ padding: '6px 14px', fontSize: 13, height: 34 }}
                        >
                            + Thêm nhân viên
                        </button>
                    )}
                </div>
            </div>

            {activeSubTab === 'users' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {showForm && (
                        <form
                            onSubmit={handleFormSubmit}
                            className="sapo-card"
                            style={{
                                maxWidth: 720,
                                border: '1.5px solid var(--sapo-blue)',
                                borderRadius: 12,
                                padding: 14,
                                display: 'grid',
                                gridTemplateColumns: '1.6fr 1fr 110px auto',
                                gap: 10,
                                alignItems: 'end'
                            }}
                        >
                            <div style={{ minWidth: 0 }}>
                                <span style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                                    Họ tên
                                </span>
                                <input
                                    className="sapo-input"
                                    placeholder="VD: Nguyễn Minh Anh"
                                    style={{ width: '100%', boxSizing: 'border-box', height: 38, fontSize: 13 }}
                                    value={form.name}
                                    onChange={e => setForm({ ...form, name: e.target.value })}
                                    required
                                    autoFocus
                                />
                            </div>

                            <div style={{ minWidth: 0 }}>
                                <span style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                                    Vai trò
                                </span>
                                <select
                                    className="sapo-input"
                                    style={{ width: '100%', boxSizing: 'border-box', height: 38, fontSize: 13 }}
                                    value={form.role}
                                    onChange={e => setForm({ ...form, role: e.target.value })}
                                >
                                    <option value="STAFF">Phục vụ</option>
                                    <option value="CASHIER">Thu ngân</option>
                                    <option value="KITCHEN">Bếp / Bar</option>
                                    <option value="ADMIN">Quản lý</option>
                                </select>
                            </div>

                            <div style={{ minWidth: 0 }}>
                                <span style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                                    PIN (4 số)
                                </span>
                                <input
                                    className="sapo-input"
                                    placeholder="5678"
                                    style={{ width: '100%', boxSizing: 'border-box', height: 38, fontSize: 13, textAlign: 'center' }}
                                    type="text"
                                    maxLength={4}
                                    value={form.pin}
                                    onChange={e => setForm({ ...form, pin: e.target.value.replace(/\D/g, '') })}
                                    required
                                />
                            </div>

                            <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                    type="button"
                                    className="sapo-btn"
                                    onClick={handleCancelEdit}
                                    style={{ height: 38, padding: '0 12px', fontSize: 13 }}
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="sapo-btn sapo-btn-primary"
                                    style={{ height: 38, padding: '0 16px', fontSize: 13 }}
                                >
                                    {editingUserId ? 'Lưu' : 'Thêm'}
                                </button>
                            </div>
                        </form>
                    )}

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
                            gap: 12
                        }}
                    >
                        {users.map(u => {
                            const isPinShown = Boolean(showPins[u.id]);
                            const roleConfig = ROLE_LABELS[u.role] || { label: u.role };
                            const pillStyle = ROLE_PILL_STYLES[u.role] || { background: '#f1f5f9', color: '#475569' };
                            return (
                                <div
                                    key={u.id}
                                    className="sapo-card"
                                    style={{
                                        borderRadius: 12,
                                        padding: '14px 16px',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: 12
                                    }}
                                >
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                            <span style={{ fontWeight: 600, fontSize: 14.5, color: 'var(--sapo-text)' }}>
                                                {u.name}
                                            </span>
                                            <span className="sapo-badge" style={{ ...pillStyle, fontSize: 11.5 }}>
                                                {roleConfig.label}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: 12.5, color: 'var(--sapo-muted)', marginTop: 4 }}>
                                            PIN:{' '}
                                            <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#334155', letterSpacing: isPinShown ? '1px' : '2px' }}>
                                                {isPinShown ? u.pin : '••••'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleToggleShowPin(u.id)}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    color: '#1d4ed8',
                                                    fontSize: 12,
                                                    cursor: 'pointer',
                                                    marginLeft: 6,
                                                    padding: 0,
                                                    fontWeight: 500
                                                }}
                                            >
                                                {isPinShown ? 'Ẩn' : 'Hiện'}
                                            </button>
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                                        <button
                                            type="button"
                                            className="sapo-btn"
                                            onClick={() => handleStartEdit(u)}
                                            style={{ padding: '4px 10px', fontSize: 12.5, color: '#1d4ed8' }}
                                        >
                                            Sửa
                                        </button>
                                        <button
                                            type="button"
                                            className="sapo-btn sapo-btn-danger"
                                            onClick={() => {
                                                if (window.confirm(`Xóa nhân viên ${u.name}?`)) {
                                                    deleteUser(u.id);
                                                }
                                            }}
                                            style={{ padding: '4px 10px', fontSize: 12.5 }}
                                        >
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {activeSubTab === 'policies' && (
                <div className="sapo-card" style={{ maxWidth: 620, borderRadius: 12, overflow: 'hidden' }}>
                    {policyItems.map((item, idx) => (
                        <div
                            key={item.key}
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 16,
                                padding: '14px 18px',
                                borderBottom: idx < policyItems.length - 1 ? '1px solid var(--sapo-border-soft)' : 'none'
                            }}
                        >
                            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--sapo-text)' }}>
                                {item.title}
                            </span>
                            <label className="sapo-toggle">
                                <input
                                    type="checkbox"
                                    checked={Boolean(policies[item.key])}
                                    onChange={e => updatePolicies({ [item.key]: e.target.checked })}
                                />
                                <span className="sapo-toggle-track" />
                            </label>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
