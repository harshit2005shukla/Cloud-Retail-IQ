"""
CloudRetail IQ - Customer Review Intelligence: Text Preprocessing Module
Handles multilingual text normalization (Portuguese & English):
- Lowercasing, URL/email removal, punctuation/number stripping
- Unicode accent normalization (e.g., 'ótimo' -> 'otimo')
- Stopword removal (NLTK Portuguese + English)
- Optional Portuguese RSLP / Snowball stemming
- Null handling and empty string filtering
"""
import re
import unicodedata
from typing import List, Optional, Union
import pandas as pd

# Safe stopword loading with embedded high-frequency fallback
try:
    import nltk
    from nltk.corpus import stopwords
    try:
        pt_stops = set(stopwords.words("portuguese"))
        en_stops = set(stopwords.words("english"))
    except LookupError:
        nltk.download("stopwords", quiet=True)
        pt_stops = set(stopwords.words("portuguese"))
        en_stops = set(stopwords.words("english"))
except Exception:
    pt_stops = {
        "a", "o", "os", "as", "um", "uma", "uns", "umas", "de", "do", "da", "dos", "das",
        "em", "no", "na", "nos", "nas", "por", "para", "com", "sem", "e", "ou", "mas",
        "que", "se", "ele", "ela", "eles", "elas", "eu", "voce", "meu", "minha", "seu", "sua",
        "este", "esta", "esse", "essa", "aquele", "aquela", "foi", "era", "ser", "ter", "ha"
    }
    en_stops = {
        "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "with",
        "about", "against", "between", "into", "through", "during", "before", "after",
        "above", "below", "from", "up", "down", "is", "are", "was", "were", "be", "been",
        "i", "you", "he", "she", "it", "we", "they", "this", "that", "my", "your"
    }

ALL_STOPWORDS = pt_stops.union(en_stops)

# Regex patterns
URL_PATTERN = re.compile(r"https?://\S+|www\.\S+|[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
NON_ALPHA_PATTERN = re.compile(r"[^a-zA-Z\s]")
WHITESPACE_PATTERN = re.compile(r"\s+")

def normalize_accents(text: str) -> str:
    """Strips diacritics and accents (e.g. 'não' -> 'nao', 'ótimo' -> 'otimo')."""
    return "".join(
        c for c in unicodedata.normalize("NFKD", text)
        if not unicodedata.combining(c)
    )

def clean_text(
    text: Optional[str],
    remove_stopwords: bool = True,
    stem: bool = False,
    min_word_len: int = 2
) -> str:
    """
    Cleans and standardizes raw text:
    1. Lowercase
    2. Remove URLs, emails
    3. Normalize accents
    4. Remove punctuation & digits
    5. Remove stopwords
    6. Optional stemming
    7. Normalize whitespace
    """
    if text is None or not isinstance(text, str):
        return ""

    # 1. Lowercase
    text = text.lower().strip()
    if not text:
        return ""

    # 2. Strip URLs & emails
    text = URL_PATTERN.sub(" ", text)

    # 3. Normalize accents
    text = normalize_accents(text)

    # 4. Remove numbers and punctuation (keep letters and spaces)
    text = NON_ALPHA_PATTERN.sub(" ", text)

    # 5. Tokenize
    tokens = text.split()

    # 6. Stopwords & short tokens
    if remove_stopwords:
        tokens = [t for t in tokens if t not in ALL_STOPWORDS and len(t) >= min_word_len]
    else:
        tokens = [t for t in tokens if len(t) >= min_word_len]

    # 7. Optional Stemming
    if stem and tokens:
        try:
            from nltk.stem.rslp import RSLPStemmer
            stemmer = RSLPStemmer()
            tokens = [stemmer.stem(t) for t in tokens]
        except Exception:
            pass

    return " ".join(tokens)

def combine_review_fields(
    title: Optional[str],
    message: Optional[str]
) -> str:
    """Merges title and message into a single coherent text block."""
    t = str(title).strip() if pd.notnull(title) else ""
    m = str(message).strip() if pd.notnull(message) else ""
    if t and m:
        return f"{t}. {m}"
    return t or m

def preprocess_reviews(
    df: pd.DataFrame,
    title_col: str = "review_comment_title",
    message_col: str = "review_comment_message",
    output_col: str = "cleaned_text",
    stem: bool = False,
    drop_empty: bool = True
) -> pd.DataFrame:
    """
    Processes customer review dataframe:
    - Combines review title and message
    - Applies clean_text pipeline
    - Drops or flags empty reviews
    """
    df = df.copy()

    # Ensure columns exist
    if title_col not in df.columns:
        df[title_col] = ""
    if message_col not in df.columns:
        df[message_col] = ""

    # Combine review text fields
    df["raw_full_text"] = [
        combine_review_fields(t, m)
        for t, m in zip(df[title_col], df[message_col])
    ]

    # Apply text cleaning
    df[output_col] = df["raw_full_text"].apply(lambda s: clean_text(s, stem=stem))

    if drop_empty:
        df = df[df[output_col].str.len() > 0].reset_index(drop=True)

    return df
