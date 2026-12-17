import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type = 'info', duration = 2000) => {
        const id = Date.now() + Math.random().toString(36).substring(2, 9);
        // Giữ tối đa 2 thông báo liên tiếp để không xếp tầng gây vướng giao diện
        setToasts(prev => [...prev.slice(-1), { id, message, type }]);

        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, duration);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ addToast, removeToast }}>
            {children}
            <div className="sapo-toast-container">
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        className={`sapo-toast sapo-toast-${toast.type}`}
                        onClick={() => removeToast(toast.id)}
                        title="Nhấp để đóng nhanh"
                    >
                        <span className="sapo-toast-icon">
                            {toast.type === 'success' && '✓'}
                            {toast.type === 'error' && '✕'}
                            {toast.type === 'warning' && '!'}
                            {toast.type === 'info' && 'ℹ'}
                        </span>
                        <span className="sapo-toast-msg">{toast.message}</span>
                        <span className="sapo-toast-close">×</span>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        return {
            addToast: (msg) => console.log(msg),
            removeToast: () => {}
        };
    }
    return context;
};
