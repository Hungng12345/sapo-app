package com.sapo.sapofbapp.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MonthlyRevenueDTO {
    private String month;     // Tên tháng (Ví dụ: "Tháng 6")
    private Double revenue;   // Tổng doanh thu tháng
    private Integer orders;   // Số lượng đơn trong tháng
}