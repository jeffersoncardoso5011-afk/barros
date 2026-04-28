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
async def seed():
    # Only seed if empty
    cat_count = await db.categories.count_documents({})
    if cat_count > 0:
        return {"success": True, "message": "Já existem dados"}

    categories_data = [
        {"name": "Hortifruti", "icon": "nutrition"},
        {"name": "Padaria", "icon": "cafe"},
        {"name": "Bebidas", "icon": "wine"},
        {"name": "Laticínios", "icon": "egg"},
        {"name": "Carnes", "icon": "restaurant"},
        {"name": "Limpeza", "icon": "sparkles"},
    ]
    cat_ids = {}
    for c in categories_data:
        cat = Category(**c)
        await db.categories.insert_one(cat.dict())
        cat_ids[c["name"]] = cat.id

    products_data = [
        {"name": "Banana Prata (kg)", "price": 5.99, "category": "Hortifruti", "stock": 50, "image": "https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=400", "description": "Banana prata fresquinha, direto do produtor."},
        {"name": "Tomate Italiano (kg)", "price": 7.49, "category": "Hortifruti", "stock": 40, "image": "https://images.unsplash.com/photo-1546470427-e26264be0b0d?w=400", "description": "Tomate italiano selecionado."},
        {"name": "Alface Crespa", "price": 3.50, "category": "Hortifruti", "stock": 30, "image": "https://images.unsplash.com/photo-1622205313162-be1d5712a43f?w=400", "description": "Alface crespa fresca."},
        {"name": "Pão Francês (kg)", "price": 14.90, "category": "Padaria", "stock": 25, "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400", "description": "Pão francês quentinho, feito na hora."},
        {"name": "Pão de Forma Integral", "price": 8.99, "category": "Padaria", "stock": 20, "image": "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=400", "description": "Pão de forma integral 500g."},
        {"name": "Coca-Cola 2L", "price": 9.99, "category": "Bebidas", "stock": 60, "image": "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400", "description": "Refrigerante Coca-Cola 2 litros."},
        {"name": "Suco de Laranja 1L", "price": 7.90, "category": "Bebidas", "stock": 35, "image": "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400", "description": "Suco de laranja natural."},
        {"name": "Leite Integral 1L", "price": 5.49, "category": "Laticínios", "stock": 80, "image": "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400", "description": "Leite integral UHT."},
        {"name": "Queijo Mussarela (kg)", "price": 42.90, "category": "Laticínios", "stock": 15, "image": "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400", "description": "Queijo mussarela fatiado."},
        {"name": "Picanha (kg)", "price": 89.90, "category": "Carnes", "stock": 10, "image": "https://images.unsplash.com/photo-1558030006-450675393462?w=400", "description": "Picanha bovina maturada."},
        {"name": "Frango Inteiro (kg)", "price": 12.90, "category": "Carnes", "stock": 25, "image": "https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=400", "description": "Frango caipira fresco."},
        {"name": "Detergente Ypê 500ml", "price": 2.99, "category": "Limpeza", "stock": 100, "image": "https://images.unsplash.com/photo-1585338447937-7082f8fc763d?w=400", "description": "Detergente neutro."},
    ]
    for p in products_data:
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
            "image": "https://images.unsplash.com/photo-1553799262-a37c45961038?w=800",
        },
        {
            "title": "Entrega Grátis",
            "subtitle": "Em pedidos acima de R$ 100",
            "image": "https://images.unsplash.com/photo-1670684684445-a4504dca0bbc?w=800",
        },
    ]
    for b in banners_data:
        banner = Banner(**b)
        await db.banners.insert_one(banner.dict())

    return {"success": True, "message": "Dados iniciais criados"}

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
    # Auto seed on first run
    count = await db.categories.count_documents({})
    if count == 0:
        logger.info("Seeding initial data...")
        # Directly call seed logic
        from fastapi import Request
        await seed()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
