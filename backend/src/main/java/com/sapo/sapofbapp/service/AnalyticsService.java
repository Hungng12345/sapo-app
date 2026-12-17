package com.sapo.sapofbapp.service;

import com.sapo.sapofbapp.dto.RevenueDTO;
import com.sapo.sapofbapp.dto.MonthlyRevenueDTO;
import com.sapo.sapofbapp.dto.TopSellingItemDTO;
import com.sapo.sapofbapp.repository.OrderRepository;
import com.sapo.sapofbapp.repository.MenuItemRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class AnalyticsService {

    private static final Logger log = LoggerFactory.getLogger(AnalyticsService.class);

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    public RevenueDTO getRevenueOverview() {
        Double todayRaw = orderRepository.calculateTodayRevenue();
        Double monthRaw = orderRepository.calculateMonthRevenue();
        Double totalRaw = orderRepository.calculateTotalRevenue();

        Double yesterdayRaw = orderRepository.calculateYesterdayRevenue();
        Integer todayOrdersRaw = orderRepository.countTodayOrders();
        Integer yesterdayOrdersRaw = orderRepository.countYesterdayOrders();

        double today = todayRaw != null ? todayRaw : 0.0;
        double month = monthRaw != null ? monthRaw : 0.0;
        double total = totalRaw != null ? totalRaw : 0.0;
        double yesterday = yesterdayRaw != null ? yesterdayRaw : 0.0;
        int todayOrders = todayOrdersRaw != null ? todayOrdersRaw : 0;
        int yesterdayOrders = yesterdayOrdersRaw != null ? yesterdayOrdersRaw : 0;

        double revenueChangePercent = 0.0;
        if (yesterday > 0) {
            revenueChangePercent = ((today - yesterday) / yesterday) * 100;
            revenueChangePercent = Math.round(revenueChangePercent * 10.0) / 10.0;
        } else if (today > 0) {
            revenueChangePercent = 100.0;
        }

        int orderChangeCount = todayOrders - yesterdayOrders;

        return new RevenueDTO(today, month, total, todayOrders, revenueChangePercent, orderChangeCount);
    }

    public List<MonthlyRevenueDTO> getMonthlyStats() {
        List<Object[]> rawRecords = orderRepository.getMonthlyRevenueStatsRaw();
        List<MonthlyRevenueDTO> formattedList = new ArrayList<>();

        if (rawRecords != null) {
            for (Object[] row : rawRecords) {
                try {
                    String month = row[0] != null ? row[0].toString() : "N/A";
                    Double revenue = row[1] != null ? ((Number) row[1]).doubleValue() : 0.0;
                    Integer orders = row[2] != null ? ((Number) row[2]).intValue() : 0;

                    formattedList.add(new MonthlyRevenueDTO(month, revenue, orders));
                } catch (Exception e) {
                    log.error("MonthlyRevenue parse error: {}", e.getMessage());
                }
            }
        }
        return formattedList;
    }

    public List<TopSellingItemDTO> getTopSellingData() {
        List<Object[]> rawRecords = menuItemRepository.getTopSellingItemsRaw();
        List<TopSellingItemDTO> formattedList = new ArrayList<>();

        if (rawRecords != null) {
            for (Object[] row : rawRecords) {
                try {
                    Long id = row[0] != null ? ((Number) row[0]).longValue() : 0L;
                    String name = row[1] != null ? row[1].toString() : "N/A";
                    String category = row[2] != null ? row[2].toString() : "N/A";
                    Integer soldQty = row[3] != null ? ((Number) row[3]).intValue() : 0;
                    Double price = row[4] != null ? ((Number) row[4]).doubleValue() : 0.0;

                    boolean isFeatured = false;
                    if (row[5] != null) {
                        if (row[5] instanceof Boolean) {
                            isFeatured = (Boolean) row[5];
                        } else if (row[5] instanceof Number) {
                            isFeatured = ((Number) row[5]).intValue() == 1;
                        }
                    }

                    Integer discount = row[6] != null ? ((Number) row[6]).intValue() : 0;

                    formattedList.add(new TopSellingItemDTO(id, name, category, soldQty, price, isFeatured, discount));
                } catch (Exception e) {
                    log.error("TopSellingItem parse error: {}", e.getMessage());
                }
            }
        }
        return formattedList;
    }
}
