SET client_encoding = 'UTF8';

-- Thêm 40 món Đồ uống mới (Tổng cộng 52 Đồ uống)
INSERT INTO menu_items (name, category, price, item_type, image_url, is_featured, discount)
SELECT * FROM (VALUES
    -- Cà phê & Cà phê máy & Cold Brew
    ('Cà phê đen nóng', 'Cà phê', 20000.0, 'DRINK', '/images/menu/ca_phe_den.jpg', false, 0),
    ('Cà phê sữa nóng', 'Cà phê', 25000.0, 'DRINK', '/images/menu/ca_phe_sua.jpg', false, 0),
    ('Cà phê trứng Hà Nội', 'Cà phê', 35000.0, 'DRINK', '/images/menu/ca_phe_trung.jpg', true, 0),
    ('Cà phê muối xứ Huế', 'Cà phê', 32000.0, 'DRINK', '/images/menu/ca_phe_muoi.jpg', true, 0),
    ('Americano đá đậm vị', 'Cà phê máy', 28000.0, 'DRINK', '/images/menu/ca_phe_den.jpg', false, 0),
    ('Espresso đá sảng khoái', 'Cà phê máy', 25000.0, 'DRINK', '/images/menu/ca_phe_den.jpg', false, 0),
    ('Cappuccino nóng tạo hình', 'Cà phê máy', 38000.0, 'DRINK', '/images/menu/cappuccino.jpg', false, 0),
    ('Latte đá vani thơm ngậy', 'Cà phê máy', 38000.0, 'DRINK', '/images/menu/cappuccino.jpg', false, 0),
    ('Mocha đá sốt socola', 'Cà phê máy', 40000.0, 'DRINK', '/images/menu/bac_xiu.jpg', false, 0),
    ('Cold brew cam vàng mật ong', 'Cold Brew', 38000.0, 'DRINK', '/images/menu/cold_brew.jpg', true, 10),
    ('Cold brew truyền thống ủ lạnh', 'Cold Brew', 35000.0, 'DRINK', '/images/menu/cold_brew.jpg', false, 0),
    ('Cà phê hạnh nhân đá', 'Cà phê', 35000.0, 'DRINK', '/images/menu/ca_phe_cot_dua.jpg', false, 0),

    -- Trà & Trà sữa
    ('Trà sữa matcha Nhật Bản', 'Trà & Trà sữa', 35000.0, 'DRINK', '/images/menu/matcha.jpg', false, 0),
    ('Trà sữa nướng trân châu hoàng kim', 'Trà & Trà sữa', 38000.0, 'DRINK', '/images/menu/tra_sua_tran_chau.jpg', true, 0),
    ('Trà sữa Thái xanh thạch dừa', 'Trà & Trà sữa', 30000.0, 'DRINK', '/images/menu/matcha.jpg', false, 0),
    ('Trà sữa Thái đỏ truyền thống', 'Trà & Trà sữa', 30000.0, 'DRINK', '/images/menu/tra_sua_olong.jpg', false, 0),
    ('Trà sữa lài sữa tươi', 'Trà & Trà sữa', 32000.0, 'DRINK', '/images/menu/tra_sen_vang.jpg', false, 0),
    ('Trà olong kem cheese béo ngậy', 'Trà & Trà sữa', 42000.0, 'DRINK', '/images/menu/tra_sua_olong.jpg', true, 0),
    ('Trà lài kem cheese macchiato', 'Trà & Trà sữa', 40000.0, 'DRINK', '/images/menu/tra_sen_vang.jpg', false, 0),
    ('Trà gạo rang sữa hạt dinh dưỡng', 'Trà & Trà sữa', 35000.0, 'DRINK', '/images/menu/tra_sua_olong.jpg', false, 0),
    ('Trà sữa socola hạt dẻ', 'Trà & Trà sữa', 35000.0, 'DRINK', '/images/menu/tra_sua_tran_chau.jpg', false, 0),
    ('Trà sữa khoai môn dẻo', 'Trà & Trà sữa', 35000.0, 'DRINK', '/images/menu/tra_sua_tran_chau.jpg', false, 0),

    -- Trà trái cây & Thảo mộc
    ('Trà vải lài ngọt ngào', 'Trà hoa quả', 35000.0, 'DRINK', '/images/menu/tra_vai.jpg', false, 0),
    ('Trà xoài nhiệt đới macchiato', 'Trà hoa quả', 40000.0, 'DRINK', '/images/menu/tra_dao_cam_sa.jpg', false, 0),
    ('Trà ổi hồng hạt chia thanh mát', 'Trà hoa quả', 35000.0, 'DRINK', '/images/menu/tra_dau_tam.jpg', false, 0),
    ('Trà thanh long đỏ nha đam', 'Trà hoa quả', 35000.0, 'DRINK', '/images/menu/tra_dau_tam.jpg', false, 0),
    ('Trà atiso đỏ hạt sen', 'Trà hoa quả', 32000.0, 'DRINK', '/images/menu/tra_dau_tam.jpg', false, 0),
    ('Trà chanh hoa cúc mật ong', 'Trà hoa quả', 25000.0, 'DRINK', '/images/menu/tra_tac_mat_ong.jpg', false, 0),
    ('Trà gừng sả mật ong nóng', 'Trà thảo mộc', 28000.0, 'DRINK', '/images/menu/tra_sen_vang.jpg', false, 0),
    ('Trà hoa đậu biếc hạt chia', 'Trà hoa quả', 30000.0, 'DRINK', '/images/menu/soda_viet_quat.jpg', false, 0),
    ('Trà mãng cầu xiêm chua ngọt', 'Trà hoa quả', 35000.0, 'DRINK', '/images/menu/tra_dao_cam_sa.jpg', true, 0),

    -- Nước ép & Sinh tố
    ('Nước ép dưa hấu mát lạnh', 'Nước ép & Sinh tố', 28000.0, 'DRINK', '/images/menu/nuoc_ep_dua_hau.jpg', false, 0),
    ('Nước ép táo xanh cần tây', 'Nước ép & Sinh tố', 35000.0, 'DRINK', '/images/menu/nuoc_cam_tuoi.jpg', false, 0),
    ('Nước ép cóc ổi chua ngọt', 'Nước ép & Sinh tố', 30000.0, 'DRINK', '/images/menu/nuoc_cam_tuoi.jpg', false, 0),
    ('Sinh tố xoài cát chín vàng', 'Nước ép & Sinh tố', 35000.0, 'DRINK', '/images/menu/sinh_to_bo.jpg', false, 0),
    ('Sinh tố dâu tây sữa chua', 'Nước ép & Sinh tố', 40000.0, 'DRINK', '/images/menu/tra_dau_tam.jpg', false, 0),

    -- Đá xay & Giải khát
    ('Matcha đá xay kem tươi', 'Đá xay', 42000.0, 'DRINK', '/images/menu/matcha.jpg', true, 0),
    ('Chocolate đá xay hạnh nhân', 'Đá xay', 42000.0, 'DRINK', '/images/menu/bac_xiu.jpg', false, 0),
    ('Cookie đá xay caramel béo ngậy', 'Đá xay', 42000.0, 'DRINK', '/images/menu/cappuccino.jpg', false, 0),
    ('Soda việt quất bạc hà mát lạnh', 'Soda & Khác', 32000.0, 'DRINK', '/images/menu/soda_viet_quat.jpg', false, 0)
) AS v(name, category, price, item_type, image_url, is_featured, discount)
WHERE NOT EXISTS (SELECT 1 FROM menu_items WHERE name = v.name);


-- Thêm 40 Món ăn nhà hàng mới (Tổng cộng 52 Món ăn)
INSERT INTO menu_items (name, category, price, item_type, image_url, is_featured, discount)
SELECT * FROM (VALUES
    -- Cơm
    ('Cơm gà xối mỡ giòn da', 'Cơm', 55000.0, 'FOOD', '/images/menu/ga_ran.jpg', true, 0),
    ('Cơm chiên dưa bò cải chua', 'Cơm', 50000.0, 'FOOD', '/images/menu/com_chien.jpg', true, 0),
    ('Cơm chiên hải sản trứng muối', 'Cơm', 55000.0, 'FOOD', '/images/menu/com_chien.jpg', false, 0),
    ('Cơm bò lúc lắc sốt tiêu', 'Cơm', 65000.0, 'FOOD', '/images/menu/bo_luc_lac.jpg', false, 0),
    ('Cơm thịt kho tàu trứng cút', 'Cơm', 45000.0, 'FOOD', '/images/menu/com_suon.jpg', false, 0),
    ('Cơm niêu cá kho tộ miền Tây', 'Cơm', 60000.0, 'FOOD', '/images/menu/com_suon.jpg', false, 0),
    ('Cơm chiên kim chi thịt bò', 'Cơm', 48000.0, 'FOOD', '/images/menu/com_chien.jpg', false, 0),
    ('Cơm sườn sốt chua ngọt', 'Cơm', 50000.0, 'FOOD', '/images/menu/com_suon.jpg', false, 0),

    -- Mì & Phở & Bún
    ('Phở gà ta lá chanh đặc biệt', 'Mì & Phở', 55000.0, 'FOOD', '/images/menu/pho_ga.jpg', false, 0),
    ('Bún bò Huế giò heo chả cua', 'Món chính', 60000.0, 'FOOD', '/images/menu/bun_bo_hue.jpg', true, 0),
    ('Bún riêu cua đồng tóp mỡ', 'Món chính', 45000.0, 'FOOD', '/images/menu/bun_bo_hue.jpg', false, 0),
    ('Bún thang Phố Cổ Hà Nội', 'Món chính', 55000.0, 'FOOD', '/images/menu/pho_ga.jpg', false, 0),
    ('Hủ tiếu Nam Vang sườn tôm', 'Món chính', 55000.0, 'FOOD', '/images/menu/bun_cha.jpg', false, 0),
    ('Mì xào hải sản sốt XO', 'Mì & Phở', 55000.0, 'FOOD', '/images/menu/mi_xao_bo.jpg', false, 0),
    ('Miến xào cua bể tay cầm', 'Mì & Phở', 65000.0, 'FOOD', '/images/menu/mi_xao_bo.jpg', true, 0),
    ('Bún thịt nướng chả giò giòn', 'Món chính', 50000.0, 'FOOD', '/images/menu/bun_cha.jpg', false, 0),

    -- Món nướng & Đặc sản & Hải sản
    ('Bò né hoa quả sốt tiêu đen', 'Món chính', 70000.0, 'FOOD', '/images/menu/bo_luc_lac.jpg', false, 0),
    ('Sườn heo nướng mật ong sốt BBQ', 'Đồ nướng', 85000.0, 'FOOD', '/images/menu/suon_nuong.jpg', true, 0),
    ('Ba chỉ heo nướng kim chi', 'Đồ nướng', 75000.0, 'FOOD', '/images/menu/suon_nuong.jpg', false, 0),
    ('Mực một nắng nướng sa tế cay', 'Hải sản', 95000.0, 'FOOD', '/images/menu/suon_nuong.jpg', true, 0),
    ('Tôm sú nướng muối ớt cay nồng', 'Hải sản', 90000.0, 'FOOD', '/images/menu/suon_nuong.jpg', false, 0),
    ('Gà hấp lá chanh nửa con', 'Món chính', 120000.0, 'FOOD', '/images/menu/ga_ran.jpg', false, 0),
    ('Dẻ sườn bò nướng than hoa', 'Đồ nướng', 110000.0, 'FOOD', '/images/menu/suon_nuong.jpg', false, 0),

    -- Lẩu & Canh
    ('Lẩu riêu cua bắp bò sườn sụn', 'Lẩu', 250000.0, 'FOOD', '/images/menu/lau_hai_san.jpg', true, 0),
    ('Lẩu gà lá é đặc sản Phú Yên', 'Lẩu', 220000.0, 'FOOD', '/images/menu/lau_hai_san.jpg', true, 0),
    ('Lẩu hải sản chua cay Thái Tomyum', 'Lẩu', 280000.0, 'FOOD', '/images/menu/lau_hai_san.jpg', false, 0),
    ('Canh chua cá lóc miền Tây', 'Món chính', 65000.0, 'FOOD', '/images/menu/lau_hai_san.jpg', false, 0),
    ('Canh gà lá giang chua cay', 'Món chính', 65000.0, 'FOOD', '/images/menu/lau_hai_san.jpg', false, 0),

    -- Khai vị & Gỏi
    ('Nem chua rán giòn Phố Cổ', 'Ăn vặt', 40000.0, 'FOOD', '/images/menu/nem_ran.jpg', false, 0),
    ('Phở cuốn thịt bò tươi chấm mắm', 'Khai vị', 45000.0, 'FOOD', '/images/menu/pho_cuon.jpg', true, 0),
    ('Gỏi ngó sen tôm thịt tai heo', 'Khai vị', 65000.0, 'FOOD', '/images/menu/pho_cuon.jpg', false, 0),
    ('Gỏi cuốn tôm thịt chấm tương bơ', 'Khai vị', 35000.0, 'FOOD', '/images/menu/pho_cuon.jpg', false, 0),
    ('Gỏi bò bóp thấu bánh phồng tôm', 'Khai vị', 75000.0, 'FOOD', '/images/menu/pho_cuon.jpg', false, 0),
    ('Salad ức gà sốt mè rang', 'Khai vị', 45000.0, 'FOOD', '/images/menu/pho_cuon.jpg', false, 0),

    -- Ăn vặt & Tráng miệng
    ('Cánh gà chiên nước mắm tỏi ớt', 'Ăn vặt', 60000.0, 'FOOD', '/images/menu/ga_ran.jpg', true, 0),
    ('Khoai lang kén chiên vừng thơm', 'Ăn vặt', 30000.0, 'FOOD', '/images/menu/khoai_tay_chien.jpg', false, 0),
    ('Ngô ngọt chiên bơ cay giòn', 'Ăn vặt', 30000.0, 'FOOD', '/images/menu/khoai_tay_chien.jpg', false, 0),
    ('Bánh cheesecake dâu tây', 'Bánh ngọt', 38000.0, 'FOOD', '/images/menu/cheesecake.jpg', false, 0),
    ('Bánh mousse chanh leo mềm mịn', 'Bánh ngọt', 35000.0, 'FOOD', '/images/menu/cheesecake.jpg', false, 0),
    ('Chè sen long nhãn hạt sen tươi', 'Tráng miệng', 30000.0, 'FOOD', '/images/menu/che_sen.jpg', false, 0)
) AS v(name, category, price, item_type, image_url, is_featured, discount)
WHERE NOT EXISTS (SELECT 1 FROM menu_items WHERE name = v.name);
