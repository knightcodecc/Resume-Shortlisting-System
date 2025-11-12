# Sample Data for Testing

This directory contains sample resumes and job descriptions for testing the Resume Shortlisting System.

## Sample Job Description

See `sample_job_description.txt` for a sample Software Engineer job description.

## Sample Resumes

To test the system, you can create sample resumes with the following information:

### Candidate 1: Senior Python Developer (High Match)
- Name: John Smith
- Email: john.smith@email.com
- Phone: (555) 123-4567
- Skills: Python, React, JavaScript, PostgreSQL, Docker, AWS, FastAPI, Git, Linux
- Education: Bachelor's in Computer Science, State University, 2015
- Experience: 
  - Senior Software Engineer at Tech Corp (2018-2023)
  - Software Engineer at StartupXYZ (2015-2018)

### Candidate 2: Full Stack Developer (Medium Match)
- Name: Sarah Johnson
- Email: sarah.j@email.com
- Phone: (555) 234-5678
- Skills: JavaScript, React, Node.js, MongoDB, Express, Git
- Education: Bachelor's in Software Engineering, Tech Institute, 2017
- Experience:
  - Full Stack Developer at WebDev Inc (2019-2023)
  - Junior Developer at SmallBiz (2017-2019)

### Candidate 3: Data Scientist (Low Match)
- Name: Michael Chen
- Email: michael.chen@email.com
- Phone: (555) 345-6789
- Skills: Python, Machine Learning, TensorFlow, Pandas, NumPy, SQL
- Education: Master's in Data Science, University ABC, 2019
- Experience:
  - Data Scientist at Analytics Co (2020-2023)
  - Research Assistant (2019-2020)

### Candidate 4: Frontend Specialist (Medium-High Match)
- Name: Emily Davis
- Email: emily.davis@email.com
- Phone: (555) 456-7890
- Skills: React, JavaScript, TypeScript, HTML, CSS, Tailwind, Git, Docker
- Education: Bachelor's in Computer Science, State College, 2018
- Experience:
  - Frontend Developer at DesignStudio (2020-2023)
  - UI Developer at CreativeAgency (2018-2020)

### Candidate 5: Backend Engineer (High Match)
- Name: David Wilson
- Email: david.wilson@email.com
- Phone: (555) 567-8901
- Skills: Python, FastAPI, Flask, PostgreSQL, Docker, AWS, Linux, Git, REST APIs
- Education: Bachelor's in CS, Tech University, 2016
- Experience:
  - Backend Engineer at CloudServices (2019-2023)
  - Software Developer at DevShop (2016-2019)

## Creating Test Resumes

You can create simple PDF or DOCX files with the above information to test the system. The parser will extract:
- Name, email, phone
- Skills
- Education (degree, institution, year)
- Work experience (company, role, duration, responsibilities)

## Testing Instructions

1. Start the backend server (see main README)
2. Start the frontend development server
3. Upload the sample resumes using the upload zone
4. Paste the sample job description
5. Click "Analyze Candidates" to see the matching results

