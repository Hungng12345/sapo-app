package com.sapo.sapofbapp.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TopSellingItemDTO {
    private Long id;            // menuItemId
    private String name;
    private String category;
    private Integer soldQty;    // Tổng số lượng ly đã bán (SUM)
    private Double price;

    @JsonProperty("isFeatured")
    private Boolean isFeatured; // Trạng thái ghim

    private Integer discount;   // Tỷ lệ giảm giá
}