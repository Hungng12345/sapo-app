import axios from 'axios';

export const getApiBaseUrl = () => {
    // 1. Cấu hình thủ công người dùng nếu có
    if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('sapo_api_base_url');
        if (stored) return stored.trim();
    }

    // 2. Nhận diện môi trường ứng dụng Android Native (Capacitor)
    const isCapacitorNative = typeof window !== 'undefined' && (
        Boolean(window.Capacitor?.isNativePlatform?.()) ||
        window.location.protocol === 'capacitor:' ||
        (window.location.hostname === 'localhost' && window.location.port === '')
    );

    if (isCapacitorNative) {
        // 10.0.2.2 là địa chỉ chuẩn để máy ảo Android kết nối trực tiếp đến localhost của máy tính
        return 'http://10.0.2.2:8080/api';
    }

    // 3. Môi trường web browser (hỗ trợ cả localhost và IP mạng LAN)
    if (import.meta.env.VITE_API_BASE_URL) {
        return import.meta.env.VITE_API_BASE_URL;
    }
    if (typeof window !== 'undefined' && window.location.hostname) {
        return `http://${window.location.hostname}:8080/api`;
    }
    return 'http://localhost:8080/api';
};

const apiClient = axios.create({
    baseURL: getApiBaseUrl(),
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    }
});

// Interceptor: Luôn áp dụng baseURL động cho mỗi request
apiClient.interceptors.request.use(
    (config) => {
        config.baseURL = getApiBaseUrl();
        return config;
    },
    (error) => Promise.reject(error)
);

// Interceptor: Bóc tách dữ liệu từ server trả về gọn gàng
apiClient.interceptors.response.use(
    (response) => response.data,
    (error) => {
        console.error('[API Error]:', error.message);
        return Promise.reject(new Error(error.response?.data?.message || 'Kết nối máy chủ gặp sự cố!'));
    }
);

export default apiClient;