-- Production Dashboard API - schema (MySQL 8)
CREATE TABLE IF NOT EXISTS production_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  production_date DATE NOT NULL,
  shift ENUM('MORNING', 'AFTERNOON', 'NIGHT') NOT NULL,
  line_name VARCHAR(120) NOT NULL,
  product_name VARCHAR(160) NOT NULL,
  target_quantity INT NOT NULL,
  produced_quantity INT NOT NULL,
  scrap_quantity INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_production_target CHECK (target_quantity > 0),
  CONSTRAINT chk_production_produced CHECK (produced_quantity >= 0),
  CONSTRAINT chk_production_scrap CHECK (scrap_quantity >= 0),
  CONSTRAINT chk_production_scrap_lte_produced
    CHECK (scrap_quantity <= produced_quantity),
  UNIQUE KEY uq_production_slot
    (production_date, shift, line_name, product_name),
  INDEX idx_production_date (production_date),
  INDEX idx_production_line (line_name)
) ENGINE=InnoDB;
