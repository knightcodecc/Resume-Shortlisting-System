import { useState } from 'react';
import { FileText, Save } from 'lucide-react';
import { createJobDescription, JobDescription } from '../utils/api';

interface JobDescriptionInputProps {
  onJobDescriptionSet: (description: string) => void;
  onJobDescriptionSaved?: (jobDescription: JobDescription) => void;
}

export default function JobDescriptionInput({ 
  onJobDescriptionSet, 
  onJobDescriptionSaved 
}: JobDescriptionInputProps) {
  const [description, setDescription] = useState('');
  const [title, setTitle] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!description.trim()) return;

    setSaving(true);
    try {
      const jobDesc = await createJobDescription(description, title || undefined);
      if (onJobDescriptionSaved) {
        onJobDescriptionSaved(jobDesc);
      }
      alert('Job description saved successfully!');
    } catch (error) {
      console.error('Error saving job description:', error);
      alert('Failed to save job description');
    } finally {
      setSaving(false);
    }
  };

  const handleAnalyze = () => {
    if (description.trim()) {
      onJobDescriptionSet(description);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center space-x-2 mb-4">
        <FileText className="h-5 w-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-gray-800">Job Description</h2>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Job Title (Optional)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Senior Software Engineer"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Job Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onFocus={() => setIsExpanded(true)}
            placeholder="Paste or type the job description here. Include required skills, qualifications, experience level, and education requirements..."
            rows={isExpanded ? 8 : 4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
          />
          <p className="mt-2 text-xs text-gray-500">
            {description.length} characters
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleAnalyze}
            disabled={!description.trim()}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            Analyze Candidates
          </button>
          <button
            onClick={handleSave}
            disabled={!description.trim() || saving}
            className="px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

