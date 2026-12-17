package com.sapo.sapofbapp.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;

@Component
@Order(1)
public class DatabaseMigrationService implements CommandLineRunner {

    @Autowired
    private DataSource dataSource;

    @Override
    @Transactional
    public void run(String... args) {
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);

        createTableIfNotExists(jdbc);
        initDefaultConfig(jdbc);

        try {
            jdbc.execute("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS item_type VARCHAR(20) DEFAULT 'DRINK'");
        } catch (Exception ignored) {}

        try {
            jdbc.execute("ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashier_name VARCHAR(255)");
            jdbc.execute("ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_type VARCHAR(255) DEFAULT 'Tại bàn'");
        } catch (Exception ignored) {}

        try {
            jdbc.execute("ALTER TABLE order_details ADD COLUMN IF NOT EXISTS item_size VARCHAR(255) DEFAULT 'M'");
        } catch (Exception ignored) {}

        createReservationsTableIfNotExists(jdbc);
    }

    private void createTableIfNotExists(JdbcTemplate jdbc) {
        String checkTableSql = "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'store_config')";
        Boolean exists = jdbc.queryForObject(checkTableSql, Boolean.class);
        if (Boolean.TRUE.equals(exists)) {
            return;
        }

        String createTableSql = """
            CREATE TABLE store_config (
                id BIGSERIAL PRIMARY KEY,
                config_key VARCHAR(100) NOT NULL UNIQUE,
                config_value TEXT NOT NULL,
                description VARCHAR(255)
            );
            CREATE INDEX idx_store_config_key ON store_config(config_key);
            """;
        jdbc.execute(createTableSql);
        System.out.println("✅ Đã tạo bảng store_config thành công.");
    }

    private void createReservationsTableIfNotExists(JdbcTemplate jdbc) {
        String checkTableSql = "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reservations')";
        Boolean exists = jdbc.queryForObject(checkTableSql, Boolean.class);
        if (Boolean.TRUE.equals(exists)) {
            return;
        }

        String createTableSql = """
            CREATE TABLE reservations (
                id BIGSERIAL PRIMARY KEY,
                customer_name VARCHAR(255) NOT NULL,
                customer_phone VARCHAR(50) NOT NULL,
                area VARCHAR(255) NOT NULL,
                table_name VARCHAR(100) NOT NULL,
                guest_count INT NOT NULL DEFAULT 2,
                reservation_time TIMESTAMP WITH TIME ZONE NOT NULL,
                deposit_amount DOUBLE PRECISION DEFAULT 0.0,
                note TEXT,
                status VARCHAR(50) NOT NULL DEFAULT 'CONFIRMED',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX idx_reservations_time ON reservations(reservation_time);
            CREATE INDEX idx_reservations_status ON reservations(status);
            """;
        jdbc.execute(createTableSql);
        System.out.println("✅ Đã tạo bảng reservations thành công.");
    }

    private void initDefaultConfig(JdbcTemplate jdbc) {
        String richAreas = "Tầng 1 - Sảnh Cafe,Sân Vườn Cafe,Tầng 2 - Nhà Hàng Ẩm Thực,Tầng 3 - Phòng VIP Ẩm Thực,Mang về";
        String richCounts = "Tầng 1 - Sảnh Cafe:8,Sân Vườn Cafe:6,Tầng 2 - Nhà Hàng Ẩm Thực:6,Tầng 3 - Phòng VIP Ẩm Thực:3,Mang về:1";

        String checkAreas = "SELECT config_value FROM store_config WHERE config_key = 'pos_areas_config'";
        try {
            String currentAreas = jdbc.queryForObject(checkAreas, String.class);
            if (currentAreas == null || currentAreas.equals("Tầng 1,Tầng 2,Mang về")) {
                jdbc.update("UPDATE store_config SET config_value = ?, description = 'Khu vực dịch vụ F&B' WHERE config_key = 'pos_areas_config'", richAreas);
                System.out.println("✅ Đã nâng cấp cấu hình khu vực sang hệ thống F&B chuẩn.");
            }
        } catch (Exception e) {
            String insertAreas = "INSERT INTO store_config (config_key, config_value, description) VALUES ('pos_areas_config', ?, 'Khu vực dịch vụ F&B') ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value";
            jdbc.update(insertAreas, richAreas);
        }

        String checkCounts = "SELECT config_value FROM store_config WHERE config_key = 'pos_table_counts_config'";
        try {
            String currentCounts = jdbc.queryForObject(checkCounts, String.class);
            if (currentCounts == null || currentCounts.contains("Tầng 1:10") || currentCounts.contains("Tầng 1:6")) {
                jdbc.update("UPDATE store_config SET config_value = ?, description = 'Số lượng bàn theo khu vực' WHERE config_key = 'pos_table_counts_config'", richCounts);
                System.out.println("✅ Đã nâng cấp cấu hình số bàn sang hệ thống F&B chuẩn.");
            }
        } catch (Exception e) {
            String insertCounts = "INSERT INTO store_config (config_key, config_value, description) VALUES ('pos_table_counts_config', ?, 'Số lượng bàn theo khu vực') ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value";
            jdbc.update(insertCounts, richCounts);
        }
    }
}
