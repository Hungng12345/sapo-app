package com.sapo.sapofbapp.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RevenueDTO {
    private Double today;                // Doanh thu hôm nay
    private Double month;                // Doanh thu tháng này
    private Double total;                // Tổng doanh thu tích lũy
    private Integer todayOrders;         // Số đơn hàng hôm nay
    private Double revenueChangePercent; // % tăng trưởng doanh thu so với hôm qua
    private Integer orderChangeCount;    // Chênh lệch số đơn so với hôm qua
}