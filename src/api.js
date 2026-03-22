/**
 * API Service for Handwriting Recognition
 * Handles communication with Flask backend server
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Configuration for API requests
const API_CONFIG = {
  headers: {
    'Accept': 'application/json',
  },
  timeout: 30000, // 30 seconds
};

/**
 * Check if the server is healthy
 */
export const checkServerHealth = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      ...API_CONFIG,
    });
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    return {
      success: false,
      error: `Server health check failed: ${error.message}`,
    };
  }
};

/**
 * Analyze handwriting from canvas (image blob)
 * @param {Blob} imageBlob - Image blob from canvas
 * @param {string} characterName - Name of the character being analyzed
 * @returns {Promise<Object>} Analysis result
 */
export const analyzeCanvasDrawing = async (imageBlob, characterName = '') => {
  try {
    const formData = new FormData();
    formData.append('image', imageBlob, 'drawing.png');
    
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      body: formData,
      timeout: API_CONFIG.timeout,
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Analysis failed');
    }
    
    return {
      success: true,
      data,
      source: 'model',
    };
  } catch (error) {
    console.error('Canvas analysis error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Analyze handwriting from uploaded file
 * @param {File} file - Image file from upload
 * @returns {Promise<Object>} Analysis result
 */
export const analyzeUploadedImage = async (file) => {
  try {
    // Validate file
    if (!file) {
      throw new Error('No file provided');
    }
    
    const validTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/bmp'];
    if (!validTypes.includes(file.type)) {
      throw new Error(`Invalid file type: ${file.type}`);
    }
    
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error('File size exceeds 10MB limit');
    }
    
    const formData = new FormData();
    formData.append('image', file);
    
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      body: formData,
      timeout: API_CONFIG.timeout,
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Analysis failed');
    }
    
    return {
      success: true,
      data,
      source: 'model',
    };
  } catch (error) {
    console.error('Upload analysis error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Analyze multiple images at once
 * @param {File[]} files - Array of image files
 * @returns {Promise<Object>} Batch analysis result
 */
export const batchAnalyzeImages = async (files) => {
  try {
    if (!files || files.length === 0) {
      throw new Error('No files provided');
    }
    
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });
    
    const response = await fetch(`${API_BASE_URL}/batch-analyze`, {
      method: 'POST',
      body: formData,
      timeout: API_CONFIG.timeout,
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Batch analysis failed');
    }
    
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('Batch analysis error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Get supported image formats and constraints
 */
export const getSupportedFormats = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/supported-formats`, {
      method: 'GET',
      ...API_CONFIG,
    });
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to get supported formats: ${error.message}`,
    };
  }
};

/**
 * Convert canvas drawing to blob for upload
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @returns {Promise<Blob>} Image blob
 */
export const canvasToBlob = (canvas) => {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to convert canvas to blob'));
      }
    }, 'image/png');
  });
};

/**
 * Retry API call with exponential backoff
 * @param {Function} apiCall - API function to call
 * @param {number} maxRetries - Maximum number of retries
 * @param {number} initialDelay - Initial delay in ms
 */
export const retryApiCall = async (apiCall, maxRetries = 3, initialDelay = 1000) => {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await apiCall();
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, i);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
};

export default {
  checkServerHealth,
  analyzeCanvasDrawing,
  analyzeUploadedImage,
  batchAnalyzeImages,
  getSupportedFormats,
  canvasToBlob,
  retryApiCall,
};
