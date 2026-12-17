import apiClient from './apiClient';

export const analyticsApi = {
    getOverview: () => apiClient.get('/analytics/revenue/overview'),
    getMonthlyRevenue: () => apiClient.get('/analytics/monthly'),
    getTopSelling: () => apiClient.get('/analytics/top-selling')
};
