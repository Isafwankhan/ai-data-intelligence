ALLOWED = (".csv", ".xlsx", ".xls")

def validate_file(filename: str):
    if not filename.lower().endswith(ALLOWED):
        raise ValueError(f"Unsupported file format. Please upload one of: {', '.join(ALLOWED)}")
