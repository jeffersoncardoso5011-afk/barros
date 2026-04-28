from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

ADMIN_PASSWORD = "admin123"

# ============== Models ==============
def now_iso():
    return datetime.now(timezone.utc).isoformat()

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    address: str
    created_at: str = Field(default_factory=now_iso)

class UserCreate(BaseModel):
    name: str
    phone: str
    address: str

class UserLogin(BaseModel):
    phone: str

class AdminLogin(BaseModel):
    password: str

class Category(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    icon: Optional[str] = None  # emoji or icon name
    created_at: str = Field(default_factory=now_iso)

class CategoryCreate(BaseModel):
    name: str
    icon: Optional[str] = None

class Product(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = ""
    price: float
    category_id: str
    stock: int = 0
    image: Optional[str] = ""  # URL or base64
    created_at: str = Field(default_factory=now_iso)

class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    price: float
    category_id: str
    stock: int = 0
    image: Optional[str] = ""

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category_id: Optional[str] = None
    stock: Optional[int] = None
    image: Optional[str] = None

class Banner(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    subtitle: Optional[str] = ""
    image: str
    created_at: str = Field(default_factory=now_iso)

class BannerCreate(BaseModel):
    title: str
    subtitle: Optional[str] = ""
    image: str

class OrderItem(BaseModel):
    product_id: str
    name: str
    price: float
    quantity: int
    image: Optional[str] = ""

class Order(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    user_phone: str
    user_address: str
    items: List[OrderItem]
    total: float
    delivery_type: str  # "delivery" or "pickup"
    payment_method: str  # "pix", "card", "on_pickup"
    status: str = "received"  # received, preparing, completed
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)

class OrderCreate(BaseModel):
    user_id: str
    items: List[OrderItem]
    delivery_type: str
    payment_method: str

class OrderStatusUpdate(BaseModel):
    status: str

# ============== Helpers ==============
def clean(doc):
    if doc and "_id" in doc:
        doc.pop("_id", None)
    return doc

# ============== Auth ==============
@api_router.post("/auth/signup", response_model=User)
async def signup(payload: UserCreate):
    existing = await db.users.find_one({"phone": payload.phone}, {"_id": 0})
    if existing:
        return User(**existing)
    user = User(**payload.dict())
    await db.users.insert_one(user.dict())
    return user

@api_router.post("/auth/login-phone", response_model=User)
async def login_phone(payload: UserLogin):
    user = await db.users.find_one({"phone": payload.phone}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado. Por favor, cadastre-se.")
    return User(**user)

@api_router.post("/admin/login")
async def admin_login(payload: AdminLogin):
    if payload.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Senha incorreta")
    return {"success": True, "token": "admin-session"}

# ============== Categories ==============
@api_router.get("/categories", response_model=List[Category])
async def list_categories():
    cats = await db.categories.find({}, {"_id": 0}).to_list(500)
    return [Category(**c) for c in cats]

@api_router.post("/categories", response_model=Category)
async def create_category(payload: CategoryCreate):
    cat = Category(**payload.dict())
    await db.categories.insert_one(cat.dict())
    return cat

@api_router.put("/categories/{cat_id}", response_model=Category)
async def update_category(cat_id: str, payload: CategoryCreate):
    await db.categories.update_one({"id": cat_id}, {"$set": payload.dict()})
    doc = await db.categories.find_one({"id": cat_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")
    return Category(**doc)

@api_router.delete("/categories/{cat_id}")
async def delete_category(cat_id: str):
    await db.categories.delete_one({"id": cat_id})
    return {"success": True}

# ============== Products ==============
@api_router.get("/products", response_model=List[Product])
async def list_products(category_id: Optional[str] = None, q: Optional[str] = None):
    query = {}
    if category_id:
        query["category_id"] = category_id
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    prods = await db.products.find(query, {"_id": 0}).to_list(1000)
    return [Product(**p) for p in prods]

@api_router.get("/products/{prod_id}", response_model=Product)
async def get_product(prod_id: str):
    doc = await db.products.find_one({"id": prod_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    return Product(**doc)

@api_router.post("/products", response_model=Product)
async def create_product(payload: ProductCreate):
    prod = Product(**payload.dict())
    await db.products.insert_one(prod.dict())
    return prod

@api_router.put("/products/{prod_id}", response_model=Product)
async def update_product(prod_id: str, payload: ProductUpdate):
    update = {k: v for k, v in payload.dict().items() if v is not None}
    if update:
        await db.products.update_one({"id": prod_id}, {"$set": update})
    doc = await db.products.find_one({"id": prod_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    return Product(**doc)

@api_router.delete("/products/{prod_id}")
async def delete_product(prod_id: str):
    await db.products.delete_one({"id": prod_id})
    return {"success": True}

# ============== Banners ==============
@api_router.get("/banners", response_model=List[Banner])
async def list_banners():
    banners = await db.banners.find({}, {"_id": 0}).to_list(100)
    return [Banner(**b) for b in banners]

@api_router.post("/banners", response_model=Banner)
async def create_banner(payload: BannerCreate):
    b = Banner(**payload.dict())
    await db.banners.insert_one(b.dict())
    return b

@api_router.delete("/banners/{banner_id}")
async def delete_banner(banner_id: str):
    await db.banners.delete_one({"id": banner_id})
    return {"success": True}

# ============== Orders ==============
@api_router.post("/orders", response_model=Order)
async def create_order(payload: OrderCreate):
    user = await db.users.find_one({"id": payload.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    if not payload.items:
        raise HTTPException(status_code=400, detail="Carrinho vazio")
    total = sum(it.price * it.quantity for it in payload.items)
    order = Order(
        user_id=payload.user_id,
        user_name=user["name"],
        user_phone=user["phone"],
        user_address=user["address"],
        items=payload.items,
        total=round(total, 2),
        delivery_type=payload.delivery_type,
        payment_method=payload.payment_method,
    )
    # Decrement stock
    for it in payload.items:
        await db.products.update_one(
            {"id": it.product_id},
            {"$inc": {"stock": -it.quantity}}
        )
    await db.orders.insert_one(order.dict())
    return order

@api_router.get("/orders", response_model=List[Order])
async def list_orders(user_id: Optional[str] = None):
    query = {}
    if user_id:
        query["user_id"] = user_id
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [Order(**o) for o in orders]

@api_router.get("/orders/{order_id}", response_model=Order)
async def get_order(order_id: str):
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return Order(**doc)

@api_router.patch("/orders/{order_id}/status", response_model=Order)
async def update_order_status(order_id: str, payload: OrderStatusUpdate):
    if payload.status not in ["received", "preparing", "completed", "cancelled"]:
        raise HTTPException(status_code=400, detail="Status inválido")
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": payload.status, "updated_at": now_iso()}}
    )
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return Order(**doc)

# ============== Users (admin) ==============
@api_router.get("/users", response_model=List[User])
async def list_users():
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    return [User(**u) for u in users]

# ============== Stats (admin) ==============
@api_router.get("/admin/stats")
async def admin_stats():
    total_orders = await db.orders.count_documents({})
    pending = await db.orders.count_documents({"status": {"$in": ["received", "preparing"]}})
    total_products = await db.products.count_documents({})
    total_users = await db.users.count_documents({})
    # revenue of completed
    revenue = 0.0
    async for o in db.orders.find({"status": "completed"}, {"_id": 0, "total": 1}):
        revenue += o.get("total", 0)
    return {
        "total_orders": total_orders,
        "pending_orders": pending,
        "total_products": total_products,
        "total_users": total_users,
        "revenue": round(revenue, 2),
    }

# ============== Seed ==============
@api_router.post("/seed")
async def seed(force: bool = False):
    cat_count = await db.categories.count_documents({})
    prod_count = await db.products.count_documents({})
    if cat_count > 0 and prod_count >= 40 and not force:
        return {"success": True, "message": "Já existem dados suficientes"}

    if force:
        await db.categories.delete_many({})
        await db.products.delete_many({})
        await db.banners.delete_many({})

    categories_data = [
        {"name": "Hortifruti", "icon": "nutrition"},
        {"name": "Padaria", "icon": "cafe"},
        {"name": "Bebidas", "icon": "wine"},
        {"name": "Laticínios", "icon": "egg"},
        {"name": "Carnes", "icon": "restaurant"},
        {"name": "Limpeza", "icon": "sparkles"},
    ]
    cat_ids = {}
    existing_cats = await db.categories.find({}, {"_id": 0}).to_list(100)
    existing_names = {c["name"]: c["id"] for c in existing_cats}
    for c in categories_data:
        if c["name"] in existing_names:
            cat_ids[c["name"]] = existing_names[c["name"]]
        else:
            cat = Category(**c)
            await db.categories.insert_one(cat.dict())
            cat_ids[c["name"]] = cat.id

    products_data = [
        # Hortifruti (10)
        {"name": "Banana Prata (kg)", "price": 5.99, "category": "Hortifruti", "stock": 50, "image": "https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=400", "description": "Banana prata fresquinha."},
        {"name": "Tomate Italiano (kg)", "price": 7.49, "category": "Hortifruti", "stock": 40, "image": "https://images.unsplash.com/photo-1546470427-e26264be0b0d?w=400", "description": "Tomate italiano selecionado."},
        {"name": "Alface Crespa", "price": 3.50, "category": "Hortifruti", "stock": 30, "image": "https://images.unsplash.com/photo-1622205313162-be1d5712a43f?w=400", "description": "Alface crespa fresca."},
        {"name": "Maçã Gala (kg)", "price": 8.90, "category": "Hortifruti", "stock": 45, "image": "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=400", "description": "Maçã gala doce e crocante."},
        {"name": "Cenoura (kg)", "price": 4.49, "category": "Hortifruti", "stock": 35, "image": "https://images.unsplash.com/photo-1582515073490-39981397c445?w=400", "description": "Cenoura nacional."},
        {"name": "Batata Inglesa (kg)", "price": 6.99, "category": "Hortifruti", "stock": 60, "image": "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400", "description": "Batata lavada tipo especial."},
        {"name": "Cebola (kg)", "price": 5.49, "category": "Hortifruti", "stock": 40, "image": "https://images.unsplash.com/photo-1620574387735-3624d75b2dbc?w=400", "description": "Cebola branca selecionada."},
        {"name": "Laranja Pera (kg)", "price": 4.99, "category": "Hortifruti", "stock": 50, "image": "https://images.unsplash.com/photo-1557800636-894a64c1696f?w=400", "description": "Laranja pera rio para suco."},
        {"name": "Mamão Papaya", "price": 6.49, "category": "Hortifruti", "stock": 25, "image": "https://images.unsplash.com/photo-1623073284788-0d846f75e329?w=400", "description": "Mamão papaya maduro."},
        {"name": "Abacaxi Pérola", "price": 7.90, "category": "Hortifruti", "stock": 20, "image": "https://images.unsplash.com/photo-1589820296156-2454bb8a6ad1?w=400", "description": "Abacaxi pérola doce."},

        # Padaria (6)
        {"name": "Pão Francês (kg)", "price": 14.90, "category": "Padaria", "stock": 25, "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400", "description": "Pão francês quentinho."},
        {"name": "Pão de Forma Integral", "price": 8.99, "category": "Padaria", "stock": 20, "image": "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=400", "description": "Pão de forma integral 500g."},
        {"name": "Bolo de Laranja", "price": 18.50, "category": "Padaria", "stock": 12, "image": "https://images.unsplash.com/photo-1519869325930-281384150729?w=400", "description": "Bolo caseiro de laranja."},
        {"name": "Croissant", "price": 5.90, "category": "Padaria", "stock": 30, "image": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400", "description": "Croissant amanteigado."},
        {"name": "Pão de Queijo (500g)", "price": 12.90, "category": "Padaria", "stock": 40, "image": "https://images.unsplash.com/photo-1586444248890-2d0c5b6e8b3a?w=400", "description": "Pão de queijo mineiro."},
        {"name": "Rosca Doce", "price": 9.90, "category": "Padaria", "stock": 15, "image": "https://images.unsplash.com/photo-1600189261867-30e5ffe7b8da?w=400", "description": "Rosca doce com coco."},

        # Bebidas (7)
        {"name": "Coca-Cola 2L", "price": 9.99, "category": "Bebidas", "stock": 60, "image": "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400", "description": "Refrigerante Coca-Cola 2L."},
        {"name": "Suco de Laranja 1L", "price": 7.90, "category": "Bebidas", "stock": 35, "image": "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400", "description": "Suco de laranja natural."},
        {"name": "Água Mineral 1,5L", "price": 3.49, "category": "Bebidas", "stock": 120, "image": "https://images.unsplash.com/photo-1550505095-81378a674395?w=400", "description": "Água mineral sem gás."},
        {"name": "Cerveja Heineken Lata", "price": 5.99, "category": "Bebidas", "stock": 80, "image": "https://images.unsplash.com/photo-1608270586620-248524c67de9?w=400", "description": "Cerveja Heineken 350ml."},
        {"name": "Guaraná Antarctica 2L", "price": 8.49, "category": "Bebidas", "stock": 50, "image": "https://images.unsplash.com/photo-1624552184280-9e9631bbeee9?w=400", "description": "Guaraná Antarctica 2L."},
        {"name": "Café Pilão 500g", "price": 18.90, "category": "Bebidas", "stock": 40, "image": "https://images.unsplash.com/photo-1511920170033-f8396924c348?w=400", "description": "Café torrado e moído."},
        {"name": "Chá Mate Leão", "price": 4.49, "category": "Bebidas", "stock": 30, "image": "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?w=400", "description": "Chá mate natural 1,5L."},

        # Laticínios (6)
        {"name": "Leite Integral 1L", "price": 5.49, "category": "Laticínios", "stock": 80, "image": "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400", "description": "Leite integral UHT."},
        {"name": "Queijo Mussarela (kg)", "price": 42.90, "category": "Laticínios", "stock": 15, "image": "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400", "description": "Queijo mussarela fatiado."},
        {"name": "Iogurte Natural 170g", "price": 3.99, "category": "Laticínios", "stock": 50, "image": "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400", "description": "Iogurte natural integral."},
        {"name": "Manteiga 200g", "price": 14.90, "category": "Laticínios", "stock": 25, "image": "https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400", "description": "Manteiga com sal."},
        {"name": "Queijo Prato (kg)", "price": 38.90, "category": "Laticínios", "stock": 18, "image": "https://images.unsplash.com/photo-1452195100486-9cc805987862?w=400", "description": "Queijo prato fatiado."},
        {"name": "Requeijão Cremoso 220g", "price": 8.49, "category": "Laticínios", "stock": 40, "image": "https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=400", "description": "Requeijão cremoso tradicional."},

        # Carnes (6)
        {"name": "Picanha (kg)", "price": 89.90, "category": "Carnes", "stock": 10, "image": "https://images.unsplash.com/photo-1558030006-450675393462?w=400", "description": "Picanha bovina maturada."},
        {"name": "Frango Inteiro (kg)", "price": 12.90, "category": "Carnes", "stock": 25, "image": "https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=400", "description": "Frango caipira fresco."},
        {"name": "Linguiça Toscana (kg)", "price": 28.90, "category": "Carnes", "stock": 20, "image": "https://images.unsplash.com/photo-1601564921647-b446839a013f?w=400", "description": "Linguiça toscana artesanal."},
        {"name": "Costela Suína (kg)", "price": 24.90, "category": "Carnes", "stock": 15, "image": "https://images.unsplash.com/photo-1544025162-d76694265947?w=400", "description": "Costela suína para churrasco."},
        {"name": "Filé Mignon (kg)", "price": 79.90, "category": "Carnes", "stock": 8, "image": "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=400", "description": "Filé mignon maturado."},
        {"name": "Peito de Frango (kg)", "price": 18.90, "category": "Carnes", "stock": 30, "image": "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400", "description": "Peito de frango sem osso."},

        # Limpeza (5)
        {"name": "Detergente Ypê 500ml", "price": 2.99, "category": "Limpeza", "stock": 100, "image": "https://images.unsplash.com/photo-1585338447937-7082f8fc763d?w=400", "description": "Detergente neutro."},
        {"name": "Sabão em Pó Omo 1kg", "price": 19.90, "category": "Limpeza", "stock": 40, "image": "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400", "description": "Sabão em pó multi-ação."},
        {"name": "Amaciante Comfort 1L", "price": 12.90, "category": "Limpeza", "stock": 35, "image": "https://images.unsplash.com/photo-1563453392212-326f5e854473?w=400", "description": "Amaciante concentrado."},
        {"name": "Álcool 70% 1L", "price": 8.49, "category": "Limpeza", "stock": 60, "image": "https://images.unsplash.com/photo-1584483720412-ce931f4aefa8?w=400", "description": "Álcool 70% para higienização."},
        {"name": "Papel Higiênico 12un", "price": 24.90, "category": "Limpeza", "stock": 50, "image": "https://images.unsplash.com/photo-1584556812952-905ffd0c611a?w=400", "description": "Papel higiênico folha dupla."},
    ]
    for p in products_data:
        # idempotent: skip if product with same name exists
        existing = await db.products.find_one({"name": p["name"]}, {"_id": 0})
        if existing:
            continue
        prod = Product(
            name=p["name"],
            description=p["description"],
            price=p["price"],
            category_id=cat_ids[p["category"]],
            stock=p["stock"],
            image=p["image"],
        )
        await db.products.insert_one(prod.dict())

    banners_data = [
        {
            "title": "Ofertas da Semana",
            "subtitle": "Até 30% OFF em hortifruti",
            "image": "https://images.unsplash.com/photo-1553799262-a37c45961038?w=1200",
        },
        {
            "title": "Entrega Grátis",
            "subtitle": "Em pedidos acima de R$ 100",
            "image": "https://images.unsplash.com/photo-1670684684445-a4504dca0bbc?w=1200",
        },
    ]
    existing_banner_count = await db.banners.count_documents({})
    if existing_banner_count == 0:
        for b in banners_data:
            banner = Banner(**b)
            await db.banners.insert_one(banner.dict())

    return {"success": True, "message": "Seed concluído"}

@api_router.get("/")
async def root():
    return {"message": "Mercado API online"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def on_startup():
    # Auto seed / ensure full catalog (idempotent)
    prod_count = await db.products.count_documents({})
    if prod_count < 40:
        logger.info("Seeding catalog up to 40 products...")
        await seed()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
