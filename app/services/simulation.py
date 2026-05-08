import math


def simulate_change(df, column, factor):
    df_copy = df.copy()
    df_copy[column] = df_copy[column] * factor

    raw = df_copy.describe().to_dict()

    # Cast all numpy/float values to JSON-safe types
    clean = {}
    for col, stats in raw.items():
        clean[col] = {
            k: (None if isinstance(v, float) and math.isnan(v) else float(v))
            for k, v in stats.items()
        }

    return clean
