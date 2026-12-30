-- Dados FICTICIOS, apenas para experimentar a API localmente.
INSERT INTO production_records
  (production_date, shift, line_name, product_name,
   target_quantity, produced_quantity, scrap_quantity) VALUES
  ('2026-01-10', 'MORNING',   'Linha 1 (ficticio)', 'Produto de exemplo', 1000, 980, 20),
  ('2026-01-10', 'AFTERNOON', 'Linha 1 (ficticio)', 'Produto de exemplo', 1000, 1020, 30),
  ('2026-01-10', 'MORNING',   'Linha 2 (ficticio)', 'Produto de exemplo', 800, 760, 40),
  ('2026-01-11', 'MORNING',   'Linha 1 (ficticio)', 'Produto de exemplo', 1000, 1005, 15)
ON DUPLICATE KEY UPDATE produced_quantity = VALUES(produced_quantity);
