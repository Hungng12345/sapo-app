package com.sapo.sapofbapp.service;

import com.sapo.sapofbapp.entity.InventoryItem;
import com.sapo.sapofbapp.entity.StoreConfig;
import com.sapo.sapofbapp.repository.InventoryRepository;
import com.sapo.sapofbapp.repository.StoreConfigRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class InventoryService {

    private static final Set<String> RESERVED_CONFIG_NAMES = Set.of("pos_areas_config", "pos_table_counts_config");

    @Autowired
    private InventoryRepository inventoryRepository;

    @Autowired
    private StoreConfigRepository configRepository;

    public List<InventoryItem> findAll() {
        return inventoryRepository.findAll(Sort.by(Sort.Direction.ASC, "id")).stream()
                .filter(item -> item.getName() != null && !RESERVED_CONFIG_NAMES.contains(item.getName()))
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteItem(Long id) {
        if (id != null && inventoryRepository.existsById(id)) {
            inventoryRepository.deleteById(id);
        }
    }

    @Transactional
    public InventoryItem importItem(InventoryItem requestItem) {
        if (requestItem == null || requestItem.getName() == null || requestItem.getName().isBlank()) {
            throw new IllegalArgumentException("Tên nguyên liệu không được để trống.");
        }

        String trimmedName = requestItem.getName().trim();
        String trimmedUnit = (requestItem.getUnit() == null || requestItem.getUnit().isBlank())
                ? "kg"
                : requestItem.getUnit().trim();
        double safeQty = requestItem.getQuantity() == null ? 0.0 : Math.max(0.0, requestItem.getQuantity());

        if (requestItem.getId() != null) {
            Optional<InventoryItem> conflict = inventoryRepository.findByNameIgnoreCase(trimmedName);
            if (conflict.isPresent() && !conflict.get().getId().equals(requestItem.getId())) {
                throw new IllegalArgumentException("Tên nguyên liệu '" + trimmedName + "' đã tồn tại trong kho.");
            }
            InventoryItem target = inventoryRepository.findById(requestItem.getId()).orElse(requestItem);
            target.setName(trimmedName);
            target.setUnit(trimmedUnit);
            target.setQuantity(safeQty);
            return inventoryRepository.save(target);
        }

        Optional<InventoryItem> existing = inventoryRepository.findByNameIgnoreCase(trimmedName);
        if (existing.isPresent()) {
            InventoryItem item = existing.get();
            double currentQty = item.getQuantity() != null ? item.getQuantity() : 0.0;
            item.setQuantity(Math.round((currentQty + safeQty) * 100.0) / 100.0);
            if (requestItem.getUnit() != null && !requestItem.getUnit().isBlank()) {
                item.setUnit(trimmedUnit);
            }
            return inventoryRepository.save(item);
        }

        requestItem.setName(trimmedName);
        requestItem.setUnit(trimmedUnit);
        requestItem.setQuantity(safeQty);
        return inventoryRepository.save(requestItem);
    }

    public List<String> getAreasConfig() {
        Optional<StoreConfig> opt = configRepository.findByConfigKey("pos_areas_config");
        if (opt.isPresent()) {
            String value = opt.get().getConfigValue();
            if (value != null && !value.isBlank()) {
                List<String> areas = Arrays.stream(value.split(","))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .collect(Collectors.toList());
                if (!areas.isEmpty()) {
                    return areas;
                }
            }
        }
        return Arrays.asList("Tầng 1 - Sảnh Cafe", "Sân Vườn Cafe", "Tầng 2 - Nhà Hàng", "Tầng 3 - Phòng VIP", "Mang về");
    }

    public Map<String, Integer> getTableCountsConfig() {
        Optional<StoreConfig> opt = configRepository.findByConfigKey("pos_table_counts_config");
        if (opt.isPresent()) {
            String value = opt.get().getConfigValue();
            if (value != null && !value.isBlank()) {
                Map<String, Integer> result = new LinkedHashMap<>();
                String[] pairs = value.split(",");
                for (String pair : pairs) {
                    String[] kv = pair.split(":");
                    if (kv.length == 2) {
                        String key = kv[0].trim();
                        if (!key.isEmpty()) {
                            try {
                                int count = Math.max(1, Integer.parseInt(kv[1].trim()));
                                result.put(key, count);
                            } catch (NumberFormatException ignored) {
                            }
                        }
                    }
                }
                if (!result.isEmpty()) {
                    return result;
                }
            }
        }
        Map<String, Integer> defaults = new LinkedHashMap<>();
        defaults.put("Tầng 1 - Sảnh Cafe", 8);
        defaults.put("Sân Vườn Cafe", 6);
        defaults.put("Tầng 2 - Nhà Hàng", 6);
        defaults.put("Tầng 3 - Phòng VIP", 3);
        defaults.put("Mang về", 1);
        return defaults;
    }

    @Transactional
    public void saveRoomAndTableConfig(Map<String, Object> configPayload) {
        if (configPayload == null) return;

        @SuppressWarnings("unchecked")
        List<String> areas = (List<String>) configPayload.get("areas");
        if (areas != null) {
            List<String> cleanedAreas = areas.stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .distinct()
                    .collect(Collectors.toList());
            if (!cleanedAreas.isEmpty()) {
                String areasStr = String.join(",", cleanedAreas);
                StoreConfig areasConfig = configRepository.findByConfigKey("pos_areas_config")
                        .orElse(new StoreConfig());
                areasConfig.setConfigKey("pos_areas_config");
                areasConfig.setConfigValue(areasStr);
                areasConfig.setDescription("Danh sách khu vực");
                configRepository.save(areasConfig);
            }
        }

        @SuppressWarnings("unchecked")
        Map<String, Object> tableCounts = (Map<String, Object>) configPayload.get("tableCounts");
        if (tableCounts != null && !tableCounts.isEmpty()) {
            String countsStr = tableCounts.entrySet().stream()
                    .filter(e -> e.getKey() != null && !e.getKey().trim().isEmpty() && e.getValue() != null)
                    .map(e -> e.getKey().trim() + ":" + e.getValue())
                    .collect(Collectors.joining(","));
            if (!countsStr.isEmpty()) {
                StoreConfig countsConfig = configRepository.findByConfigKey("pos_table_counts_config")
                        .orElse(new StoreConfig());
                countsConfig.setConfigKey("pos_table_counts_config");
                countsConfig.setConfigValue(countsStr);
                countsConfig.setDescription("Số bàn theo khu vực");
                configRepository.save(countsConfig);
            }
        }
    }
}
