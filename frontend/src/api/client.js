import { isDemoMode, demoApi } from '../utils/demoStore';

const BASE_URL = '/api';

const getHeaders = (isMultipart = false) => {
  const token = localStorage.getItem('dcare_token');
  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!isMultipart) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
};

const handleResponse = async (res) => {
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const message = errorData.message || `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return res.json();
};

export const api = {
  // Real Server Auth (JWT -> Spring Boot + PostgreSQL + Redis)
  login: async (email, password) => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },
  register: async (payload) => {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res);
  },
  getCurrentUser: async () => {
    if (isDemoMode()) return demoApi.getCurrentUser();
    const res = await fetch(`${BASE_URL}/auth/me`, { headers: getHeaders() });
    return handleResponse(res);
  },
  logout: async () => {
    if (isDemoMode()) return true;
    const res = await fetch(`${BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: getHeaders()
    });
    return res.ok;
  },

  // Policies
  getPolicies: async () => {
    if (isDemoMode()) return demoApi.getPolicies();
    const res = await fetch(`${BASE_URL}/policies`, { headers: getHeaders() });
    return handleResponse(res);
  },

  // Claims
  getClaims: async () => {
    if (isDemoMode()) return demoApi.getClaims();
    const res = await fetch(`${BASE_URL}/claims`, { headers: getHeaders() });
    return handleResponse(res);
  },
  getClaimById: async (id) => {
    if (isDemoMode()) return demoApi.getClaimById(id);
    const res = await fetch(`${BASE_URL}/claims/${id}`, { headers: getHeaders() });
    return handleResponse(res);
  },
  createClaim: async (claimData) => {
    if (isDemoMode()) return demoApi.createClaim(claimData);
    const res = await fetch(`${BASE_URL}/claims`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(claimData)
    });
    return handleResponse(res);
  },
  evaluateClaimRisk: async (id) => {
    if (isDemoMode()) return demoApi.evaluateClaimRisk(id);
    const res = await fetch(`${BASE_URL}/claims/${id}/evaluate`, {
      method: 'POST',
      headers: getHeaders()
    });
    return handleResponse(res);
  },
  getRiskDetails: async (id) => {
    if (isDemoMode()) return demoApi.getRiskDetails(id);
    const res = await fetch(`${BASE_URL}/claims/${id}/risk`, { headers: getHeaders() });
    return handleResponse(res);
  },
  correctField: async (claimId, fieldName, correctedValue, note = '', fieldId = null) => {
    if (isDemoMode()) return demoApi.correctField(claimId, fieldName, correctedValue, note, fieldId);
    const body = { fieldName, correctedValue, note };
    if (fieldId) body.fieldId = fieldId;
    const res = await fetch(`${BASE_URL}/claims/${claimId}/fields/correct`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body)
    });
    return handleResponse(res);
  },

  // Documents
  uploadDocument: async (claimId, documentType, file) => {
    if (isDemoMode()) return demoApi.uploadDocument(claimId, documentType, file);
    const formData = new FormData();
    formData.append('documentType', documentType);
    formData.append('file', file);
    const res = await fetch(`${BASE_URL}/claims/${claimId}/documents`, {
      method: 'POST',
      headers: getHeaders(true),
      body: formData
    });
    return handleResponse(res);
  },
  getDocumentsForClaim: async (claimId) => {
    if (isDemoMode()) return demoApi.getDocumentsForClaim(claimId);
    const res = await fetch(`${BASE_URL}/claims/${claimId}/documents`, { headers: getHeaders() });
    return handleResponse(res);
  },
  getExtractedFields: async (claimId) => {
    if (isDemoMode()) return demoApi.getExtractedFields(claimId);
    const res = await fetch(`${BASE_URL}/claims/${claimId}/extraction`, { headers: getHeaders() });
    return handleResponse(res);
  },
  processDocument: async (docId) => {
    if (isDemoMode()) return {};
    const res = await fetch(`${BASE_URL}/documents/${docId}/process`, {
      method: 'POST',
      headers: getHeaders()
    });
    return handleResponse(res);
  },
  getDocumentDownloadUrl: (docId) => `${BASE_URL}/documents/download/${docId}`,
  openDocument: async (docId) => {
    if (isDemoMode()) return demoApi.openDocument(docId);
    const res = await fetch(`${BASE_URL}/documents/download/${docId}`, {
      headers: getHeaders(true)
    });
    if (!res.ok) {
      throw new Error(`Failed to open document (status ${res.status})`);
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => window.URL.revokeObjectURL(url), 60000);
  },

  // Reviews
  submitReview: async (claimId, decision, notes) => {
    if (isDemoMode()) return demoApi.submitReview(claimId, decision, notes);
    const res = await fetch(`${BASE_URL}/claims/${claimId}/review`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ decision, notes })
    });
    return handleResponse(res);
  },
  getReviews: async (claimId) => {
    if (isDemoMode()) return demoApi.getReviews(claimId);
    const res = await fetch(`${BASE_URL}/claims/${claimId}/reviews`, { headers: getHeaders() });
    return handleResponse(res);
  },

  // Analytics
  getAnalytics: async () => {
    if (isDemoMode()) return demoApi.getAnalytics();
    const res = await fetch(`${BASE_URL}/analytics/dashboard`, { headers: getHeaders() });
    return handleResponse(res);
  },

  // Audit Logs
  getAuditLogs: async () => {
    if (isDemoMode()) return demoApi.getAuditLogs();
    const res = await fetch(`${BASE_URL}/audit-logs`, { headers: getHeaders() });
    return handleResponse(res);
  },

  // Admin Management & Approvals
  getUsers: async () => {
    if (isDemoMode()) return demoApi.getUsers();
    const res = await fetch(`${BASE_URL}/admin/users`, { headers: getHeaders() });
    return handleResponse(res);
  },
  getPendingApprovals: async () => {
    if (isDemoMode()) return demoApi.getPendingApprovals();
    const res = await fetch(`${BASE_URL}/admin/pending-approvals`, { headers: getHeaders() });
    return handleResponse(res);
  },
  approveUser: async (userId) => {
    if (isDemoMode()) return demoApi.approveUser(userId);
    const res = await fetch(`${BASE_URL}/admin/users/${userId}/approve`, {
      method: 'POST',
      headers: getHeaders()
    });
    return handleResponse(res);
  },
  rejectUser: async (userId) => {
    if (isDemoMode()) return demoApi.rejectUser(userId);
    const res = await fetch(`${BASE_URL}/admin/users/${userId}/reject`, {
      method: 'POST',
      headers: getHeaders()
    });
    return handleResponse(res);
  },
  toggleUserStatus: async (userId) => {
    if (isDemoMode()) return demoApi.toggleUserStatus(userId);
    const res = await fetch(`${BASE_URL}/admin/users/${userId}/toggle-status`, {
      method: 'PATCH',
      headers: getHeaders()
    });
    return handleResponse(res);
  }
};
