-- Esquema de base de datos para Aura Device
-- Ejecutar una sola vez en tu proyecto de Supabase (SQL Editor > New query > pegar todo > Run)

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  model TEXT NOT NULL,
  capacity TEXT NOT NULL,
  color TEXT DEFAULT '',
  battery TEXT DEFAULT '',
  condition TEXT DEFAULT '',
  price NUMERIC NOT NULL,               -- precio de referencia en dólares (USD)
  status TEXT DEFAULT 'DISPONIBLE',     -- DISPONIBLE | RESERVADO | VENDIDO
  photo TEXT DEFAULT '',
  featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id),
  status TEXT DEFAULT 'pending',        -- pending | approved | rejected
  mp_preference_id TEXT,
  mp_payment_id TEXT,
  amount_ars NUMERIC,
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

-- Cotización inicial del dólar usada para calcular el monto en pesos al momento de cobrar.
-- Actualizala seguido desde el panel admin del sitio (o directo acá).
INSERT INTO settings (key, value) VALUES ('exchange_rate', '1550')
  ON CONFLICT (key) DO NOTHING;

-- Stock inicial (los mismos 13 equipos que ya tenías cargados). Podés borrar estos INSERTs
-- si preferís cargar todo de nuevo desde el panel admin una vez que el backend esté online.
INSERT INTO products (model, capacity, color, battery, condition, price, status, featured) VALUES
  ('iPhone 12 Pro Max', '256GB', '', '100%', 'Excelente', 380, 'DISPONIBLE', false),
  ('iPhone 13', '128GB', '', '100%', 'Excelente', 340, 'DISPONIBLE', false),
  ('iPhone 13 Pro', '256GB', '', '100%', 'Excelente', 450, 'DISPONIBLE', false),
  ('iPhone 13 Pro Max', '256GB', '', '100%', 'Excelente', 480, 'DISPONIBLE', false),
  ('iPhone 14', '128GB', '', '100%', 'Excelente', 375, 'DISPONIBLE', false),
  ('iPhone 14 Plus', '128GB', '', '100%', 'Excelente', 410, 'DISPONIBLE', false),
  ('iPhone 14 Pro', '128GB', '', '100%', 'Excelente', 520, 'DISPONIBLE', false),
  ('iPhone 14 Pro', '256GB', '', '100%', 'Excelente', 550, 'DISPONIBLE', false),
  ('iPhone 14 Pro Max', '128GB', '', '100%', 'Excelente', 600, 'DISPONIBLE', false),
  ('iPhone 15', '128GB', '', '100%', 'Excelente', 490, 'DISPONIBLE', false),
  ('iPhone 15 Pro', '256GB', '', '100%', 'Excelente', 650, 'DISPONIBLE', true),
  ('iPhone 15 Pro Max', '256GB', '', '100%', 'Excelente', 730, 'DISPONIBLE', true),
  ('iPhone 16', '128GB', '', '100%', 'Excelente', 640, 'DISPONIBLE', true)
ON CONFLICT DO NOTHING;
