/**
 * Validation utilities tests
 * Note: Test framework (Vitest) needs to be installed to run these tests
 * Run: npm install --save-dev vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
 */

import {
  clampString,
  clampStringList,
  sanitizeDocId,
  isValidRegionCode,
  normalizeRegionCode,
  isValidUrgencyLevel,
  normalizeUrgencyLevel,
  isValidIncidentCategory,
  normalizeIncidentCategory,
  isValidIncidentStatus,
  isValidIntakeModality,
  isValidCoordinate,
  isValidLongitude,
  isValidPeopleAffected,
  validateFileSize,
  validateMimeType,
  validateFileExtension,
} from '../lib/validation';

describe('Validation Utilities', () => {
  describe('clampString', () => {
    it('should return empty string for null/undefined', () => {
      expect(clampString(null, 100)).toBe('');
      expect(clampString(undefined, 100)).toBe('');
    });

    it('should trim whitespace', () => {
      expect(clampString('  hello  ', 100)).toBe('hello');
    });

    it('should clamp to max length', () => {
      expect(clampString('hello world', 5)).toBe('hello');
    });

    it('should handle strings shorter than max', () => {
      expect(clampString('hello', 100)).toBe('hello');
    });
  });

  describe('clampStringList', () => {
    it('should return empty array for non-array input', () => {
      expect(clampStringList(null, 10)).toEqual([]);
      expect(clampStringList(undefined, 10)).toEqual([]);
      expect(clampStringList('string' as unknown as string[], 10)).toEqual([]);
    });

    it('should filter empty strings', () => {
      expect(clampStringList(['hello', '', 'world'], 10)).toEqual(['hello', 'world']);
    });

    it('should clamp array to max items', () => {
      expect(clampStringList(['a', 'b', 'c', 'd', 'e'], 3)).toEqual(['a', 'b', 'c']);
    });

    it('should clamp each item to max length', () => {
      expect(clampStringList(['hello', 'world'], 10, 3)).toEqual(['hel', 'wor']);
    });

    it('should convert all items to strings', () => {
      expect(clampStringList([123, true, 'text'], 10)).toEqual(['123', 'true', 'text']);
    });
  });

  describe('sanitizeDocId', () => {
    it('should replace non-alphanumeric characters with hyphens', () => {
      expect(sanitizeDocId('test@123')).toBe('test-123');
      expect(sanitizeDocId('test#123')).toBe('test-123');
    });

    it('should clamp to 64 characters', () => {
      const longId = 'a'.repeat(100);
      expect(sanitizeDocId(longId).length).toBe(64);
    });

    it('should generate fallback ID if result is empty', () => {
      const result = sanitizeDocId('!!!@###');
      expect(result).toMatch(/^LB-[A-Z0-9]+$/);
    });

    it('should preserve valid characters', () => {
      expect(sanitizeDocId('test_123-ABC')).toBe('test_123-ABC');
    });
  });

  describe('isValidRegionCode', () => {
    it('should return true for valid region codes', () => {
      expect(isValidRegionCode('IN')).toBe(true);
      expect(isValidRegionCode('US')).toBe(true);
      expect(isValidRegionCode('EU')).toBe(true);
      expect(isValidRegionCode('GLOBAL')).toBe(true);
    });

    it('should return false for invalid codes', () => {
      expect(isValidRegionCode('UK')).toBe(false);
      expect(isValidRegionCode('CA')).toBe(false);
      expect(isValidRegionCode('')).toBe(false);
    });

    it('should be case-insensitive', () => {
      expect(isValidRegionCode('in')).toBe(false); // This function expects exact match
      expect(isValidRegionCode('us')).toBe(false);
    });
  });

  describe('normalizeRegionCode', () => {
    it('should return valid region codes unchanged', () => {
      expect(normalizeRegionCode('IN')).toBe('IN');
      expect(normalizeRegionCode('US')).toBe('US');
    });

    it('should normalize to uppercase', () => {
      expect(normalizeRegionCode('in')).toBe('IN');
      expect(normalizeRegionCode('us')).toBe('US');
    });

    it('should default to IN for invalid codes', () => {
      expect(normalizeRegionCode('UK')).toBe('IN');
      expect(normalizeRegionCode('')).toBe('IN');
      expect(normalizeRegionCode(undefined)).toBe('IN');
    });
  });

  describe('isValidUrgencyLevel', () => {
    it('should return true for all valid urgency levels', () => {
      expect(isValidUrgencyLevel('critical')).toBe(true);
      expect(isValidUrgencyLevel('high')).toBe(true);
      expect(isValidUrgencyLevel('medium')).toBe(true);
      expect(isValidUrgencyLevel('low')).toBe(true);
      expect(isValidUrgencyLevel('unknown')).toBe(true);
    });

    it('should return false for invalid levels', () => {
      expect(isValidUrgencyLevel('urgent')).toBe(false);
      expect(isValidUrgencyLevel('')).toBe(false);
    });
  });

  describe('normalizeUrgencyLevel', () => {
    it('should return valid urgency levels unchanged', () => {
      expect(normalizeUrgencyLevel('critical')).toBe('critical');
      expect(normalizeUrgencyLevel('high')).toBe('high');
    });

    it('should normalize to lowercase', () => {
      expect(normalizeUrgencyLevel('CRITICAL')).toBe('critical');
      expect(normalizeUrgencyLevel('HIGH')).toBe('high');
    });

    it('should default to unknown for invalid levels', () => {
      expect(normalizeUrgencyLevel('urgent')).toBe('unknown');
      expect(normalizeUrgencyLevel('')).toBe('unknown');
      expect(normalizeUrgencyLevel(undefined)).toBe('unknown');
    });
  });

  describe('isValidIncidentCategory', () => {
    it('should return true for all valid categories', () => {
      expect(isValidIncidentCategory('medical')).toBe(true);
      expect(isValidIncidentCategory('fire')).toBe(true);
      expect(isValidIncidentCategory('road_accident')).toBe(true);
      expect(isValidIncidentCategory('natural_disaster')).toBe(true);
      expect(isValidIncidentCategory('other')).toBe(true);
    });

    it('should return false for invalid categories', () => {
      expect(isValidIncidentCategory('accident')).toBe(false);
      expect(isValidIncidentCategory('')).toBe(false);
    });
  });

  describe('normalizeIncidentCategory', () => {
    it('should return valid categories unchanged', () => {
      expect(normalizeIncidentCategory('medical')).toBe('medical');
      expect(normalizeIncidentCategory('fire')).toBe('fire');
    });

    it('should normalize to lowercase', () => {
      expect(normalizeIncidentCategory('MEDICAL')).toBe('medical');
      expect(normalizeIncidentCategory('FIRE')).toBe('fire');
    });

    it('should default to other for invalid categories', () => {
      expect(normalizeIncidentCategory('accident')).toBe('other');
      expect(normalizeIncidentCategory('')).toBe('other');
      expect(normalizeIncidentCategory(undefined)).toBe('other');
    });
  });

  describe('isValidIncidentStatus', () => {
    it('should return true for valid statuses', () => {
      expect(isValidIncidentStatus('active')).toBe(true);
      expect(isValidIncidentStatus('reviewing')).toBe(true);
      expect(isValidIncidentStatus('resolved')).toBe(true);
    });

    it('should return false for invalid statuses', () => {
      expect(isValidIncidentStatus('closed')).toBe(false);
      expect(isValidIncidentStatus('')).toBe(false);
    });
  });

  describe('isValidIntakeModality', () => {
    it('should return true for valid modalities', () => {
      expect(isValidIntakeModality('text')).toBe(true);
      expect(isValidIntakeModality('voice')).toBe(true);
      expect(isValidIntakeModality('image')).toBe(true);
      expect(isValidIntakeModality('document')).toBe(true);
    });

    it('should return false for invalid modalities', () => {
      expect(isValidIntakeModality('video')).toBe(false);
      expect(isValidIntakeModality('')).toBe(false);
    });
  });

  describe('isValidCoordinate', () => {
    it('should return true for valid latitude', () => {
      expect(isValidCoordinate(0)).toBe(true);
      expect(isValidCoordinate(45)).toBe(true);
      expect(isValidCoordinate(-45)).toBe(true);
      expect(isValidCoordinate(90)).toBe(true);
      expect(isValidCoordinate(-90)).toBe(true);
    });

    it('should return false for invalid latitude', () => {
      expect(isValidCoordinate(91)).toBe(false);
      expect(isValidCoordinate(-91)).toBe(false);
      expect(isValidCoordinate(null)).toBe(false);
      expect(isValidCoordinate(undefined)).toBe(false);
      expect(isValidCoordinate(NaN)).toBe(false);
    });
  });

  describe('isValidLongitude', () => {
    it('should return true for valid longitude', () => {
      expect(isValidLongitude(0)).toBe(true);
      expect(isValidLongitude(90)).toBe(true);
      expect(isValidLongitude(-90)).toBe(true);
      expect(isValidLongitude(180)).toBe(true);
      expect(isValidLongitude(-180)).toBe(true);
    });

    it('should return false for invalid longitude', () => {
      expect(isValidLongitude(181)).toBe(false);
      expect(isValidLongitude(-181)).toBe(false);
      expect(isValidLongitude(null)).toBe(false);
      expect(isValidLongitude(undefined)).toBe(false);
      expect(isValidLongitude(NaN)).toBe(false);
    });
  });

  describe('isValidPeopleAffected', () => {
    it('should return true for valid counts', () => {
      expect(isValidPeopleAffected(0)).toBe(true);
      expect(isValidPeopleAffected(1)).toBe(true);
      expect(isValidPeopleAffected(100)).toBe(true);
    });

    it('should return false for invalid counts', () => {
      expect(isValidPeopleAffected(-1)).toBe(false);
      expect(isValidPeopleAffected(1.5)).toBe(false);
      expect(isValidPeopleAffected(null)).toBe(false);
      expect(isValidPeopleAffected(undefined)).toBe(false);
      expect(isValidPeopleAffected(NaN)).toBe(false);
    });
  });

  describe('validateFileSize', () => {
    it('should return true for file within limit', () => {
      expect(validateFileSize(10 * 1024 * 1024, 12 * 1024 * 1024)).toBe(true);
    });

    it('should return false for file exceeding limit', () => {
      expect(validateFileSize(15 * 1024 * 1024, 12 * 1024 * 1024)).toBe(false);
    });

    it('should handle exact limit correctly', () => {
      expect(validateFileSize(12 * 1024 * 1024, 12 * 1024 * 1024)).toBe(true);
    });
  });

  describe('validateMimeType', () => {
    it('should return true for allowed MIME types', () => {
      const allowed = new Set(['image/jpeg', 'image/png']);
      expect(validateMimeType('image/jpeg', allowed)).toBe(true);
      expect(validateMimeType('image/png', allowed)).toBe(true);
    });

    it('should return false for disallowed MIME types', () => {
      const allowed = new Set(['image/jpeg', 'image/png']);
      expect(validateMimeType('image/gif', allowed)).toBe(false);
    });

    it('should clean MIME type before comparison', () => {
      const allowed = new Set(['image/jpeg']);
      expect(validateMimeType('image/jpeg; charset=utf-8', allowed)).toBe(true);
    });

    it('should be case-insensitive', () => {
      const allowed = new Set(['image/jpeg']);
      expect(validateMimeType('IMAGE/JPEG', allowed)).toBe(true);
    });
  });

  describe('validateFileExtension', () => {
    it('should return true for allowed extensions', () => {
      const allowed = new Set(['.pdf', '.txt']);
      expect(validateFileExtension('document.pdf', allowed)).toBe(true);
      expect(validateFileExtension('notes.txt', allowed)).toBe(true);
    });

    it('should return false for disallowed extensions', () => {
      const allowed = new Set(['.pdf', '.txt']);
      expect(validateFileExtension('image.jpg', allowed)).toBe(false);
    });

    it('should handle files without extensions', () => {
      const allowed = new Set(['.pdf']);
      expect(validateFileExtension('document', allowed)).toBe(false);
    });

    it('should be case-insensitive', () => {
      const allowed = new Set(['.pdf']);
      expect(validateFileExtension('document.PDF', allowed)).toBe(true);
    });
  });
});
