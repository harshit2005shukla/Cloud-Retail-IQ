"""
Unit & Integration Tests for NLP Customer Review Intelligence Module
Tests:
- Text preprocessing (accents, stopwords, punctuation, multilingual support)
- Scikit-learn Sentiment classification (positive, neutral, negative)
- NMF complaint topic assignment
- FastAPI /nlp/sentiment, /nlp/topics, /nlp/seller-sentiment endpoints
"""
import pytest
from fastapi.testclient import TestClient
import sys
import os
import pandas as pd

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "ml")))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "api")))

from nlp.preprocess import clean_text, normalize_accents, preprocess_reviews
from nlp.sentiment import predict_sentiment, map_score_to_sentiment
from nlp.topics import assign_complaint_topic, COMPLAINT_TOPIC_DEFINITIONS
from main import app

client = TestClient(app)

def test_normalize_accents():
    text_pt = "ótimo não coração café você útil"
    normalized = normalize_accents(text_pt)
    assert normalized == "otimo nao coracao cafe voce util"

def test_clean_text_portuguese():
    raw = "Excelente produto!! Chegou antes do prazo via https://correios.com.br, recomendo 100%!"
    cleaned = clean_text(raw)
    assert "https" not in cleaned
    assert "correios" not in cleaned or "recomendo" in cleaned
    assert "100" not in cleaned
    assert "!" not in cleaned
    assert "excelente" in cleaned
    assert "produto" in cleaned

def test_clean_text_english():
    raw = "Terrible experience, the item was completely broken on arrival! Don't buy."
    cleaned = clean_text(raw)
    assert "terrible" in cleaned
    assert "broken" in cleaned
    assert "!" not in cleaned

def test_map_score_to_sentiment():
    assert map_score_to_sentiment(5) == "positive"
    assert map_score_to_sentiment(4) == "positive"
    assert map_score_to_sentiment(3) == "neutral"
    assert map_score_to_sentiment(2) == "negative"
    assert map_score_to_sentiment(1) == "negative"

def test_predict_sentiment_positive():
    text = "Excelente qualidade, chegou muito rapido e perfeito! Super recomendo."
    res = predict_sentiment(text)
    assert res["sentiment"] == "positive"
    assert res["confidence"] >= 0.50
    assert "positive" in res["probabilities"]

def test_predict_sentiment_negative():
    text = "Pessimo vendedor, produto veio quebrado e atrasou 20 dias da entrega."
    res = predict_sentiment(text)
    assert res["sentiment"] == "negative"
    assert res["confidence"] >= 0.50
    assert res["probabilities"]["negative"] > res["probabilities"]["positive"]

def test_assign_complaint_topic():
    delay_text = "Atraso absurdo na entrega, correios demorou 15 dias a mais do prazo."
    topic_delay = assign_complaint_topic(delay_text)
    assert topic_delay == "Delivery Delay & Logistics"

    defect_text = "O aparelho veio com defeito e plastico quebrado."
    topic_defect = assign_complaint_topic(defect_text)
    assert topic_defect == "Defective & Low Quality Product"

def test_fastapi_nlp_sentiment_endpoint():
    # Login to obtain JWT
    login_res = client.post("/auth/login", json={"email": "analyst@cloudretail.iq", "password": "Analyst@123456"})
    token = login_res.json()["access_token"]

    response = client.post(
        "/nlp/sentiment",
        headers={"Authorization": f"Bearer {token}"},
        json={"text": "Produto maravilhoso, entrega super veloz!"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["sentiment"] == "positive"
    assert data["confidence"] > 0.50
    assert "probabilities" in data

def test_fastapi_nlp_topics_endpoint():
    login_res = client.post("/auth/login", json={"email": "analyst@cloudretail.iq", "password": "Analyst@123456"})
    token = login_res.json()["access_token"]

    response = client.get(
        "/nlp/topics",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "topics" in data
    assert len(data["topics"]) >= 5
    assert "sentiment_distribution" in data

def test_fastapi_nlp_seller_sentiment_endpoint():
    login_res = client.post("/auth/login", json={"email": "analyst@cloudretail.iq", "password": "Analyst@123456"})
    token = login_res.json()["access_token"]

    response = client.get(
        "/nlp/seller-sentiment/sell_001",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["seller_id"] == "sell_001"
    assert "positive_pct" in data
    assert "negative_pct" in data
    assert "primary_complaint_theme" in data
