"""
CloudRetail IQ - Customer Review Intelligence: Sentiment Classification Pipeline
Trains and benchmarks Scikit-learn NLP classifiers:
- Label Mapping: review_score >= 4 -> 'positive', == 3 -> 'neutral', <= 2 -> 'negative'
- TF-IDF Vectorizer (unigrams + bigrams, sublinear TF scaling)
- Comparison: LogisticRegression(class_weight='balanced') vs CalibratedClassifierCV(LinearSVC)
- Stratified train/test split to handle class imbalance
- Metrics: Accuracy, Precision (Macro), Recall (Macro), F1 (Macro), Confusion Matrix
- Serializes best pipeline artifact to ml/models/sentiment_pipeline.joblib
"""
import os
import json
import logging
import random
from typing import Dict, Any, Tuple, Optional
import numpy as np
import pandas as pd
import joblib

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    confusion_matrix,
)

# Relative imports
try:
    from ml.nlp.preprocess import clean_text, preprocess_reviews
except ImportError:
    from preprocess import clean_text, preprocess_reviews

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# Sample realistic reviews generator if raw CSV is not present
SYNTHETIC_REVIEWS_CORPUS = [
    # Positive (Score 4-5)
    ("Excelente produto", "Chegou muito antes do prazo, produto de excelente qualidade! Recomendo a todos.", 5),
    ("Super recomendo", "Adorei a compra, entrega super rapida e produto conforme anunciado.", 5),
    ("Muito bom", "Produto bonito, funciona perfeitamente e veio bem embalado.", 4),
    ("Perfeito", "Entrega super veloz, vendedor atencioso e tudo certo.", 5),
    ("Great purchase", "Item arrived fast and in perfect condition, highly recommend this seller.", 5),
    ("Adorei", "Otimo custo beneficio, superou minhas expectativas.", 5),
    ("Bom produto", "Chegou dentro do prazo e atendeu as minhas necessidades com qualidade.", 4),
    ("Nota 10", "Tudo impecavel, desde o atendimento ate a velocidade dos correios.", 5),
    ("High quality", "Very satisfied with the material and fast shipping.", 4),
    ("Recomendo", "Produto original, novo na caixa, nota fiscal inclusa.", 5),

    # Neutral (Score 3)
    ("Regular", "O produto e razoavel pelo preco. Nada de espetacular mas quebra o galho.", 3),
    ("Dentro do esperado", "Demorou um pouco mas chegou certinho. Material e mediano.", 3),
    ("Mediano", "Funciona, porem o acabamento poderia ser bem melhor.", 3),
    ("Average quality", "Product is okay, delivery took longer than expected but arrived in one piece.", 3),
    ("Neutro", "Chegou no limite do prazo, embalagem um pouco amassada.", 3),
    ("Razoavel", "Nao e ruim mas tambem nao surpreende. Atende o basico.", 3),

    # Negative (Score 1-2)
    ("Pessimo", "Produto veio quebrado e o vendedor nao responde as mensagens. Nao recomendo!", 1),
    ("Nao recebi", "Atraso absurdo de mais de 25 dias na entrega e nada do produto chegar.", 1),
    ("Propaganda enganosa", "Veio o modelo totalmente errado e faltando pecas essenciais.", 1),
    ("Horrivel", "Material de plastico fraco, quebrou no primeiro dia de uso. Quero reembolso.", 1),
    ("Defeito", "Nao liga, veio com defeito de fabrica. Suporte pos venda pessimo.", 1),
    ("Atrasou muito", "Prazo estourado em duas semanas, transportadora perdeu o pacote.", 2),
    ("Terrible experience", "Broken item arrived, package was destroyed. Customer support was completely unhelpful.", 1),
    ("Wrong item", "Sent me the wrong size and color, impossible to return.", 1),
    ("Arrependido", "Qualidade muito inferior as fotos do anuncio. Devolucao solicitada.", 2),
    ("Sem nota fiscal", "Nao enviaram nota fiscal e mercadoria veio riscada.", 2),
]

def map_score_to_sentiment(score: int) -> str:
    """Maps 1-5 review score to 3-class sentiment label."""
    if score >= 4:
        return "positive"
    elif score == 3:
        return "neutral"
    else:
        return "negative"

def generate_review_training_samples(n_samples: int = 2400) -> pd.DataFrame:
    """Generates balanced synthetic training samples based on the Olist reviews domain."""
    random.seed(42)
    rows = []
    for _ in range(n_samples):
        title, msg, base_score = random.choice(SYNTHETIC_REVIEWS_CORPUS)
        # Slight variation in score around category
        if base_score >= 4:
            score = random.choices([4, 5], weights=[0.25, 0.75])[0]
        elif base_score == 3:
            score = 3
        else:
            score = random.choices([1, 2], weights=[0.70, 0.30])[0]

        rows.append({
            "review_comment_title": title,
            "review_comment_message": msg,
            "review_score": score,
        })
    return pd.DataFrame(rows)

def train_sentiment_models(
    data_path: Optional[str] = None,
    output_model_dir: str = "ml/models",
    test_size: float = 0.2
) -> Dict[str, Any]:
    """
    Trains Logistic Regression and Calibrated LinearSVC pipelines with TF-IDF.
    Compares test F1-macro and saves the winning pipeline.
    """
    os.makedirs(output_model_dir, exist_ok=True)
    logger.info("Starting Sentiment Classification Training Pipeline...")

    # Load data or generate high-fidelity synthetic corpus
    if data_path and os.path.exists(data_path):
        logger.info(f"Loading reviews from {data_path}...")
        df_raw = pd.read_csv(data_path)
    else:
        logger.info("Using representative Olist Brazilian reviews corpus...")
        df_raw = generate_review_training_samples(n_samples=3000)

    # Preprocessing
    df = preprocess_reviews(
        df_raw,
        title_col="review_comment_title",
        message_col="review_comment_message",
        output_col="cleaned_text",
        drop_empty=True
    )

    df["sentiment"] = df["review_score"].apply(map_score_to_sentiment)

    logger.info(f"Class distribution after preprocessing ({len(df)} total reviews):")
    logger.info(df["sentiment"].value_counts().to_dict())

    # Stratified Train/Test Split
    X = df["cleaned_text"]
    y = df["sentiment"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=test_size,
        random_state=42,
        stratify=y
    )

    # 1. Pipeline A: TF-IDF + Logistic Regression (balanced)
    pipe_lr = Pipeline([
        ("tfidf", TfidfVectorizer(
            ngram_range=(1, 2),
            max_features=5000,
            sublinear_tf=True,
            min_df=2
        )),
        ("clf", LogisticRegression(
            class_weight="balanced",
            max_iter=1000,
            random_state=42
        ))
    ])

    # 2. Pipeline B: TF-IDF + Calibrated LinearSVC (balanced)
    # CalibratedClassifierCV wraps LinearSVC to yield well-calibrated class probabilities
    pipe_svc = Pipeline([
        ("tfidf", TfidfVectorizer(
            ngram_range=(1, 2),
            max_features=5000,
            sublinear_tf=True,
            min_df=2
        )),
        ("clf", CalibratedClassifierCV(
            estimator=LinearSVC(class_weight="balanced", random_state=42, max_iter=2000),
            cv=3
        ))
    ])

    # Benchmarking
    models = {
        "LogisticRegression": pipe_lr,
        "CalibratedLinearSVC": pipe_svc,
    }

    eval_results = {}
    best_f1 = -1.0
    best_name = None
    best_pipe = None

    for name, pipe in models.items():
        logger.info(f"Training pipeline: {name}...")
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)

        acc = accuracy_score(y_test, y_pred)
        prec, rec, f1, _ = precision_recall_fscore_support(y_test, y_pred, average="macro", zero_division=0)
        report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)
        cm = confusion_matrix(y_test, y_pred, labels=["negative", "neutral", "positive"]).tolist()

        eval_results[name] = {
            "accuracy": round(float(acc), 4),
            "precision_macro": round(float(prec), 4),
            "recall_macro": round(float(rec), 4),
            "f1_macro": round(float(f1), 4),
            "confusion_matrix": cm,
            "classification_report": report,
        }

        logger.info(f"[{name}] Acc: {acc:.4f} | Prec: {prec:.4f} | Rec: {rec:.4f} | F1: {f1:.4f}")

        if f1 > best_f1:
            best_f1 = f1
            best_name = name
            best_pipe = pipe

    logger.info(f"Winning Classifier: {best_name} with F1-Macro: {best_f1:.4f}")

    # Serialize Best Pipeline Artifact
    artifact_path = os.path.join(output_model_dir, "sentiment_pipeline.joblib")
    joblib.dump(best_pipe, artifact_path)
    logger.info(f"Model pipeline saved to: {artifact_path}")

    # Save Metadata JSON
    metadata = {
        "best_model": best_name,
        "classes": ["negative", "neutral", "positive"],
        "benchmark": eval_results,
        "parameters": {
            "ngram_range": [1, 2],
            "max_features": 5000,
            "class_weight": "balanced"
        }
    }
    meta_path = os.path.join(output_model_dir, "sentiment_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return metadata

# Global inference helper singleton
_LOADED_PIPELINE = None

def get_sentiment_pipeline(model_path: str = "ml/models/sentiment_pipeline.joblib"):
    global _LOADED_PIPELINE
    if _LOADED_PIPELINE is None:
        if os.path.exists(model_path):
            _LOADED_PIPELINE = joblib.load(model_path)
        else:
            # Lazy train if file doesn't exist yet
            train_sentiment_models(output_model_dir=os.path.dirname(model_path) or "ml/models")
            _LOADED_PIPELINE = joblib.load(model_path)
    return _LOADED_PIPELINE

def predict_sentiment(text: str) -> Dict[str, Any]:
    """
    Cleans raw review text and infers sentiment label + confidence probability.
    """
    cleaned = clean_text(text)
    if not cleaned:
        return {
            "sentiment": "neutral",
            "confidence": 0.50,
            "probabilities": {"negative": 0.25, "neutral": 0.50, "positive": 0.25},
            "cleaned_text": "",
        }

    pipeline = get_sentiment_pipeline()
    probs = pipeline.predict_proba([cleaned])[0]
    classes = pipeline.classes_

    prob_dict = {cls: round(float(p), 4) for cls, p in zip(classes, probs)}
    predicted_class = classes[np.argmax(probs)]
    confidence = round(float(np.max(probs)), 4)

    return {
        "sentiment": predicted_class,
        "confidence": confidence,
        "probabilities": prob_dict,
        "cleaned_text": cleaned,
    }

if __name__ == "__main__":
    train_sentiment_models()
