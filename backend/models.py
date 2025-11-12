"""
Database models for storing job descriptions, resumes, and match results.
"""
from sqlalchemy import create_engine, Column, Integer, String, Float, Text, DateTime, ForeignKey, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime

Base = declarative_base()


class JobDescription(Base):
    """Store job descriptions and their analysis results."""
    __tablename__ = "job_descriptions"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=True)
    description = Column(Text, nullable=False)
    extracted_skills = Column(JSON, nullable=True)  # List of skills
    required_education = Column(String, nullable=True)
    experience_level = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    candidates = relationship("Candidate", back_populates="job_description")


class Candidate(Base):
    """Store parsed resume data for candidates."""
    __tablename__ = "candidates"
    
    id = Column(Integer, primary_key=True, index=True)
    job_description_id = Column(Integer, ForeignKey("job_descriptions.id"), nullable=True)
    original_filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)  # Path to stored file
    
    # Extracted data
    name = Column(String, nullable=True)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    skills = Column(JSON, nullable=True)  # List of skills
    education = Column(JSON, nullable=True)  # List of education entries
    work_experience = Column(JSON, nullable=True)  # List of work experience entries
    raw_text = Column(Text, nullable=True)  # Full extracted text
    
    # Match scores
    match_percentage = Column(Float, nullable=True)
    skills_match_score = Column(Float, nullable=True)
    experience_score = Column(Float, nullable=True)
    education_score = Column(Float, nullable=True)
    keyword_score = Column(Float, nullable=True)
    match_details = Column(JSON, nullable=True)  # Detailed breakdown
    
    created_at = Column(DateTime, default=datetime.utcnow)
    shortlisted = Column(Integer, default=0)  # 0 = not reviewed, 1 = shortlisted, -1 = rejected
    
    # Relationships
    job_description = relationship("JobDescription", back_populates="candidates")


class Session(Base):
    """Store analysis sessions for future reference."""
    __tablename__ = "sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=True)
    job_description_id = Column(Integer, ForeignKey("job_descriptions.id"), nullable=True)
    candidate_ids = Column(JSON, nullable=True)  # List of candidate IDs
    created_at = Column(DateTime, default=datetime.utcnow)


# Database setup
DATABASE_URL = "sqlite:///./resume_matcher.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db():
    """Initialize database tables."""
    Base.metadata.create_all(bind=engine)


def get_db():
    """Get database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

