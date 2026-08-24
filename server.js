require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');

const app = express();
app.use(cors());
app.use(express.json());

// ---------- Base de datos ----------
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// ---------- Mercado Pago ----------
const mpClient = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });

// ---------- Servir el sitio (aura-device.html como index) ----------
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Auth simple para el panel admin ----------
function requireAdmin(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (!process.env.ADMIN_TOKEN || token !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  next();
}

async function getSetting(key, fallback) {
  const { rows } = await pool.query('SELECT value FROM settings WHERE key = $1', [key]);
  return rows[0] ? rows[0].value : fallback;
}

// ---------- Chequeo de salud ----------
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/admin/verify', requireAdmin, (req, res) => res.json({ ok: true }));

// ---------- Productos ----------
app.get('/api/products', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM products ORDER BY id DESC');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo leer el catálogo' });
  }
});

app.post('/api/products', requireAdmin, async (req, res) => {
  try {
    const { model, capacity, color, battery, condition, price, status, photo, featured } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO products (model, capacity, color, battery, condition, price, status, photo, featured)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [model, capacity, color || '', battery || '', condition || '', price, status || 'DISPONIBLE', photo || '', !!featured]
    );
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo crear el equipo' });
  }
});

app.put('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const allowed = ['model', 'capacity', 'color', 'battery', 'condition', 'price', 'status', 'photo', 'featured'];
    const keys = Object.keys(req.body).filter((k) => allowed.includes(k));
    if (keys.length === 0) return res.status(400).json({ error: 'Nada para actualizar' });
    const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
    const values = keys.map((k) => req.body[k]);
    await pool.query(`UPDATE products SET ${setClause} WHERE id = $${keys.length + 1}`, [...values, id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo actualizar el equipo' });
  }
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo eliminar el equipo' });
  }
});

// ---------- Configuración (cotización del dólar, etc.) ----------
app.get('/api/settings', async (req, res) => {
  const rate = await getSetting('exchange_rate', '0');
  res.json({ exchangeRate: Number(rate) });
});

app.put('/api/settings', requireAdmin, async (req, res) => {
  try {
    const { exchangeRate } = req.body;
    await pool.query(
      `INSERT INTO settings (key, value) VALUES ('exchange_rate', $1)
       ON CONFLICT (key) DO UPDATE SET value = $1`,
      [String(exchangeRate)]
    );
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo guardar la configuración' });
  }
});

// ---------- Opiniones de clientes ----------
app.get('/api/testimonials', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM testimonials ORDER BY created_at DESC');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo leer las opiniones' });
  }
});

app.post('/api/testimonials', requireAdmin, async (req, res) => {
  try {
    const { name, location, rating, text } = req.body;
    if (!name || !text) return res.status(400).json({ error: 'Faltan datos' });
    const { rows } = await pool.query(
      `INSERT INTO testimonials (name, location, rating, text) VALUES ($1,$2,$3,$4) RETURNING *`,
      [name, location || '', rating || 5, text]
    );
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo guardar la opinión' });
  }
});

app.delete('/api/testimonials/:id', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM testimonials WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo eliminar la opinión' });
  }
});

// ---------- Plan Canje ----------
app.post('/api/canje', async (req, res) => {
  try {
    const { modelo, capacidad, color, bateria, estado, notas, nombre, tel } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO canje_requests (modelo, capacidad, color, bateria, estado, notas, nombre, telefono)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [modelo, capacidad, color || '', bateria || '', estado || '', notas || '', nombre, tel]
    );
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo guardar la solicitud' });
  }
});

app.get('/api/canje', requireAdmin, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM canje_requests ORDER BY created_at DESC');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo leer las solicitudes' });
  }
});

// ---------- Checkout: crea la preferencia de pago en Mercado Pago ----------
app.post('/api/checkout', async (req, res) => {
  try {
    const { productId } = req.body;
    const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [productId]);
    const product = rows[0];
    if (!product) return res.status(404).json({ error: 'Equipo no encontrado' });
    if (product.status !== 'DISPONIBLE') {
      return res.status(400).json({ error: 'Este equipo ya no está disponible' });
    }

    const rate = Number(await getSetting('exchange_rate', '0'));
    if (!rate) return res.status(500).json({ error: 'Falta configurar la cotización del dólar' });
    const amountArs = Math.round(Number(product.price) * rate);

    const preference = new Preference(mpClient);
    const siteUrl = process.env.SITE_URL || `${req.protocol}://${req.get('host')}`;
    const result = await preference.create({
      body: {
        items: [
          {
            title: `${product.model} ${product.capacity}`,
            quantity: 1,
            unit_price: amountArs,
            currency_id: 'ARS',
          },
        ],
        back_urls: {
          success: `${siteUrl}/?pago=exito`,
          failure: `${siteUrl}/?pago=error`,
          pending: `${siteUrl}/?pago=pendiente`,
        },
        auto_return: 'approved',
        external_reference: String(product.id),
        notification_url: `${siteUrl}/api/webhook`,
      },
    });

    await pool.query(
      `INSERT INTO orders (product_id, status, mp_preference_id, amount_ars) VALUES ($1,'pending',$2,$3)`,
      [product.id, result.id, amountArs]
    );

    // Marcamos el equipo como RESERVADO mientras se completa el pago
    await pool.query(`UPDATE products SET status = 'RESERVADO' WHERE id = $1`, [product.id]);

    res.json({ init_point: result.init_point });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'No se pudo iniciar el pago' });
  }
});

// ---------- Webhook: Mercado Pago avisa cuando cambia el estado del pago ----------
app.post('/api/webhook', async (req, res) => {
  try {
    const topic = req.query.type || req.body.type;
    const paymentId = req.query['data.id'] || req.body?.data?.id;
    if (topic === 'payment' && paymentId) {
      const payment = new Payment(mpClient);
      const info = await payment.get({ id: paymentId });
      const productId = info.external_reference;

      if (info.status === 'approved') {
        await pool.query(`UPDATE products SET status = 'VENDIDO' WHERE id = $1`, [productId]);
        await pool.query(
          `UPDATE orders SET status = 'approved', mp_payment_id = $1 WHERE product_id = $2 AND status = 'pending'`,
          [paymentId, productId]
        );
      } else if (info.status === 'rejected') {
        // Liberamos el equipo si el pago fue rechazado
        await pool.query(`UPDATE products SET status = 'DISPONIBLE' WHERE id = $1`, [productId]);
        await pool.query(
          `UPDATE orders SET status = 'rejected', mp_payment_id = $1 WHERE product_id = $2 AND status = 'pending'`,
          [paymentId, productId]
        );
      }
    }
    res.sendStatus(200);
  } catch (e) {
    console.error(e);
    res.sendStatus(500);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Aura Device backend corriendo en el puerto ${PORT}`));
