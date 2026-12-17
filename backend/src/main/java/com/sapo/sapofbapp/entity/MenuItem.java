package com.sapo.sapofbapp.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "menu_items")
@Data
public class MenuItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private Double price;

    private String category;

    @Column(columnDefinition = "TEXT")
    private String imageUrl;

    @Column(name = "item_type")
    private String itemType;

    @Column(name = "is_featured")
    private Boolean isFeatured;

    @Column(name = "discount")
    private Integer discount;

    @PrePersist
    @PreUpdate
    protected void applyDefaults() {
        if (this.itemType == null || this.itemType.isBlank()) {
            this.itemType = "DRINK";
        }
        if (this.isFeatured == null) {
            this.isFeatured = false;
        }
        if (this.discount == null || this.discount < 0) {
            this.discount = 0;
        } else if (this.discount > 100) {
            this.discount = 100;
        }
    }
}
