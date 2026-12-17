package com.sapo.sapofbapp.service;

import com.sapo.sapofbapp.entity.Order;
import com.sapo.sapofbapp.entity.OrderDetail;
import com.sapo.sapofbapp.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    public List<Order> findAll() {
        return orderRepository.findAllWithDetails();
    }

    @Transactional
    public Order create(Order order) {
        if (order == null) {
            throw new IllegalArgumentException("Dữ liệu đơn hàng không hợp lệ.");
        }

        double calculatedSubtotal = 0.0;
        if (order.getOrderDetails() != null) {
            for (OrderDetail detail : order.getOrderDetails()) {
                detail.setOrder(order);
                if (detail.getMenuItemId() == null) {
                    detail.setMenuItemId(0L);
                }
                if (detail.getName() == null || detail.getName().isBlank()) {
                    detail.setName("Món lẻ");
                } else {
                    detail.setName(detail.getName().trim());
                }
                if (detail.getQuantity() == null || detail.getQuantity() <= 0) {
                    detail.setQuantity(1);
                }
                if (detail.getPrice() == null || detail.getPrice() < 0) {
                    detail.setPrice(0.0);
                }
                calculatedSubtotal += detail.getPrice() * detail.getQuantity();
            }
        }

        if (order.getDiscountPercent() == null || order.getDiscountPercent() < 0) {
            order.setDiscountPercent(0.0);
        } else if (order.getDiscountPercent() > 100) {
            order.setDiscountPercent(100.0);
        }

        if (order.getSubtotalAmount() == null || order.getSubtotalAmount() < 0) {
            order.setSubtotalAmount(calculatedSubtotal);
        }

        if (order.getTotalAmount() == null || order.getTotalAmount() < 0) {
            double computedTotal = order.getSubtotalAmount() * (1.0 - order.getDiscountPercent() / 100.0);
            order.setTotalAmount(Math.max(0.0, Math.round(computedTotal * 100.0) / 100.0));
        }

        if (order.getArea() == null || order.getArea().isBlank()) {
            order.setArea("Mang về");
        } else {
            order.setArea(order.getArea().trim());
        }

        if (order.getTableName() == null || order.getTableName().isBlank()) {
            order.setTableName(order.getArea().equals("Mang về") ? "Mang về" : "Bàn 1");
        } else {
            order.setTableName(order.getTableName().trim());
        }

        if (order.getPaymentMethod() == null || order.getPaymentMethod().isBlank()) {
            order.setPaymentMethod("CASH");
        } else {
            order.setPaymentMethod(order.getPaymentMethod().trim().toUpperCase());
        }

        if (order.getOrderDate() == null) {
            order.setOrderDate(OffsetDateTime.now());
        }
        if (order.getCheckInTime() == null) {
            order.setCheckInTime(order.getOrderDate());
        }

        return orderRepository.save(order);
    }

    @Transactional
    public void deleteOrder(Long id) {
        if (id != null && orderRepository.existsById(id)) {
            orderRepository.deleteById(id);
        }
    }

    @Transactional
    public void clearAllOrders() {
        orderRepository.deleteAll();
    }
}
