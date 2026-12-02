// API client service for BuildWise AI
import type {
  HealthResponse,
  DocumentItem,
  DocumentStats,
  DocumentPreviewResponse,
  ChatMessage,
  ConversationSummary,
  ConcreteResult,
  BrickworkResult,
  PlasteringResult,
  SteelResult,
  Project,
  InspectionReport,
} from '../types';

const ROOT_BASE = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8000';
const API_BASE = `${ROOT_BASE}/api`;

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(`${ROOT_BASE}/health`);
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

export async function fetchDashboardStats() {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error('Failed to load dashboard stats');
  return res.json();
}

export async function fetchDocuments(category?: string, search?: string) {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.append('category', category);
  if (search) params.append('search', search);

  const res = await fetch(`${API_BASE}/documents/?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to load documents');
  return res.json();
}

export async function fetchDocumentStats(): Promise<DocumentStats> {
  const res = await fetch(`${API_BASE}/documents/stats`);
  if (!res.ok) throw new Error('Failed to load document statistics');
  return res.json();
}

export async function previewDocument(id: string, page?: number): Promise<DocumentPreviewResponse> {
  const params = page ? `?page=${page}` : '';
  const res = await fetch(`${API_BASE}/documents/${id}/preview${params}`);
  if (!res.ok) throw new Error('Failed to preview document');
  return res.json();
}

export async function uploadDocument(formData: FormData, adminKey: string): Promise<DocumentItem> {
  const res = await fetch(`${API_BASE}/documents/upload`, {
    method: 'POST',
    headers: { 'X-Admin-Key': adminKey },
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(err.detail || 'Upload failed');
  }
  return res.json();
}

export async function loadDemoCorpus(adminKey: string): Promise<DocumentItem> {
  const res = await fetch(`${API_BASE}/documents/load-demo`, {
    method: 'POST',
    headers: { 'X-Admin-Key': adminKey },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to load demo corpus' }));
    throw new Error(err.detail || 'Failed to load demo corpus');
  }
  return res.json();
}

export async function reindexDocument(id: string, adminKey: string) {
  const res = await fetch(`${API_BASE}/documents/${id}/reindex`, {
    method: 'POST',
    headers: { 'X-Admin-Key': adminKey },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Re-index failed' }));
    throw new Error(err.detail || 'Re-index failed');
  }
  return res.json();
}

export async function deleteDocument(id: string, adminKey: string) {
  const res = await fetch(`${API_BASE}/documents/${id}`, {
    method: 'DELETE',
    headers: { 'X-Admin-Key': adminKey },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Delete failed' }));
    throw new Error(err.detail || 'Delete failed');
  }
  return res.json();
}

export async function askQuestion(
  question: string,
  conversationId?: string,
  language: string = 'auto',
  categoryFilter?: string[],
  documentFilter?: string[]
): Promise<ChatMessage & { conversation_id: string }> {
  const res = await fetch(`${API_BASE}/chat/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question,
      conversation_id: conversationId,
      language,
      category_filter: categoryFilter && categoryFilter.length > 0 ? categoryFilter : null,
      document_filter: documentFilter && documentFilter.length > 0 ? documentFilter : null,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Chat request failed' }));
    throw new Error(err.detail || 'Chat request failed');
  }
  const data = await res.json();
  return {
    id: data.message_id,
    conversation_id: data.conversation_id,
    role: 'assistant',
    content: data.answer,
    sources: data.sources,
    language: data.language,
    is_from_knowledge_base: data.is_from_knowledge_base,
    insufficient_evidence: data.insufficient_evidence,
    retrieval_trace: data.retrieval_trace,
  };
}

export async function askQuestionStream(
  question: string,
  conversationId: string | undefined,
  language: string,
  categoryFilter: string[] | undefined,
  onToken: (token: string) => void,
  onDone: (finalPayload: any) => void
) {
  const res = await fetch(`${API_BASE}/chat/ask/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question,
      conversation_id: conversationId,
      language,
      category_filter: categoryFilter && categoryFilter.length > 0 ? categoryFilter : null,
    }),
  });
  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({ detail: 'Streaming request failed' }));
    throw new Error(err.detail || 'Streaming request failed');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      const evt = JSON.parse(jsonStr);
      if (evt.type === 'token') {
        onToken(evt.content);
      } else if (evt.type === 'done') {
        onDone(evt);
      } else if (evt.type === 'error') {
        throw new Error(evt.detail || 'Stream error');
      }
    }
  }
}

export async function fetchConversations(): Promise<ConversationSummary[]> {
  const res = await fetch(`${API_BASE}/chat/conversations`);
  if (!res.ok) throw new Error('Failed to load conversations');
  return res.json();
}

export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  const res = await fetch(`${API_BASE}/chat/conversations/${conversationId}/messages`);
  if (!res.ok) throw new Error('Failed to load messages');
  return res.json();
}

export async function deleteConversation(conversationId: string) {
  const res = await fetch(`${API_BASE}/chat/conversations/${conversationId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete conversation');
  return res.json();
}

export async function calculateConcrete(input: any): Promise<ConcreteResult> {
  const res = await fetch(`${API_BASE}/calculators/concrete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error('Calculation failed');
  return res.json();
}

export async function calculateBrickwork(input: any): Promise<BrickworkResult> {
  const res = await fetch(`${API_BASE}/calculators/brickwork`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error('Calculation failed');
  return res.json();
}

export async function calculatePlastering(input: any): Promise<PlasteringResult> {
  const res = await fetch(`${API_BASE}/calculators/plastering`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error('Calculation failed');
  return res.json();
}

export async function calculateSteel(input: any): Promise<SteelResult> {
  const res = await fetch(`${API_BASE}/calculators/steel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error('Calculation failed');
  return res.json();
}

export async function fetchProjects(): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/projects/`);
  if (!res.ok) throw new Error('Failed to load projects');
  return res.json();
}

export async function createProject(projectData: any): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(projectData),
  });
  if (!res.ok) throw new Error('Failed to create project');
  return res.json();
}

export async function updateTask(taskId: string, updateData: any) {
  const res = await fetch(`${API_BASE}/projects/tasks/${taskId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updateData),
  });
  if (!res.ok) throw new Error('Failed to update task');
  return res.json();
}

export async function deleteProject(projectId: string) {
  const res = await fetch(`${API_BASE}/projects/${projectId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete project');
  return res.json();
}

export async function fetchRates(category?: string) {
  const params = category ? `?category=${category}` : '';
  const res = await fetch(`${API_BASE}/rates/${params}`);
  if (!res.ok) throw new Error('Failed to load rates');
  return res.json();
}

export async function addRate(rateData: any) {
  const res = await fetch(`${API_BASE}/rates/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rateData),
  });
  if (!res.ok) throw new Error('Failed to add rate');
  return res.json();
}

export async function deleteRate(rateId: string) {
  const res = await fetch(`${API_BASE}/rates/${rateId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete rate');
  return res.json();
}

export async function importRatesCsv(file: File) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`${API_BASE}/rates/import-csv`, {
    method: 'POST',
    body: fd,
  });
  if (!res.ok) throw new Error('Failed to import CSV');
  return res.json();
}

export async function calculateCostEstimate(items: any[], contingencyPercent: number = 5) {
  const res = await fetch(`${API_BASE}/rates/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, contingency_percent: contingencyPercent }),
  });
  if (!res.ok) throw new Error('Failed to calculate estimate');
  return res.json();
}

export async function fetchInspections(reportType?: string): Promise<InspectionReport[]> {
  const params = reportType ? `?report_type=${reportType}` : '';
  const res = await fetch(`${API_BASE}/inspections/${params}`);
  if (!res.ok) throw new Error('Failed to load inspection reports');
  return res.json();
}

export async function saveInspection(data: any): Promise<InspectionReport> {
  const res = await fetch(`${API_BASE}/inspections/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to save inspection report');
  return res.json();
}
