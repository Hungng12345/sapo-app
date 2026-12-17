import React from 'react';

export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorMessage: '' };
    }

    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            errorMessage: error?.message || 'Đã xảy ra lỗi hiển thị không mong muốn.'
        };
    }

    componentDidCatch(error, info) {
        console.error('[App ErrorBoundary]:', error, info);
    }

    handleReload = () => {
        window.location.reload();
    };

    handleResetLocalAndReload = () => {
        try {
            const keysToClear = [
                'sapo_auth_users',
                'sapo_current_user_id',
                'sapo_security_policies',
                'sapo_current_shift',
                'sapo_table_carts',
                'sapo_table_checkin_times'
            ];
            keysToClear.forEach(k => localStorage.removeItem(k));
        } catch {}
        window.location.reload();
    };

    render() {
        if (!this.state.hasError) {
            return this.props.children;
        }

        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#f1f5f9',
                padding: 20,
                boxSizing: 'border-box',
                fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
            }}>
                <div style={{
                    width: 420,
                    maxWidth: '100%',
                    background: '#ffffff',
                    borderRadius: 16,
                    border: '1px solid #dce4ee',
                    padding: 24,
                    boxShadow: '0 12px 32px rgba(15, 23, 42, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                }}>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                        Ứng dụng gặp sự cố hiển thị
                    </h2>
                    <div style={{
                        fontSize: 13,
                        color: '#475569',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: 8,
                        padding: '10px 12px',
                        wordBreak: 'break-word'
                    }}>
                        {this.state.errorMessage}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button
                            type="button"
                            onClick={this.handleReload}
                            style={{
                                flex: 1,
                                height: 38,
                                borderRadius: 8,
                                border: 'none',
                                background: '#2563eb',
                                color: '#ffffff',
                                fontSize: 13.5,
                                fontWeight: 600,
                                cursor: 'pointer'
                            }}
                        >
                            Tải lại trang
                        </button>
                        <button
                            type="button"
                            onClick={this.handleResetLocalAndReload}
                            style={{
                                height: 38,
                                padding: '0 12px',
                                borderRadius: 8,
                                border: '1px solid #cbd5e1',
                                background: '#ffffff',
                                color: '#334155',
                                fontSize: 13,
                                fontWeight: 500,
                                cursor: 'pointer'
                            }}
                        >
                            Đặt lại cache
                        </button>
                    </div>
                </div>
            </div>
        );
    }
}
