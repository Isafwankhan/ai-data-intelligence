import math

import numpy as np


def _json_safe(value):
    if isinstance(value, dict):
        return {k: _json_safe(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_json_safe(v) for v in value]
    if isinstance(value, np.integer):
        return int(value)
    if isinstance(value, np.floating):
        v = float(value)
        return None if math.isnan(v) else v
    if isinstance(value, np.bool_):
        return bool(value)
    if isinstance(value, float) and math.isnan(value):
        return None
    return value


def analyze_data(df):
    summary = {
        "rows": len(df),
        "columns": [str(c) for c in df.columns],
        "missing": _json_safe(df.isnull().sum().to_dict()),
        "describe": _json_safe(df.describe().to_dict())
    }

    raw_corr = df.corr(numeric_only=True).to_dict()

    correlations = {
        col: {
            k: _json_safe(v)
            for k, v in inner.items()
        }
        for col, inner in raw_corr.items()
    }

    return summary, correlations
