import numpy as np


def detect_anomalies(df):
    anomalies = []

    for col in df.select_dtypes(include=np.number).columns:
        series = df[col].dropna()
        if series.std() == 0:
            continue
        z_scores = (series - series.mean()) / series.std()
        outliers = series[abs(z_scores) > 3]

        for idx in outliers.index:
            anomalies.append({
                "column": col,
                "value": float(df.loc[idx, col]),   # cast numpy → Python float
                "index": int(idx),
                "severity": "high"
            })

    return anomalies
