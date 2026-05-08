import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))
MODEL  = "llama-3.3-70b-versatile"


def generate_insights(data_summary, anomalies):
    prompt = f"""You are a senior data analyst. Analyze the following dataset summary and anomalies, then respond in plain English.

Dataset Summary:
{data_summary}

Anomalies Detected:
{anomalies}

Provide:
- Key insights and trends
- Likely causes of anomalies
- Actionable recommendations
- A confidence score (0-100) for your analysis

Be concise and clear. Avoid technical jargon."""

    response = client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=1024,
        temperature=0.5,
    )
    return response.choices[0].message.content


def translate_filter(query: str, columns: list) -> str:
    prompt = (
        "You are a pandas query translator. Convert the user's natural language filter "
        "into a valid pandas DataFrame.query() expression.\n\n"
        f"Available columns: {columns}\n\n"
        "Rules:\n"
        "- Return ONLY the query expression string, nothing else\n"
        "- No quotes around the whole expression\n"
        "- Use backticks for column names with spaces: `column name` > 5\n"
        "- String comparisons: column == 'value'\n"
        "- Numbers: column > 100\n"
        "- Examples: age > 30, salary >= 50000, department == 'Sales'\n\n"
        f"User query: {query}\n\n"
        "Pandas query expression:"
    )
    response = client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=100,
        temperature=0.1,
    )
    return response.choices[0].message.content.strip().strip('`').strip('"').strip("'")


def chat_with_data(analysis, history):
    messages = [
        {
            "role": "system",
            "content": (
                "You are an AI data assistant. The user has uploaded a dataset and you have access to its analysis. "
                "Answer questions clearly in plain English. Be concise and helpful.\n\n"
                f"Dataset Analysis Context:\n{analysis}"
            )
        }
    ]
    for i, msg in enumerate(history):
        role = "user" if i % 2 == 0 else "assistant"
        messages.append({"role": role, "content": msg})

    response = client.chat.completions.create(
        model=MODEL,
        messages=messages,
        max_tokens=1024,
        temperature=0.6,
    )
    return response.choices[0].message.content
