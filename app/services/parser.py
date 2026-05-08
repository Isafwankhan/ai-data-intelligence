import io
import pandas as pd


def parse_file(contents: bytes, filename: str) -> pd.DataFrame:
    buf = io.BytesIO(contents)
    if filename.endswith(".csv"):
        return pd.read_csv(buf)
    else:
        return pd.read_excel(buf)
