package com.sapo.sapofbapp.repository;

import com.sapo.sapofbapp.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query(value = "SELECT COALESCE(SUM(total_amount), 0.0) FROM orders WHERE CAST(order_date AS DATE) = CURRENT_DATE", nativeQuery = true)
    Double calculateTodayRevenue();

    @Query(value = "SELECT COALESCE(SUM(total_amount), 0.0) FROM orders " +
            "WHERE EXTRACT(MONTH FROM order_date) = EXTRACT(MONTH FROM CURRENT_DATE) " +
            "AND EXTRACT(YEAR FROM order_date) = EXTRACT(YEAR FROM CURRENT_DATE)", nativeQuery = true)
    Double calculateMonthRevenue();

    @Query(value = "SELECT COALESCE(SUM(total_amount), 0.0) FROM orders", nativeQuery = true)
    Double calculateTotalRevenue();

    @Query(value = "SELECT COALESCE(SUM(total_amount), 0.0) FROM orders WHERE CAST(order_date AS DATE) = CURRENT_DATE - INTERVAL '1 day'", nativeQuery = true)
    Double calculateYesterdayRevenue();

    @Query(value = "SELECT COUNT(*) FROM orders WHERE CAST(order_date AS DATE) = CURRENT_DATE", nativeQuery = true)
    Integer countTodayOrders();

    @Query(value = "SELECT COUNT(*) FROM orders WHERE CAST(order_date AS DATE) = CURRENT_DATE - INTERVAL '1 day'", nativeQuery = true)
    Integer countYesterdayOrders();

    @Query(value = "SELECT CONCAT('Tháng ', CAST(EXTRACT(MONTH FROM order_date) AS INTEGER)) as m, " +
            "COALESCE(SUM(total_amount), 0.0) as rev, COUNT(id) as ord " +
            "FROM orders " +
            "WHERE order_date IS NOT NULL " +
            "GROUP BY EXTRACT(YEAR FROM order_date), EXTRACT(MONTH FROM order_date) " +
            "ORDER BY EXTRACT(YEAR FROM order_date) ASC, EXTRACT(MONTH FROM order_date) ASC", nativeQuery = true)
    List<Object[]> getMonthlyRevenueStatsRaw();

    @Query("SELECT DISTINCT o FROM Order o LEFT JOIN FETCH o.orderDetails ORDER BY o.orderDate DESC, o.id DESC")
    List<Order> findAllWithDetails();
}
