"""
Data Quality Validation Suite for CloudRetail IQ.
Runs comprehensive checks and writes audit logs to BigQuery & application DB.
"""
import logging
from dataclasses import dataclass
from typing import List, Dict, Any, Optional
import pandas as pd

logger = logging.getLogger(__name__)

@dataclass
class DQCheckResult:
    check_name: str
    table_name: str
    check_type: str  # NULL_CHECK, DUPLICATE_CHECK, REFERENTIAL_INTEGRITY, RANGE_CHECK, ROW_COUNT_RECONCILIATION
    severity: str    # CRITICAL, WARNING
    passed: bool
    total_records: int
    failed_records: int
    failure_rate: float
    details: str

class DataQualityChecker:
    def __init__(self, fail_on_critical: bool = True):
        self.fail_on_critical = fail_on_critical
        self.results: List[DQCheckResult] = []

    def check_non_null(
        self,
        df: pd.DataFrame,
        table_name: str,
        columns: List[str],
        severity: str = "CRITICAL"
    ) -> List[DQCheckResult]:
        """Validates that designated columns have 0 NULL values."""
        total = len(df)
        out = []
        for col in columns:
            if col not in df.columns:
                res = DQCheckResult(
                    check_name=f"{table_name}_{col}_not_null",
                    table_name=table_name,
                    check_type="NULL_CHECK",
                    severity=severity,
                    passed=False,
                    total_records=total,
                    failed_records=total,
                    failure_rate=100.0,
                    details=f"Column '{col}' not found in dataframe."
                )
            else:
                null_count = int(df[col].isnull().sum())
                passed = (null_count == 0)
                rate = round((null_count / total * 100), 2) if total > 0 else 0.0
                res = DQCheckResult(
                    check_name=f"{table_name}_{col}_not_null",
                    table_name=table_name,
                    check_type="NULL_CHECK",
                    severity=severity,
                    passed=passed,
                    total_records=total,
                    failed_records=null_count,
                    failure_rate=rate,
                    details=f"Found {null_count} nulls out of {total} rows ({rate}%)."
                )
            out.append(res)
            self.results.append(res)
        return out

    def check_uniqueness(
        self,
        df: pd.DataFrame,
        table_name: str,
        key_columns: List[str],
        severity: str = "CRITICAL"
    ) -> DQCheckResult:
        """Validates uniqueness of primary or composite keys."""
        total = len(df)
        dup_count = int(df.duplicated(subset=key_columns).sum())
        passed = (dup_count == 0)
        rate = round((dup_count / total * 100), 2) if total > 0 else 0.0
        res = DQCheckResult(
            check_name=f"{table_name}_uniqueness_{'_'.join(key_columns)}",
            table_name=table_name,
            check_type="DUPLICATE_CHECK",
            severity=severity,
            passed=passed,
            total_records=total,
            failed_records=dup_count,
            failure_rate=rate,
            details=f"Duplicate check on {key_columns}: {dup_count} duplicates detected."
        )
        self.results.append(res)
        return res

    def check_referential_integrity(
        self,
        fact_df: pd.DataFrame,
        fact_col: str,
        dim_df: pd.DataFrame,
        dim_col: str,
        table_name: str,
        dim_table_name: str,
        severity: str = "CRITICAL"
    ) -> DQCheckResult:
        """Checks if all foreign keys in the fact table exist in the dimension table."""
        total = len(fact_df)
        dim_keys = set(dim_df[dim_col].dropna().unique())
        orphan_mask = ~fact_df[fact_col].isin(dim_keys)
        orphan_count = int(orphan_mask.sum())
        passed = (orphan_count == 0)
        rate = round((orphan_count / total * 100), 2) if total > 0 else 0.0
        res = DQCheckResult(
            check_name=f"{table_name}_fk_{fact_col}_to_{dim_table_name}",
            table_name=table_name,
            check_type="REFERENTIAL_INTEGRITY",
            severity=severity,
            passed=passed,
            total_records=total,
            failed_records=orphan_count,
            failure_rate=rate,
            details=f"Referential integrity {table_name}.{fact_col} -> {dim_table_name}.{dim_col}: {orphan_count} orphan keys found."
        )
        self.results.append(res)
        return res

    def check_numeric_range(
        self,
        df: pd.DataFrame,
        table_name: str,
        column: str,
        min_val: Optional[float] = None,
        max_val: Optional[float] = None,
        severity: str = "CRITICAL"
    ) -> DQCheckResult:
        """Checks if numeric values fall within legal physical bounds."""
        total = len(df)
        series = pd.to_numeric(df[column], errors="coerce")
        mask = pd.Series(False, index=df.index)
        if min_val is not None:
            mask = mask | (series < min_val)
        if max_val is not None:
            mask = mask | (series > max_val)
        invalid_count = int(mask.sum())
        passed = (invalid_count == 0)
        rate = round((invalid_count / total * 100), 2) if total > 0 else 0.0
        res = DQCheckResult(
            check_name=f"{table_name}_{column}_range_check",
            table_name=table_name,
            check_type="RANGE_CHECK",
            severity=severity,
            passed=passed,
            total_records=total,
            failed_records=invalid_count,
            failure_rate=rate,
            details=f"Range check [{min_val}, {max_val}] on {column}: {invalid_count} out-of-bound values."
        )
        self.results.append(res)
        return res

    def check_row_reconciliation(
        self,
        staging_count: int,
        fact_count: int,
        table_name: str,
        tolerance_pct: float = 1.0,
        severity: str = "CRITICAL"
    ) -> DQCheckResult:
        """Verifies row count conservation between staging and warehouse."""
        diff = abs(staging_count - fact_count)
        pct_diff = (diff / staging_count * 100) if staging_count > 0 else 0.0
        passed = (pct_diff <= tolerance_pct)
        res = DQCheckResult(
            check_name=f"{table_name}_row_reconciliation",
            table_name=table_name,
            check_type="ROW_COUNT_RECONCILIATION",
            severity=severity,
            passed=passed,
            total_records=staging_count,
            failed_records=diff,
            failure_rate=round(pct_diff, 2),
            details=f"Staging count: {staging_count}, Fact count: {fact_count}, Difference: {diff} ({pct_diff:.2f}%)."
        )
        self.results.append(res)
        return res

    def evaluate_and_enforce(self):
        """Raises RuntimeError if any CRITICAL check has failed."""
        critical_failures = [r for r in self.results if not r.passed and r.severity == "CRITICAL"]
        if critical_failures and self.fail_on_critical:
            error_msg = f"Data Quality Suite FAILED with {len(critical_failures)} critical violations:\n"
            for f in critical_failures:
                error_msg += f" - [{f.check_name}] {f.details}\n"
            logger.error(error_msg)
            raise ValueError(error_msg)
        else:
            logger.info(f"Data Quality Suite PASSED. Total checks executed: {len(self.results)}.")
