# Intelligent Resume Shortlisting System

A full-stack application that uses AI-powered matching algorithms to automatically shortlist candidates based on job descriptions. The system parses resumes, extracts key information, and calculates match scores using TF-IDF vectorization and weighted scoring.

## Features

### Core Functionality
- **Resume Parsing**: Supports PDF and DOCX formats with automatic extraction of:
  - Candidate name, email, phone
  - Skills
  - Education (degree, institution, year)
  - Work experience (company, role, duration, responsibilities)
  
- **Job Description Analysis**: Extracts required skills, qualifications, experience level, and education requirements

- **Intelligent Matching**: 
  - TF-IDF vectorization for keyword matching
  - Cosine similarity calculation
  - Weighted scoring:
    - Skills match: 40%
    - Experience relevance: 30%
    - Education fit: 20%
    - Keyword alignment: 10%

- **Ranking & Filtering**:
  - Sort candidates by match percentage
  - Filter by match percentage, skills, education level, experience
  - Color-coded match indicators (Green >80%, Yellow 60-80%, Gray <60%)

### Additional Features
- **Batch Processing**: Handle 50+ resumes simultaneously
- **Export Functionality**: Download shortlisted candidates as CSV or Excel
- **Bias Mitigation**: Option to anonymize candidate names during initial screening
- **Match Explanation**: Detailed breakdown showing which skills/keywords contributed to the score
- **Save Sessions**: Store job descriptions and results for future reference
- **Candidate Management**: Shortlist or reject candidates with status tracking

## Tech Stack

### Backend
- **Python 3.8+**
- **FastAPI**: Modern, fast web framework
- **SQLAlchemy**: Database ORM
- **SQLite**: Database (can be upgraded to PostgreSQL)
- **scikit-learn**: TF-IDF vectorization and cosine similarity
- **pdfplumber**: PDF text extraction
- **python-docx**: DOCX file parsing
- **pandas**: Data manipulation
- **numpy**: Numerical operations

### Frontend
- **React 18** with **TypeScript**
- **Vite**: Fast build tool and dev server
- **Tailwind CSS**: Utility-first CSS framework
- **Recharts**: Data visualization
- **Axios**: HTTP client
- **Lucide React**: Icon library

## Project Structure

```
project/
├── backend/
│   ├── app.py              # FastAPI application and routes
│   ├── parser.py           # Resume parsing logic
│   ├── matcher.py          # TF-IDF & similarity scoring
│   ├── models.py           # Database models
│   ├── requirements.txt    # Python dependencies
│   └── uploads/            # Uploaded resume files (created automatically)
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UploadZone.tsx          # File upload with drag-and-drop
│   │   │   ├── JobDescriptionInput.tsx # Job description input
│   │   │   ├── CandidateTable.tsx      # Results table with sorting
│   │   │   ├── CandidateDetail.tsx    # Detailed candidate view
│   │   │   └── FilterSidebar.tsx      # Filtering options
│   │   ├── pages/
│   │   │   └── Dashboard.tsx           # Main dashboard
│   │   ├── utils/
│   │   │   └── api.ts                  # API client functions
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── samples/
│   ├── sample_job_description.txt
│   └── README.md
│
└── README.md
```

## Setup Instructions

### Prerequisites
- Python 3.8 or higher
- Node.js 16 or higher
- npm or yarn

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create a virtual environment (recommended):**
   ```bash
   python -m venv venv
   ```

3. **Activate virtual environment:**
   - On Windows:
     ```bash
     venv\Scripts\activate
     ```
   - On macOS/Linux:
     ```bash
     source venv/bin/activate
     ```

4. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

5. **Initialize the database:**
   The database will be created automatically when you first run the application.

6. **Start the backend server:**
   
   **Option 1: Using the startup script (Windows):**
   ```bash
   start.bat
   ```
   
   **Option 2: Using the startup script (Linux/Mac):**
   ```bash
   chmod +x start.sh
   ./start.sh
   ```
   
   **Option 3: Manual start:**
   ```bash
   python app.py
   ```
   Or using uvicorn directly:
   ```bash
   uvicorn app:app --reload --host 0.0.0.0 --port 8000
   ```

   The API will be available at `http://localhost:8000`
   API documentation at `http://localhost:8000/docs`

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   
   **Option 1: Using the startup script (Windows):**
   ```bash
   start.bat
   ```
   
   **Option 2: Using the startup script (Linux/Mac):**
   ```bash
   chmod +x start.sh
   ./start.sh
   ```
   
   **Option 3: Manual start:**
   ```bash
   npm run dev
   ```

   The frontend will be available at `http://localhost:3000`

### Quick Start (Both Servers at Once)

**Windows:**
```bash
start-all.bat
```

**Linux/Mac:**
```bash
chmod +x start-all.sh
./start-all.sh
```

**PowerShell (Windows):**
```powershell
.\start-all.ps1
```

This will start both backend and frontend servers simultaneously. The backend will run on `http://localhost:8000` and frontend on `http://localhost:3000`.

## Usage Guide

### 1. Upload Resumes
- Click on the upload zone or drag and drop PDF/DOCX files
- Multiple files can be uploaded at once
- Wait for upload confirmation

### 2. Enter Job Description
- Paste or type the job description in the text area
- Include required skills, qualifications, experience level, and education
- Optionally save the job description for future use

### 3. Analyze Candidates
- Click "Analyze Candidates" button
- The system will:
  - Parse all uploaded resumes
  - Extract key information
  - Calculate match scores
  - Rank candidates by match percentage

### 4. Review Results
- View summary statistics (total candidates, average match, top match, time saved)
- Browse the candidate table with sortable columns
- Use filters to narrow down results:
  - Minimum match percentage
  - Specific skills
  - Education level
  - Years of experience

### 5. Candidate Details
- Click the eye icon to view detailed candidate information
- See match breakdown visualization
- View matched vs missing skills
- Review work experience and education
- Download original resume
- Shortlist or reject candidates

### 6. Export Results
- Click "Export CSV" to download results
- Filter by shortlisted candidates if needed

### 7. Bias Mitigation
- Enable "Anonymize Names" checkbox before analysis
- Candidate names will be hidden during initial screening

## API Endpoints

### Upload Resumes
```
POST /api/upload
Content-Type: multipart/form-data
Body: files (multiple PDF/DOCX files)
```

### Create Job Description
```
POST /api/job-description
Body: { "description": string, "title": string (optional) }
```

### Analyze Candidates
```
POST /api/analyze
Body: {
  "job_description": string (optional),
  "job_description_id": number (optional),
  "anonymize": boolean
}
```

### Get Candidates
```
GET /api/candidates?job_description_id=1&min_match=60
```

### Get Candidate Detail
```
GET /api/candidates/{candidate_id}
```

### Update Candidate Status
```
PATCH /api/candidates/{candidate_id}
Body: { "shortlisted": number } // 1 = shortlisted, -1 = rejected, 0 = not reviewed
```

### Download Resume
```
GET /api/candidates/{candidate_id}/download
```

### Export Candidates
```
GET /api/export?format=csv&shortlisted_only=false
```

## Sample Data

See the `samples/` directory for:
- Sample job description
- Instructions for creating test resumes
- Example candidate profiles

## Configuration

### Backend Configuration
- Database: SQLite by default (change `DATABASE_URL` in `models.py` for PostgreSQL)
- Upload directory: `backend/uploads/` (created automatically)
- CORS: Configured for `localhost:3000` and `localhost:5173`

### Frontend Configuration
- API base URL: `/api` (proxied to `http://localhost:8000` in development)
- Port: 3000 (change in `vite.config.ts`)

## Troubleshooting

### Backend Issues

1. **Import errors:**
   - Ensure virtual environment is activated
   - Reinstall dependencies: `pip install -r requirements.txt`

2. **Database errors:**
   - Delete `resume_matcher.db` and restart the server
   - Check file permissions

3. **File upload errors:**
   - Ensure `uploads/` directory exists and is writable
   - Check file size limits

### Frontend Issues

1. **Build errors:**
   - Clear node_modules: `rm -rf node_modules && npm install`
   - Check Node.js version (16+ required)

2. **API connection errors:**
   - Ensure backend is running on port 8000
   - Check CORS configuration
   - Verify proxy settings in `vite.config.ts`

3. **Styling issues:**
   - Ensure Tailwind CSS is properly configured
   - Check `tailwind.config.js` and `postcss.config.js`

## Performance Considerations

- **Batch Processing**: The system can handle 50+ resumes, but processing time increases linearly
- **Large Files**: Very large PDF files (>10MB) may take longer to parse
- **Database**: SQLite is suitable for development. Use PostgreSQL for production with high volume

## Security Notes

- File uploads are stored locally - implement proper security in production
- No authentication/authorization implemented - add for production use
- Input validation is basic - enhance for production
- Consider rate limiting for API endpoints

## Future Enhancements

- [ ] User authentication and authorization
- [ ] Multi-user support with workspaces
- [ ] Advanced NLP for better skill extraction
- [ ] Machine learning model for improved matching
- [ ] Integration with job boards (LinkedIn, Indeed)
- [ ] Email notifications
- [ ] Advanced analytics and reporting
- [ ] Resume parsing improvements (better formatting detection)
- [ ] Support for more file formats (TXT, RTF)

## License

This project is provided as-is for educational and development purposes.

## Support

For issues or questions, please check:
1. This README
2. API documentation at `http://localhost:8000/docs`
3. Console logs for error messages

## Contributing

Contributions are welcome! Please ensure:
- Code follows existing style
- Tests are added for new features
- Documentation is updated

---

**Built with ❤️ for efficient candidate screening**

