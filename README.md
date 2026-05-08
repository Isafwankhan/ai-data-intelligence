# AI Data Intelligence Engine

A FastAPI-based web application for data analysis powered by AI. Upload datasets, run analysis, generate AI insights, simulate scenarios, and chat with your data.

## Features

- **Upload Data**: Support for CSV, XLSX, and XLS files
- **Analyze**: Automatic data profiling, correlation analysis, and anomaly detection
- **AI Insights**: Generate plain-English summaries powered by Groq LLM
- **What-if Simulation**: Test scenarios by scaling numeric columns
- **Chat & Filter**: Ask natural language questions about your data
- **Session Persistence**: Save and restore workspaces
- **Dark Mode**: Toggle between light and dark themes

## Architecture

### Backend
- **FastAPI**: RESTful API with modular route handlers
- **SQLite**: Session and workspace persistence
- **Pandas & NumPy**: Data analysis and statistics
- **Groq LLM**: Natural language processing and insights generation

### Frontend
- **Vanilla JavaScript**: No build tools required
- **Chart.js**: Interactive data visualization
- **CSS Variables**: Theme support and responsive design
- **HTML5 File API**: Client-side file handling

## Project Structure

```
ai-data-intelligence/
├── app/
│   ├── main.py                 # FastAPI app initialization
│   ├── routes/                 # API endpoints
│   │   ├── upload.py          # File upload handler
│   │   ├── analyze.py         # Data analysis
│   │   ├── insights.py        # AI insights generation
│   │   ├── chat.py            # Chat with AI
│   │   ├── filter.py          # Natural language filters
│   │   ├── simulate.py        # What-if scenarios
│   │   ├── preview.py         # Data preview
│   │   ├── export.py          # Report export
│   │   └── report.py          # HTML report generation
│   ├── services/              # Business logic
│   │   ├── ai_service.py      # LLM interactions
│   │   ├── analyzer.py        # Statistical analysis
│   │   ├── anomaly.py         # Anomaly detection
│   │   ├── parser.py          # File parsing
│   │   └── simulation.py      # Simulation logic
│   └── utils/                 # Utilities
│       ├── state.py           # Session management
│       └── validation.py      # Input validation
├── static/                     # Frontend assets
│   ├── index.html             # Main UI
│   ├── app.js                 # Application logic
│   └── style.css              # Styling with dark mode
├── requirements.txt           # Python dependencies
└── run.py                      # Entry point
```

## Setup & Installation

### Prerequisites
- Python 3.8+
- pip or conda

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Isafwankhan/ai-data-intelligence.git
cd ai-data-intelligence
```

2. Create and activate a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Set up environment variables:
```bash
cp .env.example .env
# Edit .env and add your GROQ_API_KEY
```

5. Run the application:
```bash
python run.py
```

The app will be available at `http://localhost:8000`

## Usage

1. **Upload Data**: Drag and drop or click to select a CSV/XLSX file
2. **Analyze**: Run the analysis to get statistics, correlations, and anomalies
3. **Generate Insights**: Let AI summarize your findings
4. **Explore**: Use Chat, Filter, or Simulate features to interact with your data
5. **Export**: Download analysis results as CSV or share a report link

## API Endpoints

- `POST /upload` - Upload a data file
- `POST /analyze` - Run data analysis
- `POST /insights` - Generate AI insights
- `POST /chat` - Chat with AI about data
- `POST /filter` - Filter data with natural language
- `POST /simulate` - Run what-if simulations
- `GET /preview` - Get data preview
- `GET /export` - Export analysis report
- `GET /sessions` - List all sessions
- `GET /report/{session_id}` - Get HTML report

## Technologies

- **Backend**: FastAPI, Pandas, NumPy, SQLite
- **AI**: Groq LLM (llama-3.3-70b-versatile)
- **Frontend**: Vanilla JavaScript, Chart.js
- **Styling**: CSS3 with dark mode support

## Key Features

### Glassmorphic UI
Premium dark-themed interface with frosted glass effects and electric purple accents.

### JSON-safe Serialization
Proper handling of NumPy types and NaN values for safe API responses.

### Session Persistence
SQLite-backed session management with pickle serialization for DataFrames.

### Anomaly Detection
Statistical outlier detection using z-scores on numeric columns.

### Recent Projects
Quick access to previously analyzed datasets.

## Future Enhancements

- Real-time collaboration
- Advanced statistical models
- Data profiling reports
- Multi-file analysis
- Custom theme support

## License

MIT License - see LICENSE file for details

## Support

For issues and feature requests, please use the GitHub Issues page.
