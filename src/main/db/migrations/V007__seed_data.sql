-- ============================================================
-- V007__seed_data.sql — Seed initial reference data & categories
-- QuincailleriePro 2026 — SQLite
-- ============================================================

-- Business Profile default
INSERT OR IGNORE INTO business_profile (id, name_ar, name_fr, address, phone, email, tax_rate, currency_code, invoice_prefix_sale, invoice_prefix_purchase)
VALUES (1, 'مخزن النور للخرداوات ومواد البناء', 'Quincaillerie & Matériaux El-Nour', 'الجزائر العاصمة', '0550123456', 'contact@elnour-pro.dz', 1900, 'DZD', 'FAC', 'ACH');

-- Default Workstation & Warehouse
INSERT OR IGNORE INTO workstations (id, name, location) VALUES (1, 'المحطة الرئيسية 01', 'الاستقبال / الكاشير');
INSERT OR IGNORE INTO warehouses (id, name_ar, name_fr, address, is_default) VALUES (1, 'المستودع الرئيسي', 'Dépôt Principal', 'المحل المركزي', 1);
INSERT OR IGNORE INTO cash_registers (id, name, workstation_id) VALUES (1, 'الصندوق الرئيسي A', 1);

-- Default Measurement Units
INSERT OR IGNORE INTO units (id, name_ar, name_fr, symbol, is_fractional, decimal_places) VALUES
(1, 'قطعة', 'Pièce', 'قطعة', 0, 0),
(2, 'علبة', 'Boîte', 'علبة', 0, 0),
(3, 'كيس', 'Sac', 'كيس', 0, 0),
(4, 'كيلوغرام', 'Kilogramme', 'كغ', 1, 3),
(5, 'متر طولي', 'Mètre Linéaire', 'م.ط', 1, 2),
(6, 'متر مربع', 'Mètre Carré', 'م²', 1, 2),
(7, 'لتر', 'Litre', 'ل', 1, 2),
(8, 'رول / لفة', 'Rouleau', 'لفة', 0, 0),
(9, 'كرتون', 'Carton', 'كرتون', 0, 0),
(10, 'حزمة', 'Paquet', 'حزمة', 0, 0);

-- Default Hardware Store Categories
INSERT OR IGNORE INTO categories (id, name_ar, name_fr, icon, sort_order) VALUES
(1, 'أدوات يدوية', 'Outillage à main', 'wrench', 1),
(2, 'أدوات كهرومنزلية وكهربائية', 'Outillage électroportatif', 'drill', 2),
(3, 'السباكة والترصيص الصحي', 'Plomberie & Sanitaire', 'water', 3),
(4, 'الكهرباء والإنارة', 'Électricité & Éclairage', 'flash', 4),
(5, 'مواد البناء والعزل', 'Matériaux de construction & Isolation', 'cube', 5),
(6, 'الدهانات ولوازمها', 'Peintures & Enduits', 'palette', 6),
(7, 'البراغي والتثبيت', 'Visserie & Boulonnerie & Fixation', 'screw-machine-flat-top', 7),
(8, 'الأقفال والحماية', 'Serrurerie & Sécurité', 'lock', 8);

-- Popular Hardware Brands
INSERT OR IGNORE INTO brands (id, name, country) VALUES
(1, 'TOTAL', 'Chine'),
(2, 'INGCO', 'Chine'),
(3, 'BOSCH', 'Allemagne'),
(4, 'MAKITA', 'Japon'),
(5, 'STANLEY', 'USA'),
(6, 'SCHNEIDER', 'France'),
(7, 'LEGRAND', 'France'),
(8, 'SOPREC', 'Algérie'),
(9, 'LAFARGE', 'Algérie'),
(10, 'GICOLAC', 'Algérie');

-- Expense Categories
INSERT OR IGNORE INTO expense_categories (id, name_ar, name_fr) VALUES
(1, 'كراء المحل والمستودع', 'Loyer'),
(2, 'فاتورة الكهرباء والغاز', 'Électricité & Gaz'),
(3, 'فواتير الهاتف والإنترنت', 'Téléphone & Internet'),
(4, 'شحن ونقل السلع', 'Transport & Livraison'),
(5, 'رواتب ومستحقات العمال', 'Salaires'),
(6, 'صيانة وإصلاحات', 'Maintenance & Entretien'),
(7, 'مصاريف ضريبية ورسوم', 'Taxes & Impôts'),
(8, 'مصاريف عامة متنوعة', 'Frais généraux divers');

-- Price Lists
INSERT OR IGNORE INTO price_lists (id, name_ar, name_fr, is_default) VALUES
(1, 'سعر التجزئة (عام)', 'Prix Détail Public', 1),
(2, 'سعر الجملة', 'Prix de Gros', 0),
(3, 'سعر المقاولين والورشات', 'Prix Artisans & Entrepreneurs', 0);

-- Initial Invoice Sequences
INSERT OR IGNORE INTO invoice_sequences (prefix, last_number, year) VALUES
('FAC', 0, 2026),
('ACH', 0, 2026),
('PRO', 0, 2026),
('AVO', 0, 2026),
('DEV', 0, 2026);

-- Seed Initial Hardware Products
INSERT OR IGNORE INTO products (id, name_ar, name_fr, internal_ref, category_id, brand_id, base_unit_id, purchase_price, selling_price, wholesale_price, min_stock, is_active) VALUES
(1, 'مثقاب كهربائي 650 واط TOTAL', 'Perceuse à percussion 650W TOTAL', 'REF-0001', 2, 1, 1, '4200.0000', '5200.0000', '4800.0000', '3.0000', 1),
(2, 'مطرقة فولاذية يدوية 500غ INGCO', 'Marteau de menuisier 500g INGCO', 'REF-0002', 1, 2, 1, '750.0000', '1100.0000', '950.0000', '5.0000', 1),
(3, 'شريط قياس متري 5م STANLEY', 'Ruban à mesurer 5m STANLEY', 'REF-0003', 1, 5, 1, '450.0000', '700.0000', '600.0000', '10.0000', 1),
(4, 'قاطع تيار كهربائي آلي 16A LEGRAND', 'Disjoncteur modulaire 16A LEGRAND', 'REF-0004', 4, 7, 1, '520.0000', '750.0000', '650.0000', '20.0000', 1),
(5, 'حنفيّة مغسلة كروم فاخرة', 'Mitigeur lavabo chromé sanitaire', 'REF-0005', 3, NULL, 1, '3200.0000', '4300.0000', '3800.0000', '2.0000', 1),
(6, 'كيس إسمنت رمادي بورتلاند 50كغ LAFARGE', 'Sac de Ciment Gris 50kg Lafarge', 'REF-0006', 5, 9, 3, '520.0000', '600.0000', '560.0000', '50.0000', 1),
(7, 'دلو دهان أبيض نصف لميع 20كغ GICOLAC', 'Peinture Satinée Blanche 20kg Gicolac', 'REF-0007', 6, 10, 1, '3800.0000', '4800.0000', '4300.0000', '4.0000', 1),
(8, 'علبة براغي خشب فولاذ 4x40 (500 قطعة)', 'Boîte vis à bois 4x40mm (500 pcs)', 'REF-0008', 7, NULL, 2, '650.0000', '950.0000', '800.0000', '10.0000', 1),
(9, 'قفل باب أمان ثلاثي المحاور', 'Serrure de sécurité 3 points', 'REF-0009', 8, NULL, 1, '2400.0000', '3300.0000', '2900.0000', '3.0000', 1),
(10, 'أنبوب متعدد الطبقات PEX-AL-PEX 16مم (1م)', 'Tube multicouche sanitaire 16mm (mètre)', 'REF-0010', 3, NULL, 5, '120.0000', '180.0000', '150.0000', '100.0000', 1);

-- Product Barcodes
INSERT OR IGNORE INTO product_barcodes (id, product_id, barcode, is_primary) VALUES
(1, 1, '6925582189012', 1),
(2, 2, '6933528701025', 1),
(3, 3, '3253560306969', 1),
(4, 4, '3245060046522', 1),
(5, 5, '6131234567890', 1),
(6, 6, '6139876543210', 1),
(7, 7, '6134567890123', 1),
(8, 8, '6135678901234', 1),
(9, 9, '6136789012345', 1),
(10, 10, '6137890123456', 1);

-- Initial Stock for warehouse 1
INSERT OR IGNORE INTO stock (id, product_id, warehouse_id, quantity, avg_cost) VALUES
(1, 1, 1, '12.0000', '4200.0000'),
(2, 2, 1, '25.0000', '750.0000'),
(3, 3, 1, '30.0000', '450.0000'),
(4, 4, 1, '80.0000', '520.0000'),
(5, 5, 1, '8.0000', '3200.0000'),
(6, 6, 1, '150.0000', '520.0000'),
(7, 7, 1, '14.0000', '3800.0000'),
(8, 8, 1, '40.0000', '650.0000'),
(9, 9, 1, '15.0000', '2400.0000'),
(10, 10, 1, '250.0000', '120.0000');

-- Default Customer & Supplier
INSERT OR IGNORE INTO customers (id, name, phone, address, credit_limit, balance) VALUES
(1, 'زبون عادي (نقدي)', '0000000000', 'نقطة البيع', '0.0000', '0.0000'),
(2, 'مؤسسة البناء والتعمير الحديثة', '0555987654', 'المنطقة الصناعية', '500000.0000', '45000.0000'),
(3, 'الحرفي محمد (سباك محترف)', '0661234567', 'حي السلام', '50000.0000', '12000.0000');

INSERT OR IGNORE INTO suppliers (id, name, phone, address, contact_person, balance) VALUES
(1, 'شركة استيراد وتوزيع الأدوات الصناعية', '021123456', 'الدار البيضاء، الجزائر', 'السيد عبد القادر', '120000.0000'),
(2, 'مؤسسة التجهيزات الصحية والبناء الجزائرية', '023456789', 'وهران، الجزائر', 'السيد مصطفى', '85000.0000');
