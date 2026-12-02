// Common Types for BuildWise AI

export interface HealthComponent {
  status: 'ok' | 'warning' | 'error' | 'loading';
  message: string;
  details?: Record<string, any>;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  components: Record<string, HealthComponent>;
}

export interface DocumentItem {
  id: string;
  filename: string;
  original_filename: string;
  file_size: number;
  file_type: string;
  status: 'uploaded' | 'validating' | 'extracting' | 'ocr' | 'chunking' | 'embedding' | 'indexed' | 'failed';
  error_message?: string;
  category: string;
  source_url?: string;
  publication_date?: string;
  effective_date?: string;
  amendment_info?: string;
  verification_date?: string;
  issuing_authority?: string;
  document_version?: string;
  superseded_status: 'current' | 'superseded' | 'unknown';
  is_demo: boolean;
  page_count: number;
  chunk_count: number;
  language: string;
  created_at: string;
}

export interface ChunkPreview {
  id: string;
  chunk_index: number;
  page_number?: number;
  section?: string;
  language: string;
  content: string;
}

export interface DocumentPreviewResponse {
  document: DocumentItem;
  chunks: ChunkPreview[];
  total_chunks: number;
}

export interface DocumentStats {
  total_documents: number;
  indexed_documents: number;
  failed_documents: number;
  processing_documents: number;
  total_chunks: number;
  demo_documents: number;
  real_documents: number;
  categories: Record<string, number>;
}

export interface CitationSource {
  source_id: string;
  title: string;
  page?: number;
  section?: string;
  category: string;
  authority?: string;
  superseded_status: string;
  excerpt: string;
  chunk_id: string;
  is_demo: boolean;
  score: number;
}

export interface RetrievalTrace {
  query: string;
  retrieved_chunk_ids: string[];
  scores: number[];
  latency_ms: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: CitationSource[];
  language?: string;
  is_from_knowledge_base?: boolean;
  insufficient_evidence?: boolean;
  created_at?: string;
  retrieval_trace?: RetrievalTrace;
}

export interface ConversationSummary {
  id: string;
  title: string;
  language: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface ConcreteResult {
  wet_volume_m3: number;
  dry_volume_m3: number;
  formula: string;
  assumptions: string[];
  materials?: {
    cement_m3: number;
    cement_bags_50kg: number;
    sand_m3: number;
    aggregate_m3: number;
  };
  warnings: string[];
}

export interface BrickworkResult {
  gross_volume_m3: number;
  openings_volume_m3: number;
  net_volume_m3: number;
  num_bricks: number;
  mortar_volume_m3: number;
  formula: string;
  assumptions: string[];
  warnings: string[];
}

export interface PlasteringResult {
  net_area_m2: number;
  wet_volume_m3: number;
  dry_volume_m3: number;
  cement_bags: number;
  sand_m3: number;
  formula: string;
  assumptions: string[];
  warnings: string[];
}

export interface SteelResult {
  weight_per_metre_kg: number;
  total_weight_kg: number;
  formula: string;
  assumptions: string[];
  warnings: string[];
}

export interface ProjectTask {
  id: string;
  name: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  duration_days?: number;
  progress: number;
  dependencies?: string[];
  milestone: boolean;
  order_index: number;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface Project {
  id: string;
  name: string;
  location?: string;
  building_type?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  status: string;
  tasks: ProjectTask[];
}

export interface InspectionReport {
  id: string;
  report_type: 'qc' | 'safety';
  module_name: string;
  site_name: string;
  inspector_name?: string;
  notes?: string;
  items: { id: string; text: string; checked: boolean }[];
  created_at: string;
}
