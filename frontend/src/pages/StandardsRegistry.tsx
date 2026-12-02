import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Landmark,
  FileText,
} from 'lucide-react';
import { fetchDocuments } from '../services/api';
import type { DocumentItem } from '../types';

export const StandardsRegistry: React.FC = () => {
  const [uploadedDocs, setUploadedDocs] = useState<DocumentItem[]>([]);

  useEffect(() => {
    fetchDocuments()
      .then((res) => setUploadedDocs(res.documents || []))
      .catch(() => {});
  }, []);

  const officialRegistries = [
    {
      name: 'Bureau of Indian Standards (BIS)',
      domain: 'bis.gov.in',
      url: 'https://www.bis.gov.in',
      scope: 'Indian Standards for civil engineering, concrete, steel, testing, and National Building Code (NBC).',
      note: 'Standards are copyright BIS. Obtain authorized official copies from BIS portals.',
    },
    {
      name: 'Chennai Metropolitan Development Authority (CMDA)',
      domain: 'cmdachennai.gov.in',
      url: 'https://www.cmdachennai.gov.in',
      scope: 'Chennai Metropolitan Area planning permissions, master plans, zoning, and development regulations.',
      note: 'Verify applicable Master Plan and CMDA rules for CMA jurisdiction.',
    },
    {
      name: 'Government of Tamil Nadu (TNCDBR)',
      domain: 'tn.gov.in',
      url: 'https://www.tn.gov.in',
      scope: 'Tamil Nadu Combined Development and Building Rules and gazette amendments.',
      note: 'Always check latest official gazette notifications for amendments.',
    },
    {
      name: 'Greater Chennai Corporation (GCC)',
      domain: 'gcc.gov.in',
      url: 'https://chennaicorporation.gov.in',
      scope: 'Local building plan approvals, completion certificates, and municipal permits in Chennai.',
      note: 'Consult GCC zonal office for local building permit procedures.',
    },
    {
      name: 'Central Public Works Department (CPWD)',
      domain: 'cpwd.gov.in',
      url: 'https://cpwd.gov.in',
      scope: 'CPWD Specifications, Works Manual, and Analysis/Schedule of Rates.',
      note: 'Reference for public works execution and quality standards.',
    },
    {
      name: 'Ministry of Housing and Urban Affairs (MoHUA)',
      domain: 'mohua.gov.in',
      url: 'https://mohua.gov.in',
      scope: 'Model Building Bye-Laws, urban development guidelines, and national housing advisories.',
      note: 'State rules (TNCDBR) govern statutory local compliance in Tamil Nadu.',
    },
    {
      name: 'National Disaster Management Authority (NDMA)',
      domain: 'ndma.gov.in',
      url: 'https://www.ndma.gov.in',
      scope: 'Seismic safety, cyclone resilience, and flood mitigation guidelines.',
      note: 'Important reference for coastal Tamil Nadu structural resilience.',
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-orange-600" />
          <span>Official Standards & Regulatory Source Registry</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          BuildWise AI never bundles restricted BIS standards or fabricates regulations. Consult official domains directly and upload legally obtained documents.
        </p>
      </div>

      <div className="p-3.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 rounded-xl flex items-start gap-2.5 shadow-sm">
        <Landmark className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
        <div>
          <strong>Document Governance Rule:</strong> Do not assume a document is current simply because it appears online. Always verify latest amendments, effective dates, and superseded status on the official authority portal.
        </div>
      </div>

      {/* Index of Uploaded Standards/Rules */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-orange-600" />
            <span>Indexed Standards & Documents Status ({uploadedDocs.length})</span>
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-semibold">
              <tr>
                <th className="p-3">Document</th>
                <th className="p-3">Category</th>
                <th className="p-3">Issuing Authority</th>
                <th className="p-3">Pub / Effective Date</th>
                <th className="p-3">Currency Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {uploadedDocs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    No documents uploaded yet. Upload legally obtained standards in Document Library.
                  </td>
                </tr>
              ) : (
                uploadedDocs.map((d) => (
                  <tr key={d.id}>
                    <td className="p-3 font-medium text-slate-900 dark:text-white">
                      {d.original_filename}
                      {d.is_demo && (
                        <span className="ml-2 text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-semibold">
                          Demo – Not Authoritative
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-500">{d.category}</td>
                    <td className="p-3 text-slate-500">{d.issuing_authority || '—'}</td>
                    <td className="p-3 text-slate-500">{d.publication_date || d.effective_date || '—'}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                        d.superseded_status === 'current'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : d.superseded_status === 'superseded'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                      }`}>
                        {d.superseded_status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Source Registry */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {officialRegistries.map((reg, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {reg.name}
                </span>
                <a
                  href={reg.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-orange-600 hover:text-orange-500 flex items-center gap-1"
                >
                  <span>{reg.domain}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                {reg.scope}
              </p>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Note:</span> {reg.note}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
