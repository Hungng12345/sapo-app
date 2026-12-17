package com.sapo.sapofbapp.controller;

import com.sapo.sapofbapp.dto.RevenueDTO;
import com.sapo.sapofbapp.dto.MonthlyRevenueDTO;
import com.sapo.sapofbapp.dto.TopSellingItemDTO;
import com.sapo.sapofbapp.service.AnalyticsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    @Autowired
    private AnalyticsService analyticsService;

    // 1. Lấy dữ liệu 3 ô doanh thu tổng quan kèm chỉ số so sánh
    @GetMapping("/revenue/overview")
    public RevenueDTO getRevenueOverview() {
        return analyticsService.getRevenueOverview();
    }

    // 2. Lấy dữ liệu doanh thu gom nhóm theo từng tháng phục vụ biểu đồ cột dọc
    @GetMapping("/monthly")
    public List<MonthlyRevenueDTO> getMonthlyRevenue() {
        return analyticsService.getMonthlyStats();
    }

    // 3. Lấy dữ liệu top món tiêu thụ mạnh nhất phục vụ biểu đồ ngang điều chỉnh chiến lược
    @GetMapping("/top-selling")
    public List<TopSellingItemDTO> getTopSelling() {
        return analyticsService.getTopSellingData();
    }
}