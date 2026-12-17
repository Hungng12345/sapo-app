package com.sapo.sapofbapp.service;

import com.sapo.sapofbapp.entity.MenuItem;
import com.sapo.sapofbapp.repository.MenuItemRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class MenuService {

    @Autowired
    private MenuItemRepository menuItemRepository;

    public List<MenuItem> findAll() {
        return menuItemRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }

    @Transactional
    public void deleteItem(Long id) {
        if (id != null && menuItemRepository.existsById(id)) {
            menuItemRepository.deleteById(id);
        }
    }

    @Transactional
    public MenuItem save(MenuItem item) {
        if (item == null) {
            throw new IllegalArgumentException("Dữ liệu món ăn không hợp lệ.");
        }

        if (item.getId() != null) {
            Optional<MenuItem> existingOpt = menuItemRepository.findById(item.getId());
            if (existingOpt.isPresent()) {
                MenuItem existing = existingOpt.get();
                if (item.getName() != null && !item.getName().isBlank()) {
                    existing.setName(item.getName().trim());
                }
                if (item.getPrice() != null) {
                    if (item.getPrice() < 0) {
                        throw new IllegalArgumentException("Giá bán không được âm.");
                    }
                    existing.setPrice(item.getPrice());
                }
                if (item.getCategory() != null) {
                    existing.setCategory(item.getCategory().trim());
                }
                if (item.getImageUrl() != null) {
                    existing.setImageUrl(item.getImageUrl().trim());
                }
                if (item.getItemType() != null && !item.getItemType().isBlank()) {
                    existing.setItemType(item.getItemType().trim().toUpperCase());
                }
                if (item.getIsFeatured() != null) {
                    existing.setIsFeatured(item.getIsFeatured());
                }
                if (item.getDiscount() != null) {
                    existing.setDiscount(Math.max(0, Math.min(100, item.getDiscount())));
                }
                return menuItemRepository.save(existing);
            }
        }

        if (item.getName() == null || item.getName().isBlank()) {
            throw new IllegalArgumentException("Tên món không được để trống.");
        }
        item.setName(item.getName().trim());

        if (item.getPrice() == null || item.getPrice() < 0) {
            throw new IllegalArgumentException("Giá bán không hợp lệ.");
        }
        if (item.getCategory() != null) {
            item.setCategory(item.getCategory().trim());
        }
        if (item.getImageUrl() != null) {
            item.setImageUrl(item.getImageUrl().trim());
        }
        if (item.getItemType() == null || item.getItemType().isBlank()) {
            item.setItemType("DRINK");
        } else {
            item.setItemType(item.getItemType().trim().toUpperCase());
        }
        if (item.getIsFeatured() == null) {
            item.setIsFeatured(false);
        }
        if (item.getDiscount() == null) {
            item.setDiscount(0);
        } else {
            item.setDiscount(Math.max(0, Math.min(100, item.getDiscount())));
        }

        return menuItemRepository.save(item);
    }
}
