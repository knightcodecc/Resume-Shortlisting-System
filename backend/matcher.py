"""
Matching algorithm using TF-IDF vectorization and cosine similarity.
Implements weighted scoring for skills, experience, education, and keywords.
"""
import re
from typing import Dict, List, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ResumeMatcher:
    """Match resumes against job descriptions using TF-IDF and weighted scoring."""
    
    def __init__(self):
        self.vectorizer = TfidfVectorizer(
            max_features=5000,
            stop_words='english',
            ngram_range=(1, 2),
            min_df=1,
            max_df=0.95
        )
    
    def calculate_match(self, job_description: str, resume_data: Dict) -> Dict:
        """
        Calculate match score between job description and resume.
        
        Args:
            job_description: Job description text
            resume_data: Parsed resume data dictionary
            
        Returns:
            Dictionary with match scores and details
        """
        try:
            # Validate inputs
            if not job_description or not isinstance(job_description, str):
                logger.warning("Invalid job description provided")
                job_description = ""
            
            if not resume_data or not isinstance(resume_data, dict):
                logger.warning("Invalid resume data provided")
                resume_data = {}
            
            # Extract components for weighted scoring
            skills_score = self._calculate_skills_match(job_description, resume_data.get('skills', []))
            experience_score = self._calculate_experience_match(job_description, resume_data.get('work_experience', []))
            education_score = self._calculate_education_match(job_description, resume_data.get('education', []))
            keyword_score = self._calculate_keyword_match(job_description, resume_data.get('raw_text', ''))
            
            # Ensure all scores are valid numbers
            skills_score = float(skills_score) if isinstance(skills_score, (int, float)) and not np.isnan(skills_score) else 0.0
            experience_score = float(experience_score) if isinstance(experience_score, (int, float)) and not np.isnan(experience_score) else 0.0
            education_score = float(education_score) if isinstance(education_score, (int, float)) and not np.isnan(education_score) else 0.0
            keyword_score = float(keyword_score) if isinstance(keyword_score, (int, float)) and not np.isnan(keyword_score) else 0.0
            
            # Weighted final score
            # Skills: 40%, Experience: 30%, Education: 20%, Keywords: 10%
            final_score = (
                skills_score * 0.40 +
                experience_score * 0.30 +
                education_score * 0.20 +
                keyword_score * 0.10
            )
            
            # Ensure final score is valid
            final_score = float(final_score) if not np.isnan(final_score) else 0.0
            final_score = max(0.0, min(1.0, final_score))
            
            # Get matched and missing skills
            matched_skills, missing_skills = self._analyze_skills(job_description, resume_data.get('skills', []))
            
            return {
                'match_percentage': round(final_score * 100, 2),
                'skills_match_score': round(skills_score * 100, 2),
                'experience_score': round(experience_score * 100, 2),
                'education_score': round(education_score * 100, 2),
                'keyword_score': round(keyword_score * 100, 2),
                'matched_skills': matched_skills if isinstance(matched_skills, list) else [],
                'missing_skills': missing_skills if isinstance(missing_skills, list) else [],
                'match_details': {
                    'skills_breakdown': {
                        'matched': matched_skills if isinstance(matched_skills, list) else [],
                        'missing': missing_skills if isinstance(missing_skills, list) else [],
                        'score': round(skills_score * 100, 2)
                    },
                    'experience_relevance': round(experience_score * 100, 2),
                    'education_fit': round(education_score * 100, 2),
                    'keyword_alignment': round(keyword_score * 100, 2)
                }
            }
        except Exception as e:
            logger.error(f"Error calculating match: {str(e)}", exc_info=True)
            return {
                'match_percentage': 0.0,
                'skills_match_score': 0.0,
                'experience_score': 0.0,
                'education_score': 0.0,
                'keyword_score': 0.0,
                'matched_skills': [],
                'missing_skills': [],
                'match_details': {}
            }
    
    def _calculate_skills_match(self, job_description: str, resume_skills: List[str]) -> float:
        """Calculate skills match score (0-1)."""
        if not resume_skills:
            return 0.0
        
        job_lower = job_description.lower()
        resume_skills_lower = [skill.lower() for skill in resume_skills]
        
        # Extract skills from job description
        job_skills = self._extract_skills_from_text(job_description)
        
        if not job_skills:
            return 0.0
        
        # Count matches
        matched_count = 0
        for job_skill in job_skills:
            for resume_skill in resume_skills_lower:
                if job_skill.lower() in resume_skill or resume_skill in job_skill.lower():
                    matched_count += 1
                    break
        
        # Normalize score
        score = min(matched_count / len(job_skills), 1.0)
        return score
    
    def _calculate_experience_match(self, job_description: str, work_experience: List[Dict]) -> float:
        """Calculate experience relevance score (0-1)."""
        if not work_experience:
            return 0.0
        
        job_lower = job_description.lower()
        
        # Extract experience requirements from job description
        experience_keywords = self._extract_experience_keywords(job_description)
        
        # Check experience duration
        total_years = self._calculate_total_years(work_experience)
        required_years = self._extract_required_years(job_description)
        
        # Score based on years of experience
        years_score = 1.0
        if required_years > 0:
            if total_years >= required_years:
                years_score = 1.0
            else:
                years_score = max(0.0, total_years / required_years)
        
        # Score based on role relevance
        role_score = 0.0
        for exp in work_experience:
            role_text = (exp.get('role', '') + ' ' + ' '.join(exp.get('responsibilities', []))).lower()
            for keyword in experience_keywords:
                if keyword in role_text:
                    role_score += 0.2
                    break
        
        role_score = min(role_score, 1.0)
        
        # Combined score
        return (years_score * 0.6 + role_score * 0.4)
    
    def _calculate_education_match(self, job_description: str, education: List[Dict]) -> float:
        """Calculate education fit score (0-1)."""
        if not education:
            return 0.0
        
        job_lower = job_description.lower()
        
        # Extract education requirements
        required_degrees = self._extract_education_requirements(job_description)
        
        if not required_degrees:
            return 0.5  # Neutral score if no requirements specified
        
        # Check if candidate has required degree
        for edu in education:
            degree_text = edu.get('degree', '').lower()
            for required in required_degrees:
                if required.lower() in degree_text:
                    return 1.0
        
        return 0.0
    
    def _calculate_keyword_match(self, job_description: str, resume_text: str) -> float:
        """Calculate keyword alignment using TF-IDF cosine similarity (0-1)."""
        if not resume_text or not job_description:
            return 0.0
        
        # Ensure we have enough text for meaningful comparison
        if len(job_description.strip()) < 10 or len(resume_text.strip()) < 10:
            return 0.0
        
        try:
            # Combine texts for vectorization
            texts = [job_description, resume_text]
            
            # Fit and transform
            tfidf_matrix = self.vectorizer.fit_transform(texts)
            
            # Check if we got valid vectors
            if tfidf_matrix.shape[0] < 2:
                return 0.0
            
            # Calculate cosine similarity
            similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
            
            # Handle NaN or invalid values
            if not isinstance(similarity, (int, float)) or np.isnan(similarity):
                return 0.0
            
            return max(0.0, min(1.0, float(similarity)))
        except ValueError as e:
            # Handle empty vocabulary or other vectorization errors
            logger.warning(f"TF-IDF vectorization error: {str(e)}")
            return 0.0
        except Exception as e:
            logger.error(f"Error in keyword match: {str(e)}")
            return 0.0
    
    def _extract_skills_from_text(self, text: str) -> List[str]:
        """Extract skills mentioned in text."""
        # Common tech skills
        skill_keywords = [
            'python', 'java', 'javascript', 'react', 'node.js', 'angular', 'vue', 'typescript',
            'sql', 'mongodb', 'postgresql', 'mysql', 'docker', 'kubernetes', 'aws', 'azure',
            'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'flask', 'django',
            'fastapi', 'express', 'spring', 'html', 'css', 'git', 'linux', 'bash'
        ]
        
        text_lower = text.lower()
        found_skills = []
        
        for skill in skill_keywords:
            if skill in text_lower:
                found_skills.append(skill)
        
        return found_skills
    
    def _extract_experience_keywords(self, text: str) -> List[str]:
        """Extract experience-related keywords."""
        keywords = []
        text_lower = text.lower()
        
        # Role keywords
        role_keywords = ['engineer', 'developer', 'programmer', 'architect', 'manager', 
                        'analyst', 'consultant', 'specialist', 'lead', 'senior']
        
        for keyword in role_keywords:
            if keyword in text_lower:
                keywords.append(keyword)
        
        return keywords
    
    def _calculate_total_years(self, work_experience: List[Dict]) -> float:
        """Calculate total years of experience."""
        total_years = 0.0
        
        for exp in work_experience:
            duration = exp.get('duration', '')
            # Try to extract years from duration string
            years = self._parse_duration_to_years(duration)
            total_years += years
        
        return total_years
    
    def _parse_duration_to_years(self, duration: str) -> float:
        """Parse duration string to years."""
        if not duration:
            return 0.0
        
        # Pattern: YYYY-YYYY or MM/YYYY - MM/YYYY
        year_pattern = re.compile(r'(\d{4})')
        years = year_pattern.findall(duration)
        
        if len(years) >= 2:
            try:
                start_year = int(years[0])
                end_year = int(years[1])
                return max(0.0, (end_year - start_year))
            except:
                pass
        
        # Pattern: "X years" or "X+ years"
        year_match = re.search(r'(\d+)\+?\s*years?', duration.lower())
        if year_match:
            return float(year_match.group(1))
        
        return 0.0
    
    def _extract_required_years(self, text: str) -> int:
        """Extract required years of experience from job description."""
        # Patterns: "3+ years", "5 years experience", etc.
        patterns = [
            r'(\d+)\+?\s*years?\s+experience',
            r'(\d+)\+?\s*years?\s+of\s+experience',
            r'minimum\s+of\s+(\d+)\s+years?',
            r'at\s+least\s+(\d+)\s+years?'
        ]
        
        text_lower = text.lower()
        for pattern in patterns:
            match = re.search(pattern, text_lower)
            if match:
                try:
                    return int(match.group(1))
                except:
                    pass
        
        return 0
    
    def _extract_education_requirements(self, text: str) -> List[str]:
        """Extract education requirements from job description."""
        requirements = []
        text_lower = text.lower()
        
        degree_keywords = ['bachelor', 'master', 'phd', 'doctorate', 'mba', 
                          'bs', 'ba', 'ms', 'ma', 'bsc', 'msc', 'degree']
        
        for keyword in degree_keywords:
            if keyword in text_lower:
                requirements.append(keyword)
        
        return requirements
    
    def _analyze_skills(self, job_description: str, resume_skills: List[str]) -> Tuple[List[str], List[str]]:
        """Analyze which skills match and which are missing."""
        job_skills = self._extract_skills_from_text(job_description)
        resume_skills_lower = [skill.lower() for skill in resume_skills]
        
        matched = []
        missing = []
        
        for job_skill in job_skills:
            found = False
            for resume_skill in resume_skills_lower:
                if job_skill.lower() in resume_skill or resume_skill in job_skill.lower():
                    matched.append(job_skill.title())
                    found = True
                    break
            if not found:
                missing.append(job_skill.title())
        
        return matched, missing

