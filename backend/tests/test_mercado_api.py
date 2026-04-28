"""Mercado backend API tests covering all flows in the review request."""
import os
import time
import requests
import pytest

# Use frontend public URL for testing (what end-user sees)
BASE_URL = "https://shop-order-manager-2.preview.emergentagent.com"
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ============== Health / Seed data ==============
class TestSeedData:
    def test_root(self, client):
        r = client.get(f"{API}/")
        assert r.status_code == 200
        assert "Mercado" in r.json().get("message", "")

    def test_categories_seeded(self, client):
        r = client.get(f"{API}/categories")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 6
        names = {c["name"] for c in data}
        assert {"Hortifruti", "Padaria", "Bebidas", "Laticínios", "Carnes", "Limpeza"}.issubset(names)

    def test_products_seeded(self, client):
        r = client.get(f"{API}/products")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 12
        # validate fields
        p = data[0]
        for k in ("id", "name", "price", "category_id", "stock"):
            assert k in p

    def test_banners_seeded(self, client):
        r = client.get(f"{API}/banners")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 2


# ============== Auth ==============
class TestAuth:
    def test_signup_creates_user(self, client):
        phone = f"11999{int(time.time()) % 100000}"
        payload = {"name": "TEST_User", "phone": phone, "address": "Rua TEST 1"}
        r = client.post(f"{API}/auth/signup", json=payload)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["name"] == "TEST_User"
        assert body["phone"] == phone
        assert "id" in body
        # idempotent: signup again with same phone returns same user
        r2 = client.post(f"{API}/auth/signup", json=payload)
        assert r2.status_code == 200
        assert r2.json()["id"] == body["id"]

    def test_login_phone_existing(self, client):
        # Use sample user from credentials, ensure exists
        payload = {"name": "Teste", "phone": "11999990000", "address": "Rua Teste 123"}
        client.post(f"{API}/auth/signup", json=payload)
        r = client.post(f"{API}/auth/login-phone", json={"phone": "11999990000"})
        assert r.status_code == 200
        assert r.json()["phone"] == "11999990000"

    def test_login_phone_not_found(self, client):
        r = client.post(f"{API}/auth/login-phone", json={"phone": "00000000000_NONEXISTENT"})
        assert r.status_code == 404

    def test_admin_login_success(self, client):
        r = client.post(f"{API}/admin/login", json={"password": "admin123"})
        assert r.status_code == 200
        assert r.json().get("success") is True

    def test_admin_login_wrong(self, client):
        r = client.post(f"{API}/admin/login", json={"password": "wrong"})
        assert r.status_code == 401


# ============== Product CRUD ==============
class TestProductCRUD:
    def test_full_crud(self, client):
        cats = client.get(f"{API}/categories").json()
        cat_id = cats[0]["id"]
        # CREATE
        payload = {"name": "TEST_Produto", "price": 10.5, "category_id": cat_id, "stock": 5, "image": "https://x.test/img.png", "description": "TEST desc"}
        r = client.post(f"{API}/products", json=payload)
        assert r.status_code == 200, r.text
        pid = r.json()["id"]
        # READ (verify persistence)
        r = client.get(f"{API}/products/{pid}")
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_Produto"
        # UPDATE
        r = client.put(f"{API}/products/{pid}", json={"price": 12.0, "stock": 8})
        assert r.status_code == 200
        assert r.json()["price"] == 12.0
        assert r.json()["stock"] == 8
        # DELETE
        r = client.delete(f"{API}/products/{pid}")
        assert r.status_code == 200
        # Verify deletion
        r = client.get(f"{API}/products/{pid}")
        assert r.status_code == 404

    def test_filter_products(self, client):
        cats = client.get(f"{API}/categories").json()
        cat = next(c for c in cats if c["name"] == "Hortifruti")
        r = client.get(f"{API}/products", params={"category_id": cat["id"]})
        assert r.status_code == 200
        assert all(p["category_id"] == cat["id"] for p in r.json())
        # search by query
        r = client.get(f"{API}/products", params={"q": "banana"})
        assert r.status_code == 200
        assert any("Banana" in p["name"] for p in r.json())


# ============== Category CRUD ==============
class TestCategoryCRUD:
    def test_full_crud(self, client):
        r = client.post(f"{API}/categories", json={"name": "TEST_Cat", "icon": "star"})
        assert r.status_code == 200
        cid = r.json()["id"]
        r = client.put(f"{API}/categories/{cid}", json={"name": "TEST_Cat2", "icon": "star"})
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_Cat2"
        r = client.delete(f"{API}/categories/{cid}")
        assert r.status_code == 200
        # confirm gone
        cats = client.get(f"{API}/categories").json()
        assert not any(c["id"] == cid for c in cats)


# ============== Banner CRUD ==============
class TestBannerCRUD:
    def test_full_crud(self, client):
        r = client.post(f"{API}/banners", json={"title": "TEST_B", "subtitle": "sub", "image": "https://x/y.png"})
        assert r.status_code == 200
        bid = r.json()["id"]
        r = client.delete(f"{API}/banners/{bid}")
        assert r.status_code == 200
        banners = client.get(f"{API}/banners").json()
        assert not any(b["id"] == bid for b in banners)


# ============== Orders ==============
class TestOrders:
    @pytest.fixture(scope="class")
    def setup_ctx(self, client):
        # ensure user
        phone = "11999990000"
        client.post(f"{API}/auth/signup", json={"name": "Teste", "phone": phone, "address": "Rua Teste 123"})
        user = client.post(f"{API}/auth/login-phone", json={"phone": phone}).json()
        # create a fresh product to control stock
        cats = client.get(f"{API}/categories").json()
        cid = cats[0]["id"]
        prod = client.post(f"{API}/products", json={"name": "TEST_OrdProd", "price": 5.0, "category_id": cid, "stock": 10}).json()
        return {"user": user, "product": prod}

    def test_create_order_decrements_stock_and_computes_total(self, client, setup_ctx):
        user = setup_ctx["user"]
        prod = setup_ctx["product"]
        items = [{
            "product_id": prod["id"], "name": prod["name"],
            "price": 999.0,  # client-provided price - server still computes from items
            "quantity": 3, "image": ""
        }]
        r = client.post(f"{API}/orders", json={
            "user_id": user["id"], "items": items,
            "delivery_type": "delivery", "payment_method": "pix"
        })
        assert r.status_code == 200, r.text
        order = r.json()
        # Total computed server-side from items
        assert order["total"] == round(999.0 * 3, 2)
        assert order["status"] == "received"
        assert order["user_name"] == user["name"]
        # stock decremented
        p = client.get(f"{API}/products/{prod['id']}").json()
        assert p["stock"] == 10 - 3
        setup_ctx["order_id"] = order["id"]

    def test_list_orders_filter_by_user(self, client, setup_ctx):
        user = setup_ctx["user"]
        r = client.get(f"{API}/orders", params={"user_id": user["id"]})
        assert r.status_code == 200
        data = r.json()
        assert len(data) >= 1
        assert all(o["user_id"] == user["id"] for o in data)

    def test_status_progression(self, client, setup_ctx):
        oid = setup_ctx.get("order_id")
        assert oid
        for status in ["preparing", "completed"]:
            r = client.patch(f"{API}/orders/{oid}/status", json={"status": status})
            assert r.status_code == 200
            assert r.json()["status"] == status

    def test_invalid_status_rejected(self, client, setup_ctx):
        oid = setup_ctx.get("order_id")
        r = client.patch(f"{API}/orders/{oid}/status", json={"status": "bogus"})
        assert r.status_code == 400

    def test_create_order_empty_cart(self, client, setup_ctx):
        user = setup_ctx["user"]
        r = client.post(f"{API}/orders", json={
            "user_id": user["id"], "items": [],
            "delivery_type": "pickup", "payment_method": "card"
        })
        assert r.status_code == 400

    def test_create_order_unknown_user(self, client):
        r = client.post(f"{API}/orders", json={
            "user_id": "nonexistent-uuid", "items": [{"product_id": "x", "name": "y", "price": 1.0, "quantity": 1}],
            "delivery_type": "pickup", "payment_method": "pix"
        })
        assert r.status_code == 404

    def test_cleanup(self, client, setup_ctx):
        # delete the test product
        client.delete(f"{API}/products/{setup_ctx['product']['id']}")


# ============== Stats ==============
class TestStats:
    def test_admin_stats(self, client):
        r = client.get(f"{API}/admin/stats")
        assert r.status_code == 200
        data = r.json()
        for k in ("total_orders", "pending_orders", "total_products", "total_users", "revenue"):
            assert k in data
        assert isinstance(data["total_orders"], int)
        assert isinstance(data["revenue"], (int, float))


class TestUsers:
    def test_list_users(self, client):
        r = client.get(f"{API}/users")
        assert r.status_code == 200
        assert isinstance(r.json(), list)
