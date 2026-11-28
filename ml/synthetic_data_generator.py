"""
CloudRetail IQ - Synthetic Olist Dataset Generator
Generates realistic Brazilian e-commerce data matching the exact Olist schema:
- orders, order_items, customers, products, payments, reviews, sellers
Includes realistic seasonality, Black Friday spikes, price distributions, and customer behavior.
"""
import os
import uuid
import random
from datetime import datetime, timedelta
import pandas as pd
import numpy as np

# Set fixed seed for reproducibility
np.random.seed(42)
random.seed(42)

BRAZILIAN_CITIES = [
    ("sao paulo", "SP"),
    ("rio de janeiro", "RJ"),
    ("belo horizonte", "MG"),
    ("brasilia", "DF"),
    ("curitiba", "PR"),
    ("porto alegre", "RS"),
    ("salvador", "BA"),
    ("recife", "PE"),
    ("campinas", "SP"),
    ("fortaleza", "CE"),
    ("goiania", "GO"),
    ("florianopolis", "SC"),
]

PRODUCT_CATEGORIES = [
    ("beleza_saude", 120.0, 45.0),
    ("informatica_acessorios", 240.0, 110.0),
    ("cama_mesa_banho", 85.0, 30.0),
    ("relogios_presentes", 320.0, 140.0),
    ("utilidades_domesticas", 95.0, 35.0),
    ("esporte_lazer", 150.0, 60.0),
    ("moveis_decoracao", 210.0, 90.0),
    ("telefonia", 180.0, 75.0),
    ("automotivo", 160.0, 70.0),
    ("brinquedos", 75.0, 25.0),
]

PAYMENT_TYPES = ["credit_card", "boleto", "voucher", "debit_card"]
PAYMENT_WEIGHTS = [0.74, 0.19, 0.05, 0.02]

def generate_olist_synthetic_data(
    num_customers: int = 1500,
    num_products: int = 300,
    num_sellers: int = 100,
    num_orders: int = 3500,
    output_dir: str = "ml/data",
):
    """Generates all 7 relational tables matching Olist schema."""
    os.makedirs(output_dir, exist_ok=True)
    print(f"Generating synthetic Olist dataset in {output_dir}...")

    # 1. Customers
    customers = []
    customer_ids = []
    for i in range(num_customers):
        c_id = f"cust_{uuid.uuid4().hex[:12]}"
        u_id = f"u_{uuid.uuid4().hex[:12]}"
        city, state = random.choice(BRAZILIAN_CITIES)
        zip_prefix = f"{random.randint(10000, 99999)}"
        customers.append({
            "customer_id": c_id,
            "customer_unique_id": u_id,
            "customer_zip_code_prefix": zip_prefix,
            "customer_city": city,
            "customer_state": state,
        })
        customer_ids.append(c_id)
    df_customers = pd.DataFrame(customers)
    df_customers.to_csv(f"{output_dir}/customers.csv", index=False)
    print(f"Generated {len(df_customers)} customers.")

    # 2. Products
    products = []
    product_ids = []
    for i in range(num_products):
        p_id = f"prod_{uuid.uuid4().hex[:12]}"
        cat_name, base_p, std_p = random.choice(PRODUCT_CATEGORIES)
        weight = random.randint(200, 8000)
        length = random.randint(15, 60)
        height = random.randint(10, 45)
        width = random.randint(10, 45)
        products.append({
            "product_id": p_id,
            "product_category_name": cat_name,
            "product_name_lenght": random.randint(30, 60),
            "product_description_lenght": random.randint(150, 1500),
            "product_photos_qty": random.randint(1, 6),
            "product_weight_g": weight,
            "product_length_cm": length,
            "product_height_cm": height,
            "product_width_cm": width,
            "base_price": max(15.0, round(random.gauss(base_p, std_p), 2)),
        })
        product_ids.append(p_id)
    df_products = pd.DataFrame(products)
    df_products.to_csv(f"{output_dir}/products.csv", index=False)
    print(f"Generated {len(df_products)} products.")

    # 3. Sellers
    sellers = []
    seller_ids = []
    for i in range(num_sellers):
        s_id = f"sell_{uuid.uuid4().hex[:12]}"
        city, state = random.choice(BRAZILIAN_CITIES)
        zip_prefix = f"{random.randint(10000, 99999)}"
        sellers.append({
            "seller_id": s_id,
            "seller_zip_code_prefix": zip_prefix,
            "seller_city": city,
            "seller_state": state,
        })
        seller_ids.append(s_id)
    df_sellers = pd.DataFrame(sellers)
    df_sellers.to_csv(f"{output_dir}/sellers.csv", index=False)
    print(f"Generated {len(df_sellers)} sellers.")

    # 4. Orders, Items, Payments, Reviews
    orders = []
    order_items = []
    payments = []
    reviews = []

    start_date = datetime(2023, 1, 1)
    end_date = datetime(2024, 2, 28)
    date_delta_days = (end_date - start_date).days

    for _ in range(num_orders):
        order_id = f"ord_{uuid.uuid4().hex[:14]}"
        customer_id = random.choice(customer_ids)
        
        # Weighted random date with Black Friday & Christmas peaks
        day_offset = random.randint(0, date_delta_days)
        purchase_time = start_date + timedelta(days=day_offset, seconds=random.randint(0, 86399))
        
        # Boost order count around November (Black Friday)
        if purchase_time.month == 11 and random.random() < 0.35:
            purchase_time = datetime(2023, 11, random.randint(20, 27), random.randint(8, 22), random.randint(0, 59))

        status = random.choices(["delivered", "shipped", "canceled"], weights=[0.96, 0.03, 0.01])[0]
        lead_time_days = random.randint(4, 21)
        delivered_date = purchase_time + timedelta(days=lead_time_days)
        estimated_date = purchase_time + timedelta(days=lead_time_days + random.randint(-3, 6))

        orders.append({
            "order_id": order_id,
            "customer_id": customer_id,
            "order_status": status,
            "order_purchase_timestamp": purchase_time.strftime("%Y-%m-%d %H:%M:%S"),
            "order_approved_at": (purchase_time + timedelta(minutes=random.randint(5, 120))).strftime("%Y-%m-%d %H:%M:%S"),
            "order_delivered_carrier_date": (purchase_time + timedelta(days=random.randint(1, 3))).strftime("%Y-%m-%d %H:%M:%S"),
            "order_delivered_customer_date": delivered_date.strftime("%Y-%m-%d %H:%M:%S") if status == "delivered" else None,
            "order_estimated_delivery_date": estimated_date.strftime("%Y-%m-%d %H:%M:%S"),
        })

        # Generate items for this order (1 to 4 items)
        num_items = random.choices([1, 2, 3, 4], weights=[0.75, 0.18, 0.05, 0.02])[0]
        order_total_value = 0.0

        for item_idx in range(1, num_items + 1):
            prod_meta = df_products.sample(1).iloc[0]
            seller_id = random.choice(seller_ids)
            price = round(float(prod_meta["base_price"]) * random.uniform(0.9, 1.1), 2)
            freight = round(random.uniform(12.0, 38.0), 2)
            order_total_value += (price + freight)

            order_items.append({
                "order_id": order_id,
                "order_item_id": item_idx,
                "product_id": prod_meta["product_id"],
                "seller_id": seller_id,
                "shipping_limit_date": (purchase_time + timedelta(days=7)).strftime("%Y-%m-%d %H:%M:%S"),
                "price": price,
                "freight_value": freight,
            })

        # Payment for order
        pay_type = random.choices(PAYMENT_TYPES, weights=PAYMENT_WEIGHTS)[0]
        installments = random.randint(1, 10) if pay_type == "credit_card" else 1
        payments.append({
            "order_id": order_id,
            "payment_sequential": 1,
            "payment_type": pay_type,
            "payment_installments": installments,
            "payment_value": round(order_total_value, 2),
        })

        # Review score
        if status == "delivered":
            delay = (delivered_date - estimated_date).days
            if delay > 0:
                review_score = random.choices([1, 2, 3, 4, 5], weights=[0.45, 0.25, 0.15, 0.10, 0.05])[0]
            else:
                review_score = random.choices([1, 2, 3, 4, 5], weights=[0.02, 0.03, 0.08, 0.22, 0.65])[0]

            reviews.append({
                "review_id": f"rev_{uuid.uuid4().hex[:12]}",
                "order_id": order_id,
                "review_score": review_score,
                "review_comment_title": "Ótimo produto" if review_score >= 4 else "Demorou a entrega",
                "review_comment_message": "Entrega pontual e excelente qualidade." if review_score >= 4 else "Produto chegou com atraso.",
                "review_creation_date": (delivered_date + timedelta(days=1)).strftime("%Y-%m-%d %H:%M:%S"),
                "review_answer_timestamp": (delivered_date + timedelta(days=2)).strftime("%Y-%m-%d %H:%M:%S"),
            })

    df_orders = pd.DataFrame(orders)
    df_order_items = pd.DataFrame(order_items)
    df_payments = pd.DataFrame(payments)
    df_reviews = pd.DataFrame(reviews)

    df_orders.to_csv(f"{output_dir}/orders.csv", index=False)
    df_order_items.to_csv(f"{output_dir}/order_items.csv", index=False)
    df_payments.to_csv(f"{output_dir}/payments.csv", index=False)
    df_reviews.to_csv(f"{output_dir}/reviews.csv", index=False)

    print(f"Dataset successfully created in {output_dir}:")
    print(f" - Orders: {len(df_orders)}")
    print(f" - Order Items: {len(df_order_items)}")
    print(f" - Payments: {len(df_payments)}")
    print(f" - Reviews: {len(df_reviews)}")
    return output_dir

if __name__ == "__main__":
    generate_olist_synthetic_data()
