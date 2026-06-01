import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout:1800000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
API.interceptors.request.use(
  (config) => {
    console.log(`[API Request] ${config.method.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error("[API Request Error]", error);
    return Promise.reject(error);
  }
);

// Response interceptor
API.interceptors.response.use(
  (response) => {
    console.log(`[API Response] ${response.status} - ${response.config.url}`);
    return response;
  },
  (error) => {
    if (error.response) {
      console.error("[API Response Error]", {
        status: error.response.status,
        data: error.response.data,
        url: error.config?.url,
      });
    }
    return Promise.reject(error);
  }
);

// =====================================================
// UPLOAD ENDPOINTS
// =====================================================

export const uploadFiles = (formData, onProgress) => {
  return API.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: onProgress,
  });
};

// =====================================================
// DETECTION ENDPOINTS
// =====================================================

export const getDetections = (params = {}) => {
  return API.get("/detections", { params });
};

export const getDetectionById = (id) => {
  return API.get(`/detections/${id}`);
};

export const deleteDetection = (id) => {
  return API.delete(`/detections/${id}`);
};

export const batchDeleteDetections = (detectionIds) => {
  return API.post("/detections/batch-delete", { detection_ids: detectionIds });
};

// =====================================================
// STATISTICS ENDPOINTS
// =====================================================

export const getStatistics = () => {
  return API.get("/statistics");
};

export const getDashboardStats = () => {
  return API.get("/dashboard");
};

// =====================================================
// LOCATION/GPS ENDPOINTS
// =====================================================

export const getLocations = () => {
  return API.get("/locations");
};

export const getMapLocations = () => {
  return API.get("/map/locations");
};

// =====================================================
// EXPORT ENDPOINTS
// =====================================================

export const downloadCSV = () => {
  return API.get("/export/csv", { responseType: 'blob' });
};

export const downloadZip = (detectionIds) => {
  return API.post("/download-zip", { detection_ids: detectionIds }, {
    responseType: 'blob'
  });
};

export const downloadFilteredCSV = (filters) => {
  return API.post("/export/filtered-csv", filters, {
    responseType: 'blob'
  });
};

// =====================================================
// IMAGE ENDPOINTS
// =====================================================

export const getImageUrl = (imagePath) => {
  return `${API_BASE_URL}${imagePath}`;
};

export const getScreenshot = (detectionId) => {
  return API.get(`/screenshots/${detectionId}`, { responseType: 'blob' });
};

// =====================================================
// PROCESSING ENDPOINTS
// =====================================================

export const getProcessingStatus = (taskId) => {
  return API.get(`/processing/${taskId}/status`);
};

// =====================================================
// HEALTH CHECK
// =====================================================

export const healthCheck = () => {
  return API.get("/health");
};

// =====================================================
// DEFAULT EXPORT
// =====================================================

export default API;