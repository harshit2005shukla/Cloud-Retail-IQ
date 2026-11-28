"""
Unit Tests for Data Quality Suite
Tests null checks, uniqueness, referential integrity, numeric range, and reconciliation assertions.
"""
import pytest
import pandas as pd
import sys
import os

# Include airflow dags path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "airflow", "dags")))
from utils.dq_checks import DataQualityChecker, DQCheckResult

def test_check_non_null_success():
    df = pd.DataFrame({
        "order_id": ["o1", "o2", "o3"],
        "customer_id": ["c1", "c2", "c3"],
    })
    checker = DataQualityChecker(fail_on_critical=False)
    results = checker.check_non_null(df, "orders", ["order_id", "customer_id"])
    
    assert len(results) == 2
    assert all(r.passed for r in results)
    assert all(r.failed_records == 0 for r in results)

def test_check_non_null_failure():
    df = pd.DataFrame({
        "order_id": ["o1", None, "o3"],
        "customer_id": ["c1", "c2", "c3"],
    })
    checker = DataQualityChecker(fail_on_critical=False)
    results = checker.check_non_null(df, "orders", ["order_id"])
    
    assert results[0].passed is False
    assert results[0].failed_records == 1
    assert results[0].failure_rate == pytest.approx(33.33, rel=1e-2)

def test_check_uniqueness():
    df_unique = pd.DataFrame({
        "order_id": ["o1", "o2", "o3"],
        "order_item_id": [1, 1, 1],
    })
    checker = DataQualityChecker(fail_on_critical=False)
    res = checker.check_uniqueness(df_unique, "order_items", ["order_id", "order_item_id"])
    assert res.passed is True
    assert res.failed_records == 0

    df_duplicate = pd.DataFrame({
        "order_id": ["o1", "o1", "o2"],
        "order_item_id": [1, 1, 1],
    })
    res_dup = checker.check_uniqueness(df_duplicate, "order_items", ["order_id", "order_item_id"])
    assert res_dup.passed is False
    assert res_dup.failed_records == 1

def test_check_referential_integrity():
    fact_df = pd.DataFrame({
        "order_id": ["o1", "o2", "o3"],
        "customer_id": ["c1", "c2", "c999"], # c999 does not exist in dim
    })
    dim_df = pd.DataFrame({
        "customer_id": ["c1", "c2", "c3"],
    })
    checker = DataQualityChecker(fail_on_critical=False)
    res = checker.check_referential_integrity(
        fact_df=fact_df,
        fact_col="customer_id",
        dim_df=dim_df,
        dim_col="customer_id",
        table_name="fact_sales",
        dim_table_name="dim_customer",
    )
    assert res.passed is False
    assert res.failed_records == 1
    assert "c999" in res.details or "orphan keys" in res.details

def test_check_numeric_range():
    df = pd.DataFrame({
        "price": [10.5, 45.0, -5.0, 120.0],
    })
    checker = DataQualityChecker(fail_on_critical=False)
    res = checker.check_numeric_range(df, "order_items", "price", min_val=0.0)
    assert res.passed is False
    assert res.failed_records == 1

def test_check_row_reconciliation():
    checker = DataQualityChecker(fail_on_critical=False)
    res_ok = checker.check_row_reconciliation(staging_count=1000, fact_count=995, table_name="sales", tolerance_pct=1.0)
    assert res_ok.passed is True

    res_fail = checker.check_row_reconciliation(staging_count=1000, fact_count=900, table_name="sales", tolerance_pct=1.0)
    assert res_fail.passed is False

def test_evaluate_and_enforce_raises():
    checker = DataQualityChecker(fail_on_critical=True)
    df = pd.DataFrame({"order_id": [None, "o2"]})
    checker.check_non_null(df, "orders", ["order_id"], severity="CRITICAL")
    
    with pytest.raises(ValueError):
        checker.evaluate_and_enforce()
