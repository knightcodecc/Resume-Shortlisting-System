"""
FastAPI application for Resume Shortlisting System.
Comprehensive error handling and logging.
"""
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import shutil
import uuid
from datetime import datetime
import pandas as pd
import json
import traceback
import logging

from models import init_db, get_db, JobDescription, Candidate, Session as DBSession
from parser import ResumeParser
from matcher import ResumeMatcher
from pydantic import BaseModel

# Set up comprehensive logging
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('backend.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(title="Resume Shortlisting System", version="1.0.0")

# CORS middleware - allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "*"  # Allow all for development
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database
try:
    init_db()
    logger.info("Database initialized successfully")
except Exception as e:
    logger.error(f"Database initialization error: {str(e)}")
    logger.error(traceback.format_exc())

# Initialize parser and matcher
try:
    parser = ResumeParser()
    matcher = ResumeMatcher()
    logger.info("Parser and matcher initialized successfully")
except Exception as e:
    logger.error(f"Initialization error: {str(e)}")
    logger.error(traceback.format_exc())
    raise

# Create uploads directory
UPLOAD_DIR = "uploads"
try:
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    logger.info(f"Upload directory created/verified: {UPLOAD_DIR}")
except Exception as e:
    logger.error(f"Error creating upload directory: {str(e)}")
    raise


# Pydantic models
class JobDescriptionInput(BaseModel):
    description: str
    title: Optional[str] = None


class AnalysisRequest(BaseModel):
    job_description_id: Optional[int] = None
    job_description: Optional[str] = None
    anonymize: bool = False


class CandidateUpdate(BaseModel):
    shortlisted: Optional[int] = None  # 0 = not reviewed, 1 = shortlisted, -1 = rejected


# API Endpoints

@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "Resume Shortlisting System API is running",
        "status": "operational",
        "version": "1.0.0",
        "docs": "Visit /docs for API documentation",
        "endpoints": {
            "health": "/api/health",
            "upload": "/api/upload",
            "analyze": "/api/analyze",
            "candidates": "/api/candidates",
            "docs": "/docs"
        }
    }


@app.get("/api/health")
async def health_check():
    """Health check endpoint for testing."""
    try:
        # Test database connection
        db = next(get_db())
        db.execute("SELECT 1")
        
        return {
            "status": "healthy",
            "message": "Backend is running successfully",
            "database": "connected",
            "upload_dir": UPLOAD_DIR,
            "upload_dir_exists": os.path.exists(UPLOAD_DIR),
            "host": "127.0.0.1:8000",
            "access_url": "http://localhost:8000"
        }
    except Exception as e:
        logger.error(f"Health check failed: {str(e)}")
        return {
            "status": "unhealthy",
            "message": f"Backend error: {str(e)}",
            "error": str(e)
        }


@app.post("/api/upload")
async def upload_resumes(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db)
):
    """
    Upload and parse multiple resume files.
    """
    logger.info(f"Upload endpoint called with {len(files) if files else 0} files")
    
    if not files:
        logger.warning("No files provided in upload request")
        raise HTTPException(status_code=400, detail="No files provided")
    
    results = []
    
    for file in files:
        file_result = {
            "filename": file.filename or "unknown",
            "success": False,
            "error": None
        }
        
        try:
            if not file.filename:
                file_result["error"] = "No filename provided"
                results.append(file_result)
                continue
            
            logger.info(f"Processing file: {file.filename}")
            
            # Validate file type
            filename_lower = file.filename.lower()
            if not (filename_lower.endswith('.pdf') or filename_lower.endswith('.docx')):
                file_result["error"] = "Unsupported file type. Only PDF and DOCX are allowed."
                results.append(file_result)
                logger.warning(f"Unsupported file type: {file.filename}")
                continue
            
            # Save file
            try:
                file_id = str(uuid.uuid4())
                file_extension = os.path.splitext(file.filename)[1]
                file_path = os.path.join(UPLOAD_DIR, f"{file_id}{file_extension}")
                
                logger.debug(f"Saving file to: {file_path}")
                
                # Ensure directory exists
                os.makedirs(os.path.dirname(file_path), exist_ok=True)
                
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(file.file, buffer)
                
                logger.debug(f"File saved successfully: {file_path}")
                
            except Exception as save_error:
                logger.error(f"Error saving file {file.filename}: {str(save_error)}")
                logger.error(traceback.format_exc())
                file_result["error"] = f"Error saving file: {str(save_error)}"
                results.append(file_result)
                continue
            
            # Parse resume
            try:
                logger.debug(f"Parsing resume: {file_path}")
                resume_data = parser.parse(file_path, file.filename)
                logger.debug(f"Resume parsed successfully. Extracted: name={resume_data.get('name')}, skills={len(resume_data.get('skills', []))}")
                
            except Exception as parse_error:
                logger.error(f"Error parsing resume {file.filename}: {str(parse_error)}")
                logger.error(traceback.format_exc())
                file_result["error"] = f"Error parsing resume: {str(parse_error)}"
                results.append(file_result)
                # Clean up saved file on parse error
                try:
                    if os.path.exists(file_path):
                        os.remove(file_path)
                except:
                    pass
                continue
            
            # Create candidate record
            try:
                candidate = Candidate(
                    original_filename=file.filename,
                    file_path=file_path,
                    name=resume_data.get('name'),
                    email=resume_data.get('email'),
                    phone=resume_data.get('phone'),
                    skills=resume_data.get('skills', []),
                    education=resume_data.get('education', []),
                    work_experience=resume_data.get('work_experience', []),
                    raw_text=resume_data.get('raw_text', '')
                )
                
                db.add(candidate)
                db.commit()
                db.refresh(candidate)
                
                logger.info(f"Successfully created candidate record: ID={candidate.id}, Name={candidate.name}")
                
                file_result.update({
                    "success": True,
                    "candidate_id": candidate.id,
                    "name": candidate.name,
                    "email": candidate.email
                })
                results.append(file_result)
                
            except Exception as db_error:
                logger.error(f"Database error for {file.filename}: {str(db_error)}")
                logger.error(traceback.format_exc())
                db.rollback()
                file_result["error"] = f"Database error: {str(db_error)}"
                results.append(file_result)
                continue
                
        except Exception as e:
            logger.error(f"Unexpected error processing {file.filename}: {str(e)}")
            logger.error(traceback.format_exc())
            file_result["error"] = f"Unexpected error: {str(e)}"
            results.append(file_result)
            continue
    
    total_uploaded = len([r for r in results if r.get("success")])
    logger.info(f"Upload complete: {total_uploaded}/{len(results)} files uploaded successfully")
    
    return {"results": results, "total_uploaded": total_uploaded}


@app.post("/api/job-description")
async def create_job_description(
    job_input: JobDescriptionInput,
    db: Session = Depends(get_db)
):
    """
    Create or update a job description.
    """
    logger.info("Creating job description")
    
    try:
        if not job_input.description or not job_input.description.strip():
            raise HTTPException(status_code=400, detail="Job description cannot be empty")
        
        # Extract skills from job description
        try:
            skills = matcher._extract_skills_from_text(job_input.description)
            education_reqs = matcher._extract_education_requirements(job_input.description)
            required_years = matcher._extract_required_years(job_input.description)
            
            job_desc = JobDescription(
                title=job_input.title,
                description=job_input.description,
                extracted_skills=skills,
                required_education=education_reqs[0] if education_reqs else None,
                experience_level=str(required_years) + "+ years" if required_years > 0 else None
            )
            
            db.add(job_desc)
            db.commit()
            db.refresh(job_desc)
            
            logger.info(f"Job description created successfully: ID={job_desc.id}")
            
            return {
                "id": job_desc.id,
                "title": job_desc.title,
                "description": job_desc.description,
                "extracted_skills": job_desc.extracted_skills,
                "created_at": job_desc.created_at.isoformat()
            }
        except Exception as e:
            logger.error(f"Error creating job description: {str(e)}")
            logger.error(traceback.format_exc())
            db.rollback()
            raise HTTPException(status_code=500, detail=f"Error creating job description: {str(e)}")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in create_job_description: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/analyze")
async def analyze_candidates(
    request: AnalysisRequest,
    db: Session = Depends(get_db)
):
    """
    Analyze all candidates against a job description.
    """
    logger.info("Analyze endpoint called")
    logger.debug(f"Request data: job_description_id={request.job_description_id}, anonymize={request.anonymize}, has_job_description={bool(request.job_description)}")
    
    try:
        # Get job description
        job_description_text = None
        
        if request.job_description_id:
            logger.debug(f"Fetching job description by ID: {request.job_description_id}")
            job_desc = db.query(JobDescription).filter(JobDescription.id == request.job_description_id).first()
            if not job_desc:
                logger.warning(f"Job description not found: ID={request.job_description_id}")
                raise HTTPException(status_code=404, detail="Job description not found")
            job_description_text = job_desc.description
            logger.debug(f"Job description retrieved: {len(job_description_text)} characters")
        elif request.job_description:
            job_description_text = request.job_description
            logger.debug(f"Using provided job description: {len(job_description_text)} characters")
        else:
            logger.warning("No job description provided")
            raise HTTPException(status_code=400, detail="Job description or ID required")
        
        if not job_description_text or len(job_description_text.strip()) < 10:
            logger.warning("Job description is too short or empty")
            raise HTTPException(status_code=400, detail="Job description must be at least 10 characters")
        
        # Get all candidates
        logger.debug("Fetching all candidates from database")
        candidates = db.query(Candidate).all()
        logger.info(f"Found {len(candidates)} candidates to analyze")
        
        if not candidates:
            logger.info("No candidates found in database")
            return {
                "total_candidates": 0,
                "average_match": 0,
                "top_match": 0,
                "candidates": [],
                "message": "No candidates found. Please upload resumes first."
            }
        
        results = []
        
        for candidate in candidates:
            try:
                logger.debug(f"Processing candidate ID={candidate.id}, Name={candidate.name}")
                
                # Calculate match
                try:
                    match_result = matcher.calculate_match(job_description_text, {
                        'skills': candidate.skills or [],
                        'work_experience': candidate.work_experience or [],
                        'education': candidate.education or [],
                        'raw_text': candidate.raw_text or ''
                    })
                    logger.debug(f"Match calculated for candidate {candidate.id}: {match_result.get('match_percentage', 0)}%")
                except Exception as match_error:
                    logger.error(f"Error calculating match for candidate {candidate.id}: {str(match_error)}")
                    logger.error(traceback.format_exc())
                    continue
                
                # Validate match result
                if not match_result or 'match_percentage' not in match_result:
                    logger.warning(f"Invalid match result for candidate {candidate.id}")
                    continue
                
                # Update candidate with match scores
                try:
                    candidate.match_percentage = match_result.get('match_percentage', 0.0)
                    candidate.skills_match_score = match_result.get('skills_match_score', 0.0)
                    candidate.experience_score = match_result.get('experience_score', 0.0)
                    candidate.education_score = match_result.get('education_score', 0.0)
                    candidate.keyword_score = match_result.get('keyword_score', 0.0)
                    candidate.match_details = match_result.get('match_details', {})
                    
                    if request.job_description_id:
                        candidate.job_description_id = request.job_description_id
                    
                    db.commit()
                    logger.debug(f"Candidate {candidate.id} updated in database")
                except Exception as db_error:
                    logger.error(f"Database error updating candidate {candidate.id}: {str(db_error)}")
                    logger.error(traceback.format_exc())
                    db.rollback()
                    continue
                
                # Prepare result (anonymize if requested)
                candidate_data = {
                    "id": candidate.id,
                    "name": "Anonymous" if request.anonymize else (candidate.name or "Unknown"),
                    "email": candidate.email if not request.anonymize else None,
                    "phone": candidate.phone if not request.anonymize else None,
                    "match_percentage": match_result.get('match_percentage', 0.0),
                    "skills_match_score": match_result.get('skills_match_score', 0.0),
                    "experience_score": match_result.get('experience_score', 0.0),
                    "education_score": match_result.get('education_score', 0.0),
                    "keyword_score": match_result.get('keyword_score', 0.0),
                    "skills": candidate.skills or [],
                    "education": candidate.education or [],
                    "work_experience": candidate.work_experience or [],
                    "matched_skills": match_result.get('matched_skills', []),
                    "missing_skills": match_result.get('missing_skills', []),
                    "match_details": match_result.get('match_details', {}),
                    "shortlisted": candidate.shortlisted or 0
                }
                
                results.append(candidate_data)
                logger.debug(f"Candidate {candidate.id} added to results")
                
            except Exception as e:
                logger.error(f"Error processing candidate {candidate.id}: {str(e)}")
                logger.error(traceback.format_exc())
                db.rollback()
                continue
        
        # Sort by match percentage
        results.sort(key=lambda x: x.get('match_percentage', 0), reverse=True)
        
        logger.info(f"Analysis complete: {len(results)} candidates analyzed")
        
        return {
            "total_candidates": len(results),
            "average_match": sum(r.get('match_percentage', 0) for r in results) / len(results) if results else 0,
            "top_match": results[0].get('match_percentage', 0) if results else 0,
            "candidates": results
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in analyze endpoint: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.get("/api/candidates")
async def get_candidates(
    job_description_id: Optional[int] = None,
    min_match: Optional[float] = None,
    db: Session = Depends(get_db)
):
    """
    Get all candidates with optional filtering.
    """
    try:
        query = db.query(Candidate)
        
        if job_description_id:
            query = query.filter(Candidate.job_description_id == job_description_id)
        
        candidates = query.all()
        
        results = []
        for candidate in candidates:
            if min_match and (candidate.match_percentage or 0) < min_match:
                continue
            
            results.append({
                "id": candidate.id,
                "name": candidate.name or "Unknown",
                "email": candidate.email,
                "phone": candidate.phone,
                "match_percentage": candidate.match_percentage,
                "skills": candidate.skills or [],
                "education": candidate.education or [],
                "work_experience": candidate.work_experience or [],
                "shortlisted": candidate.shortlisted
            })
        
        results.sort(key=lambda x: x.get('match_percentage', 0), reverse=True)
        
        return {"candidates": results}
    except Exception as e:
        logger.error(f"Error in get_candidates: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/candidates/{candidate_id}")
async def get_candidate_detail(
    candidate_id: int,
    db: Session = Depends(get_db)
):
    """
    Get detailed information about a specific candidate.
    """
    try:
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        return {
            "id": candidate.id,
            "name": candidate.name,
            "email": candidate.email,
            "phone": candidate.phone,
            "match_percentage": candidate.match_percentage,
            "skills_match_score": candidate.skills_match_score,
            "experience_score": candidate.experience_score,
            "education_score": candidate.education_score,
            "keyword_score": candidate.keyword_score,
            "skills": candidate.skills or [],
            "education": candidate.education or [],
            "work_experience": candidate.work_experience or [],
            "match_details": candidate.match_details or {},
            "shortlisted": candidate.shortlisted,
            "original_filename": candidate.original_filename
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in get_candidate_detail: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.patch("/api/candidates/{candidate_id}")
async def update_candidate(
    candidate_id: int,
    update: CandidateUpdate,
    db: Session = Depends(get_db)
):
    """
    Update candidate status (shortlist/reject).
    """
    try:
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        if update.shortlisted is not None:
            candidate.shortlisted = update.shortlisted
        
        db.commit()
        
        return {"message": "Candidate updated successfully", "shortlisted": candidate.shortlisted}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in update_candidate: {str(e)}")
        logger.error(traceback.format_exc())
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/candidates/{candidate_id}/download")
async def download_resume(
    candidate_id: int,
    db: Session = Depends(get_db)
):
    """
    Download original resume file.
    """
    try:
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        if not os.path.exists(candidate.file_path):
            raise HTTPException(status_code=404, detail="Resume file not found")
        
        return FileResponse(
            candidate.file_path,
            filename=candidate.original_filename,
            media_type="application/octet-stream"
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in download_resume: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/export")
async def export_candidates(
    format: str = "csv",  # csv or excel
    job_description_id: Optional[int] = None,
    shortlisted_only: bool = False,
    db: Session = Depends(get_db)
):
    """
    Export candidates to CSV or Excel.
    """
    try:
        query = db.query(Candidate)
        
        if job_description_id:
            query = query.filter(Candidate.job_description_id == job_description_id)
        
        if shortlisted_only:
            query = query.filter(Candidate.shortlisted == 1)
        
        candidates = query.all()
        
        # Prepare data
        data = []
        for candidate in candidates:
            data.append({
                "Name": candidate.name or "Unknown",
                "Email": candidate.email or "",
                "Phone": candidate.phone or "",
                "Match %": candidate.match_percentage or 0,
                "Skills": ", ".join(candidate.skills or []),
                "Education": ", ".join([f"{e.get('degree', '')} - {e.get('institution', '')}" for e in (candidate.education or [])]),
                "Experience": len(candidate.work_experience or []),
                "Status": "Shortlisted" if candidate.shortlisted == 1 else ("Rejected" if candidate.shortlisted == -1 else "Not Reviewed")
            })
        
        df = pd.DataFrame(data)
        
        if format.lower() == "excel":
            file_path = os.path.join(UPLOAD_DIR, f"export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx")
            df.to_excel(file_path, index=False)
            return FileResponse(file_path, filename=os.path.basename(file_path))
        else:
            file_path = os.path.join(UPLOAD_DIR, f"export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv")
            df.to_csv(file_path, index=False)
            return FileResponse(file_path, filename=os.path.basename(file_path))
    except Exception as e:
        logger.error(f"Error in export_candidates: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/job-descriptions")
async def get_job_descriptions(db: Session = Depends(get_db)):
    """
    Get all job descriptions.
    """
    try:
        job_descriptions = db.query(JobDescription).all()
        
        return {
            "job_descriptions": [
                {
                    "id": jd.id,
                    "title": jd.title,
                    "description": jd.description,
                    "extracted_skills": jd.extracted_skills,
                    "created_at": jd.created_at.isoformat()
                }
                for jd in job_descriptions
            ]
        }
    except Exception as e:
        logger.error(f"Error in get_job_descriptions: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    logger.info("Starting FastAPI server on http://127.0.0.1:8000")
    logger.info("API Documentation available at http://localhost:8000/docs")
    uvicorn.run(
        app,
        host="127.0.0.1",  # Use localhost instead of 0.0.0.0
        port=8000,
        log_level="info"
    )
