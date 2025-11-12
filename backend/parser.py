"""
Resume parsing engine for extracting information from PDF and DOCX files.
Robust parsing with multiple fallback methods.
"""
import os
import re
import pdfplumber
from docx import Document
from typing import Dict, List, Optional
import logging
import traceback

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ResumeParser:
    """Parse resumes from PDF and DOCX files with fallback methods."""
    
    def __init__(self):
        self.email_pattern = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')
        self.phone_pattern = re.compile(r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}')
        
    def parse(self, file_path: str, filename: str) -> Dict:
        """
        Parse resume file and extract structured data.
        
        Args:
            file_path: Path to the resume file
            filename: Original filename
            
        Returns:
            Dictionary with extracted resume data
        """
        logger.info(f"Starting to parse resume: {filename}")
        
        try:
            # Validate file exists
            if not os.path.exists(file_path):
                raise FileNotFoundError(f"File not found: {file_path}")
            
            # Extract text based on file type
            if filename.lower().endswith('.pdf'):
                text = self._extract_from_pdf(file_path)
            elif filename.lower().endswith('.docx'):
                text = self._extract_from_docx(file_path)
            else:
                raise ValueError(f"Unsupported file type: {filename}")
            
            if not text or len(text.strip()) < 10:
                raise ValueError(f"Could not extract meaningful text from {filename}")
            
            # Clean and normalize text
            text = self._clean_text(text)
            logger.debug(f"Extracted {len(text)} characters from {filename}")
            
            # Extract structured information
            result = {
                'name': self._extract_name(text),
                'email': self._extract_email(text),
                'phone': self._extract_phone(text),
                'skills': self._extract_skills(text),
                'education': self._extract_education(text),
                'work_experience': self._extract_experience(text),
                'raw_text': text
            }
            
            logger.info(f"Successfully parsed resume: {filename} - Name: {result.get('name')}, Skills: {len(result.get('skills', []))}")
            return result
            
        except Exception as e:
            logger.error(f"Error parsing resume {filename}: {str(e)}")
            logger.error(traceback.format_exc())
            raise
    
    def _extract_from_pdf(self, file_path: str) -> str:
        """Extract text from PDF file with fallback methods."""
        text = ""
        
        # Method 1: pdfplumber (primary)
        try:
            logger.debug(f"Attempting PDF extraction with pdfplumber: {file_path}")
            with pdfplumber.open(file_path) as pdf:
                for page_num, page in enumerate(pdf.pages):
                    try:
                        page_text = page.extract_text()
                        if page_text:
                            text += page_text + "\n"
                    except Exception as page_error:
                        logger.warning(f"Error extracting text from page {page_num + 1}: {str(page_error)}")
                        continue
            
            if text.strip():
                logger.debug(f"Successfully extracted {len(text)} characters using pdfplumber")
                return text
            else:
                logger.warning("pdfplumber extracted empty text, trying fallback methods")
        except Exception as e:
            logger.warning(f"pdfplumber failed: {str(e)}, trying fallback methods")
        
        # Method 2: PyPDF2 (fallback)
        try:
            import PyPDF2
            logger.debug(f"Attempting PDF extraction with PyPDF2: {file_path}")
            text = ""
            with open(file_path, 'rb') as file:
                reader = PyPDF2.PdfReader(file)
                for page_num, page in enumerate(reader.pages):
                    try:
                        page_text = page.extract_text()
                        if page_text:
                            text += page_text + "\n"
                    except Exception as page_error:
                        logger.warning(f"Error extracting text from page {page_num + 1}: {str(page_error)}")
                        continue
            
            if text.strip():
                logger.debug(f"Successfully extracted {len(text)} characters using PyPDF2")
                return text
        except ImportError:
            logger.warning("PyPDF2 not available")
        except Exception as e:
            logger.warning(f"PyPDF2 failed: {str(e)}")
        
        # Method 3: pdfminer (last resort)
        try:
            from pdfminer.high_level import extract_text
            logger.debug(f"Attempting PDF extraction with pdfminer: {file_path}")
            text = extract_text(file_path)
            if text.strip():
                logger.debug(f"Successfully extracted {len(text)} characters using pdfminer")
                return text
        except ImportError:
            logger.warning("pdfminer not available")
        except Exception as e:
            logger.warning(f"pdfminer failed: {str(e)}")
        
        # If all methods failed
        if not text.strip():
            raise ValueError("Could not extract text from PDF using any available method")
        
        return text
    
    def _extract_from_docx(self, file_path: str) -> str:
        """Extract text from DOCX file."""
        try:
            logger.debug(f"Extracting text from DOCX: {file_path}")
            doc = Document(file_path)
            text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
            
            if not text.strip():
                raise ValueError("DOCX file appears to be empty")
            
            logger.debug(f"Successfully extracted {len(text)} characters from DOCX")
            return text
        except Exception as e:
            logger.error(f"Error extracting DOCX text: {str(e)}")
            logger.error(traceback.format_exc())
            raise
    
    def _clean_text(self, text: str) -> str:
        """Clean and normalize text."""
        if not text:
            return ""
        
        # Remove excessive whitespace
        text = re.sub(r'\s+', ' ', text)
        # Remove special characters but keep basic punctuation
        text = re.sub(r'[^\w\s@.\-+()]', ' ', text)
        # Normalize line breaks
        text = re.sub(r'\n+', '\n', text)
        return text.strip()
    
    def _extract_name(self, text: str) -> Optional[str]:
        """Extract candidate name (usually first 2-3 words at the start)."""
        lines = text.split('\n')
        # Name is typically on the first line or first few lines
        for line in lines[:5]:
            line = line.strip()
            if line and len(line.split()) <= 4 and not '@' in line:
                # Check if it looks like a name (not email, phone, or URL)
                if not self.email_pattern.search(line) and not self.phone_pattern.search(line):
                    return line
        return None
    
    def _extract_email(self, text: str) -> Optional[str]:
        """Extract email address."""
        matches = self.email_pattern.findall(text)
        if matches:
            return matches[0]
        return None
    
    def _extract_phone(self, text: str) -> Optional[str]:
        """Extract phone number."""
        matches = self.phone_pattern.findall(text)
        if matches:
            # Return first match, cleaned up
            phone = ''.join(matches[0]) if isinstance(matches[0], tuple) else matches[0]
            return phone.strip()
        return None
    
    def _extract_skills(self, text: str) -> List[str]:
        """Extract skills from resume."""
        # Common skill keywords
        skill_keywords = [
            'python', 'java', 'javascript', 'react', 'node.js', 'angular', 'vue', 'typescript',
            'sql', 'mongodb', 'postgresql', 'mysql', 'redis', 'docker', 'kubernetes', 'aws',
            'azure', 'gcp', 'git', 'github', 'gitlab', 'ci/cd', 'jenkins', 'agile', 'scrum',
            'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'pandas', 'numpy',
            'flask', 'django', 'fastapi', 'express', 'spring', 'html', 'css', 'bootstrap',
            'tailwind', 'sass', 'less', 'redux', 'graphql', 'rest api', 'microservices',
            'linux', 'unix', 'bash', 'shell scripting', 'terraform', 'ansible', 'chef',
            'puppet', 'elasticsearch', 'kafka', 'rabbitmq', 'nginx', 'apache', 'jira',
            'confluence', 'slack', 'trello', 'asana', 'figma', 'sketch', 'adobe xd'
        ]
        
        text_lower = text.lower()
        found_skills = []
        
        # Look for skills section
        skills_section_patterns = [
            r'skills?\s*:?\s*([^\n]+(?:\n[^\n]+){0,10})',
            r'technical\s+skills?\s*:?\s*([^\n]+(?:\n[^\n]+){0,10})',
            r'competencies?\s*:?\s*([^\n]+(?:\n[^\n]+){0,10})'
        ]
        
        for pattern in skills_section_patterns:
            match = re.search(pattern, text_lower, re.IGNORECASE)
            if match:
                skills_text = match.group(1)
                # Extract skills from this section
                for skill in skill_keywords:
                    if skill in skills_text and skill.title() not in found_skills:
                        found_skills.append(skill.title())
        
        # Also search entire text for skill keywords
        for skill in skill_keywords:
            if skill in text_lower and skill.title() not in found_skills:
                found_skills.append(skill.title())
        
        return found_skills[:20]  # Limit to top 20 skills
    
    def _extract_education(self, text: str) -> List[Dict]:
        """Extract education information."""
        education = []
        text_lower = text.lower()
        
        # Education section patterns
        education_patterns = [
            r'education\s*:?\s*([^\n]+(?:\n[^\n]+){0,15})',
            r'academic\s+background\s*:?\s*([^\n]+(?:\n[^\n]+){0,15})'
        ]
        
        education_text = ""
        for pattern in education_patterns:
            match = re.search(pattern, text_lower, re.IGNORECASE)
            if match:
                education_text = match.group(1)
                break
        
        # Degree patterns
        degrees = ['bachelor', 'master', 'phd', 'doctorate', 'mba', 'bs', 'ba', 'ms', 'ma', 'bsc', 'msc']
        degree_pattern = re.compile(r'\b(' + '|'.join(degrees) + r')\b', re.IGNORECASE)
        
        # Year pattern
        year_pattern = re.compile(r'\b(19|20)\d{2}\b')
        
        # Institution patterns (common keywords)
        institution_keywords = ['university', 'college', 'institute', 'school']
        
        if education_text:
            lines = education_text.split('\n')
            current_entry = {}
            
            for line in lines:
                line = line.strip()
                if not line:
                    if current_entry:
                        education.append(current_entry)
                        current_entry = {}
                    continue
                
                # Check for degree
                degree_match = degree_pattern.search(line)
                if degree_match:
                    current_entry['degree'] = line[:100]  # First 100 chars as degree
                
                # Check for year
                year_match = year_pattern.search(line)
                if year_match:
                    current_entry['year'] = year_match.group()
                
                # Check for institution
                if any(keyword in line.lower() for keyword in institution_keywords):
                    current_entry['institution'] = line[:100]
            
            if current_entry:
                education.append(current_entry)
        
        return education if education else [{'degree': 'Not specified', 'institution': 'Not specified', 'year': 'N/A'}]
    
    def _extract_experience(self, text: str) -> List[Dict]:
        """Extract work experience information."""
        experience = []
        text_lower = text.lower()
        
        # Experience section patterns
        experience_patterns = [
            r'experience\s*:?\s*([^\n]+(?:\n[^\n]+){0,30})',
            r'work\s+experience\s*:?\s*([^\n]+(?:\n[^\n]+){0,30})',
            r'employment\s*:?\s*([^\n]+(?:\n[^\n]+){0,30})',
            r'professional\s+experience\s*:?\s*([^\n]+(?:\n[^\n]+){0,30})'
        ]
        
        experience_text = ""
        for pattern in experience_patterns:
            match = re.search(pattern, text_lower, re.IGNORECASE)
            if match:
                experience_text = text
                break
        
        if not experience_text:
            experience_text = text
        
        # Date patterns (MM/YYYY, YYYY-YYYY, etc.)
        date_pattern = re.compile(r'(\d{1,2}[/-]\d{4}|\d{4}[/-]\d{4}|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4})', re.IGNORECASE)
        
        # Role patterns
        role_keywords = ['engineer', 'developer', 'manager', 'analyst', 'consultant', 'specialist', 
                        'architect', 'lead', 'senior', 'junior', 'intern', 'director', 'coordinator']
        
        lines = text.split('\n')
        current_entry = {}
        in_experience_section = False
        
        for i, line in enumerate(lines):
            line_lower = line.lower()
            line_stripped = line.strip()
            
            # Detect experience section
            if any(keyword in line_lower for keyword in ['experience', 'employment', 'work history']):
                in_experience_section = True
                continue
            
            if not in_experience_section and i > 10:  # Skip header section
                in_experience_section = True
            
            if not line_stripped or len(line_stripped) < 3:
                if current_entry:
                    experience.append(current_entry)
                    current_entry = {}
                continue
            
            # Check for dates
            date_match = date_pattern.search(line)
            if date_match:
                current_entry['duration'] = date_match.group()
            
            # Check for role
            if any(keyword in line_lower for keyword in role_keywords):
                if 'role' not in current_entry:
                    current_entry['role'] = line_stripped[:100]
            
            # Check for company (usually before or after role)
            if 'company' not in current_entry and len(line_stripped.split()) <= 5:
                if not self.email_pattern.search(line) and not self.phone_pattern.search(line):
                    current_entry['company'] = line_stripped[:100]
            
            # Responsibilities (bullet points or longer descriptions)
            if line_stripped.startswith(('•', '-', '*')) or len(line_stripped) > 50:
                if 'responsibilities' not in current_entry:
                    current_entry['responsibilities'] = []
                current_entry['responsibilities'].append(line_stripped[:200])
        
        if current_entry:
            experience.append(current_entry)
        
        # If no structured experience found, create a summary entry
        if not experience:
            experience = [{
                'company': 'Not specified',
                'role': 'Not specified',
                'duration': 'N/A',
                'responsibilities': ['Experience details not found in structured format']
            }]
        
        return experience[:10]  # Limit to 10 most recent positions
