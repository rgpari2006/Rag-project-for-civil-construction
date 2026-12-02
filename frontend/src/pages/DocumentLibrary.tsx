import React, { useState, useEffect } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileWarning,
  Eye,
  RotateCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  fetchDocuments,
  uploadDocument,
  deleteDocument,
  reindexDocument,
  previewDocument,
  loadDemoCorpus,
} from '../services/api';
import type { DocumentItem, DocumentPreviewResponse } from '../types';

interface DocumentLibraryProps {
  language: 'en' | 'ta';
  adminKey: string;
}

export const DocumentLibrary: React.FC<DocumentLibraryProps> = ({
  language,
  adminKey,
}) => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Upload Form state
  const [files, setFiles] = useState<File[]>([]);
  const [category, setCategory] = useState('BIS/IS Standards');
  const [issuingAuthority, setIssuingAuthority] = useState('');
  const [publicationDate, setPublicationDate] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [supersededStatus, setSupersededStatus] = useState('current');
  const [isDemo, setIsDemo] = useState(false);

  // Modals
  const [previewData, setPreviewData] = useState<DocumentPreviewResponse | null>(null);
  const [errorModalDoc, setErrorModalDoc] = useState<DocumentItem | null>(null);

  const categories = [
    'BIS/IS Standards',
    'National Building Code',
    'TN Government Documents',
    'TN PWD',
    'Construction Materials',
    'Building Methods',
    'Estimation',
    'Quality Control',
    'Safety',
    'Other Technical Documents',
  ];

  const loadDocs = async () => {
    try {
      const res = await fetchDocuments(
        categoryFilter !== 'all' ? categoryFilter : undefined,
        searchTerm || undefined
      );
      setDocuments(res.documents || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadDocs();
  }, [categoryFilter, searchTerm]);

  // Auto-poll while any document is actively processing
  useEffect(() => {
    const hasProcessing = documents.some(
      (d) => d.status !== 'indexed' && d.status !== 'failed'
    );
    if (!hasProcessing) return;
    const timer = setInterval(loadDocs, 2000);
    return () => clearInterval(timer);
  }, [documents]);

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList) return;
    setFiles(Array.from(fileList));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      setUploadError('Please select or drop at least one file to upload');
      return;
    }
    setUploading(true);
    setUploadError('');
    setUploadSuccess('');

    let successCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setUploadProgressText(`Uploading ${i + 1}/${files.length}: ${f.name}`);
      try {
        const fd = new FormData();
        fd.append('file', f);
        fd.append('category', category);
        if (issuingAuthority) fd.append('issuing_authority', issuingAuthority);
        if (publicationDate) fd.append('publication_date', publicationDate);
        if (effectiveDate) fd.append('effective_date', effectiveDate);
        if (sourceUrl) fd.append('source_url', sourceUrl);
        fd.append('superseded_status', supersededStatus);
        fd.append('is_demo', String(isDemo));

        await uploadDocument(fd, adminKey || 'buildwise_admin_secret_key_2025');
        successCount++;
      } catch (err: any) {
        errors.push(`${f.name}: ${err.message}`);
      }
    }

    setUploading(false);
    setUploadProgressText('');
    if (successCount > 0) {
      setUploadSuccess(`Queued ${successCount} document(s) into the ingestion pipeline.`);
      setFiles([]);
      loadDocs();
    }
    if (errors.length > 0) {
      setUploadError(errors.join(' | '));
    }
  };

  const handleLoadDemo = async () => {
    setUploadError('');
    setUploadSuccess('');
    setUploading(true);
    try {
      await loadDemoCorpus(adminKey || 'buildwise_admin_secret_key_2025');
      setUploadSuccess('Demo corpus loaded and indexed (clearly labelled Demo – Not Authoritative).');
      loadDocs();
    } catch (err: any) {
      setUploadError(err.message || 'Failed to load demo corpus');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete document '${name}' and its vector embeddings?`)) return;
    try {
      await deleteDocument(id, adminKey || 'buildwise_admin_secret_key_2025');
      loadDocs();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleReindex = async (id: string) => {
    try {
      await reindexDocument(id, adminKey || 'buildwise_admin_secret_key_2025');
      loadDocs();
    } catch (err: any) {
      alert(`Re-index failed: ${err.message}`);
    }
  };

  const handlePreview = async (id: string) => {
    try {
      const data = await previewDocument(id);
      setPreviewData(data);
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-orange-600" />
            <span>{language === 'ta' ? 'ஆவண களஞ்சியம் மற்றும் நிர்வாகம்' : 'Document Library & Governance'}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Authoritative construction knowledge base. Supports PDF, DOCX, TXT, CSV, XLSX with automatic OCR fallback.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleLoadDemo}
            disabled={uploading}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 flex items-center gap-1.5 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Load Demo Corpus
          </button>
          <button
            onClick={loadDocs}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Upload Box with Drag & Drop Multi-upload */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3 flex items-center gap-2">
          <Upload className="w-4 h-4 text-orange-600" />
          Upload & Index Construction Documents
        </h2>

        {uploadError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccess && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{uploadSuccess}</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFilesSelected(e.dataTransfer.files);
            }}
            className={`border-2 border-dashed rounded-xl p-5 text-center transition ${
              isDragging
                ? 'border-orange-500 bg-orange-50/50 dark:bg-orange-950/20'
                : 'border-slate-300 dark:border-slate-700 hover:border-slate-400'
            }`}
          >
            <Upload className="w-6 h-6 mx-auto text-slate-400 mb-2" />
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Drag & drop one or more files here (PDF, DOCX, TXT, CSV, XLSX)
            </p>
            <input
              type="file"
              multiple
              onChange={(e) => handleFilesSelected(e.target.files)}
              accept=".pdf,.docx,.txt,.csv,.xlsx"
              className="mt-2 text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100 dark:file:bg-slate-700 dark:file:text-slate-200"
            />
            {files.length > 0 && (
              <div className="mt-2 text-xs text-orange-600 font-semibold">
                Selected ({files.length}): {files.map((f) => f.name).join(', ')}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Issuing Authority
              </label>
              <input
                type="text"
                placeholder="e.g. Bureau of Indian Standards (BIS)"
                value={issuingAuthority}
                onChange={(e) => setIssuingAuthority(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Source URL (optional)
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Publication Date / Year
              </label>
              <input
                type="text"
                placeholder="e.g. 2000"
                value={publicationDate}
                onChange={(e) => setPublicationDate(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Effective Date
              </label>
              <input
                type="text"
                placeholder="e.g. 2019-02-04"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Currency Status
              </label>
              <select
                value={supersededStatus}
                onChange={(e) => setSupersededStatus(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="current">Current / Valid</option>
                <option value="superseded">Superseded / Outdated</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>

            <div className="flex items-center space-x-2 pt-5">
              <input
                type="checkbox"
                id="isDemo"
                checked={isDemo}
                onChange={(e) => setIsDemo(e.target.checked)}
                className="rounded text-orange-600 focus:ring-orange-500"
              />
              <label htmlFor="isDemo" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Demo – Not Authoritative
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading || files.length === 0}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white rounded-lg text-xs font-semibold transition flex items-center gap-2"
          >
            {uploading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                {uploadProgressText || 'Processing Document Pipeline...'}
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                Upload & Ingest ({files.length || 0})
              </>
            )}
          </button>
        </form>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Documents Table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Document Name</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Authority / Governance</th>
                <th className="p-3.5">Chunks</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-slate-700 dark:text-slate-300">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <FileWarning className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    No documents found. Upload a standard/rule or click "Load Demo Corpus" to test the pipeline.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition">
                    <td className="p-3.5 font-medium text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-orange-600 shrink-0" />
                        <div>
                          <div className="truncate max-w-xs" title={doc.original_filename}>
                            {doc.original_filename}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {doc.is_demo && (
                              <span className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 px-1.5 py-0.2 rounded font-semibold">
                                Demo – Not Authoritative
                              </span>
                            )}
                            {doc.superseded_status === 'superseded' && (
                              <span className="text-[10px] bg-rose-100 text-rose-800 px-1.5 py-0.2 rounded font-semibold">
                                Superseded
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400 uppercase">{doc.language}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-400">{doc.category}</td>
                    <td className="p-3.5 text-slate-500">
                      <div>{doc.issuing_authority || '—'}</div>
                      <div className="text-[10px] text-slate-400">
                        {doc.publication_date ? `Pub: ${doc.publication_date}` : ''} {doc.superseded_status ? `• ${doc.superseded_status}` : ''}
                      </div>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">
                      {doc.chunk_count}
                    </td>
                    <td className="p-3.5">
                      <button
                        onClick={() => doc.status === 'failed' && setErrorModalDoc(doc)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          doc.status === 'indexed'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : doc.status === 'failed'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 cursor-pointer underline'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400'
                        }`}
                        title={doc.error_message || doc.status}
                      >
                        {doc.status === 'indexed' && <CheckCircle2 className="w-3 h-3" />}
                        {doc.status === 'failed' && <AlertCircle className="w-3 h-3" />}
                        {doc.status !== 'indexed' && doc.status !== 'failed' && (
                          <Clock className="w-3 h-3 animate-spin" />
                        )}
                        <span className="capitalize">{doc.status}</span>
                      </button>
                    </td>
                    <td className="p-3.5 text-right space-x-1">
                      <button
                        onClick={() => handlePreview(doc.id)}
                        className="p-1 text-slate-400 hover:text-blue-600 transition"
                        title="Preview extracted text"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleReindex(doc.id)}
                        className="p-1 text-slate-400 hover:text-orange-600 transition"
                        title="Safe Re-index"
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(doc.id, doc.original_filename)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
                        title="Delete document and vectors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview Modal */}
      {previewData && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 max-w-3xl w-full max-h-[85vh] flex flex-col shadow-xl">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {previewData.document.original_filename}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {previewData.document.category} • {previewData.total_chunks} chunks indexed
                </p>
              </div>
              <button onClick={() => setPreviewData(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              {previewData.chunks.length === 0 ? (
                <div className="text-slate-400 text-center py-6">No chunks available for preview.</div>
              ) : (
                previewData.chunks.map((c) => (
                  <div key={c.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
                    <div className="text-[10px] font-semibold text-orange-600 mb-1">
                      Chunk #{c.chunk_index + 1} {c.page_number ? `• Page ${c.page_number}` : ''} {c.section ? `• ${c.section}` : ''}
                    </div>
                    <div className="whitespace-pre-wrap text-slate-700 dark:text-slate-300 leading-relaxed">
                      {c.content}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Extraction Error Modal */}
      {errorModalDoc && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-rose-200 dark:border-rose-800 max-w-md w-full p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                Extraction / Ingestion Error
              </h3>
              <button onClick={() => setErrorModalDoc(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
              {errorModalDoc.original_filename}
            </p>
            <div className="p-3 rounded bg-rose-50 dark:bg-rose-950/50 text-xs font-mono text-rose-800 dark:text-rose-300">
              {errorModalDoc.error_message || 'Unknown error'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
