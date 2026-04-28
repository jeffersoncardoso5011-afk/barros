# PRD — Mercado Fresco

## Problem
Build a mobile app for a local grocery store (mercado) where customers place orders and an admin panel manages products, categories, stock, banners, orders, and customers in real time.

## Stack
- **Frontend**: React Native (Expo Router) + AsyncStorage for session/cart
- **Backend**: FastAPI + Motor (async MongoDB)
- **DB**: MongoDB (local)

## Features

### Customer (Cliente)
- Simple signup/login by phone + name + address (no password)
- Home with promo banner carousel, search, category chips, product grid
- Product detail with quantity selector
- Cart with +/- quantity, total, clear
- Checkout: delivery vs pickup toggle; payment (Pix / Cartão / On pickup); order summary
- Orders list and order detail with timeline (Recebido → Em preparação → Concluído), polling
- Profile with user info and logout

### Admin (inside app)
- Login via Perfil → "Painel do Administrador" (password: `admin123`)
- KPIs: total orders, pending, products, customers, revenue
- Tabs: Pedidos (advance status/cancel), Produtos (full CRUD), Categorias (CRUD), Banners (CRUD), Clientes (list)

### Backend API (prefix `/api`)
- `POST /auth/signup`, `POST /auth/login-phone`, `POST /admin/login`
- CRUD `/categories`, `/products`, `/banners`
- Orders: `POST /orders`, `GET /orders[?user_id=]`, `GET /orders/{id}`, `PATCH /orders/{id}/status`
- `GET /users`, `GET /admin/stats`
- Auto-seeds on first boot: 6 categories, 12 products, 2 banners

## Notes
- No real payment integration (MVP just records choice).
- No push notifications (polling updates).
- Product images: external URLs (Unsplash) for seed; admin can add any URL.
- Admin password is static in code (`admin123`) — MVP simplification.
