export const formatCurrency = (amount) => {
    return `${Number(amount || 0).toLocaleString('vi-VN')}đ`;
};

export const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

export const getShortAreaName = (area) => {
    if (!area) return '';
    if (area.includes('Tầng 1')) return 'Tầng 1';
    if (area.includes('Sân Vườn') || area.includes('Sân vườn')) return 'Sân vườn';
    if (area.includes('Tầng 2')) return 'Tầng 2';
    if (area.includes('Tầng 3') || area.includes('VIP')) return 'VIP';
    if (area.includes('Mang về')) return 'Mang về';
    return area;
};

export const formatTableNumber = (tableName) => {
    if (!tableName) return '';
    const match = tableName.match(/\d+/);
    if (match) {
        const num = parseInt(match[0], 10);
        return num < 10 ? `Bàn 0${num}` : `Bàn ${num}`;
    }
    return tableName;
};

export const getSittingDuration = (checkInTime) => {
    if (!checkInTime) return '';
    const now = new Date().getTime();
    const diffMs = Math.max(0, now - new Date(checkInTime).getTime());
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 1) return 'Vừa vào';
    if (minutes < 60) return `${minutes} ph`;
    const hours = Math.floor(minutes / 60);
    const remMins = minutes % 60;
    return `${hours}h ${remMins}ph`;
};
