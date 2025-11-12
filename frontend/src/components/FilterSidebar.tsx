import { useState } from 'react';
import { Filter, X } from 'lucide-react';
import { Candidate } from '../utils/api';

interface FilterSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  candidates: Candidate[];
  onFilterChange: (filters: FilterState) => void;
}

export interface FilterState {
  minMatch: number;
  selectedSkills: string[];
  educationLevel: string;
  minExperience: number;
  maxExperience: number;
}

export default function FilterSidebar({ 
  isOpen, 
  onClose, 
  candidates, 
  onFilterChange 
}: FilterSidebarProps) {
  const [filters, setFilters] = useState<FilterState>({
    minMatch: 0,
    selectedSkills: [],
    educationLevel: 'all',
    minExperience: 0,
    maxExperience: 20,
  });

  // Extract unique skills from all candidates
  const allSkills = Array.from(
    new Set(candidates.flatMap(c => c.skills || []))
  ).sort();

  const handleFilterChange = (key: keyof FilterState, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const toggleSkill = (skill: string) => {
    const newSkills = filters.selectedSkills.includes(skill)
      ? filters.selectedSkills.filter(s => s !== skill)
      : [...filters.selectedSkills, skill];
    handleFilterChange('selectedSkills', newSkills);
  };

  const clearFilters = () => {
    const clearedFilters: FilterState = {
      minMatch: 0,
      selectedSkills: [],
      educationLevel: 'all',
      minExperience: 0,
      maxExperience: 20,
    };
    setFilters(clearedFilters);
    onFilterChange(clearedFilters);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-80 bg-white shadow-xl z-50 overflow-y-auto">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <Filter className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-800">Filters</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Match Percentage Slider */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Minimum Match: {filters.minMatch}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={filters.minMatch}
              onChange={(e) => handleFilterChange('minMatch', parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
          </div>

          {/* Skills Multi-select */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Skills ({filters.selectedSkills.length} selected)
            </label>
            <div className="max-h-48 overflow-y-auto space-y-2 border border-gray-200 rounded-lg p-3">
              {allSkills.length === 0 ? (
                <p className="text-sm text-gray-500">No skills available</p>
              ) : (
                allSkills.map(skill => (
                  <label
                    key={skill}
                    className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                  >
                    <input
                      type="checkbox"
                      checked={filters.selectedSkills.includes(skill)}
                      onChange={() => toggleSkill(skill)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{skill}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Education Level */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Education Level
            </label>
            <select
              value={filters.educationLevel}
              onChange={(e) => handleFilterChange('educationLevel', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Levels</option>
              <option value="bachelor">Bachelor's</option>
              <option value="master">Master's</option>
              <option value="phd">PhD</option>
            </select>
          </div>

          {/* Experience Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Years of Experience: {filters.minExperience} - {filters.maxExperience}
            </label>
            <div className="space-y-2">
              <input
                type="range"
                min="0"
                max="20"
                value={filters.minExperience}
                onChange={(e) => handleFilterChange('minExperience', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <input
                type="range"
                min="0"
                max="20"
                value={filters.maxExperience}
                onChange={(e) => handleFilterChange('maxExperience', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
          </div>

          {/* Clear Filters */}
          <button
            onClick={clearFilters}
            className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      </div>
    </div>
  );
}

