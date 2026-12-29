import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ClaimStepper } from '../components/ClaimStepper';
import { CustomSelect } from '../components/CustomSelect';
import { AiProcessingOverlay, SkeletonTable } from '../components/LoadingStates';

const DOC_TYPE_OPTIONS = [
  { value: 'CLAIM_FORM', label: 'Claim Form' },
  { value: 'ACCIDENT_REPORT', label: 'Police / Accident Report' },
  { value: 'REPAIR_INVOICE', label: 'Repair Invoice' },
  { value: 'POLICY_DOCUMENT', label: 'Policy Document' },
  { value: 'REPAIR_ESTIMATE', label: 'Repair Estimate' },
  { value: 'DRIVING_LICENSE', label: 'Driving License' },
  { value: 'VEHICLE_RC', label: 'Vehicle Registration (RC)' },
  { value: 'OTHER', label: 'Other' }
];
import { formatDate, formatDisplayText, formatCurrency, formatEnumLabel } from '../utils/dateFormat';
import { Upload, Edit2, RefreshCw, ExternalLink, ArrowRight, ArrowLeft } from 'lucide-react';

export const ClaimDocumentsPage = () => {
  const { id } = useParams();
  const { canReview } = useAuth();
  const toast = useToast();

  const [claim, setClaim] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [extractedFields, setExtractedFields] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedFile, setSelectedFile] = useState(null);
  const [docType, setDocType] = useState('CLAIM_FORM');
  const [uploading, setUploading] = useState(false);

  const [editingField, setEditingField] = useState(null);
  const [correctedValue, setCorrectedValue] = useState('');
  const [correcting, setCorrecting] = useState(false);

  useEffect(() => {
    loadAll();
  }, [id]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [claimData, docsData, fieldsData] = await Promise.all([
        api.getClaimById(id),
        api.getDocumentsForClaim(id),
        api.getExtractedFields(id)
      ]);
      setClaim(claimData);
      setDocuments(docsData || []);
      setExtractedFields(fieldsData || []);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    try {
      await api.uploadDocument(id, docType, selectedFile);
      setSelectedFile(null);
      await loadAll();
      toast.success('Document uploaded and text extracted.');
    } catch (err) {
      toast.error(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleFieldCorrection = async (e) => {
    e.preventDefault();
    if (!editingField || !correctedValue.trim()) return;
    setCorrecting(true);
    try {
      await api.correctField(id, editingField.fieldName, correctedValue, '', editingField.id);
      setEditingField(null);
      setCorrectedValue('');
      await loadAll();
      toast.success('Field updated.');
    } catch (err) {
      toast.error(err.message || 'Update failed.');
    } finally {
      setCorrecting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <AiProcessingOverlay visible={uploading} title="Uploading & Reading Document" />

      <header className="yrp-header">
        <div>
          <div className="flex items-center gap-2.5">
            <Link to={`/claims/${id}`} className="p-1.5 rounded-lg border transition" style={{ borderColor: 'var(--border-card)', color: 'var(--text-secondary)' }} title="Back to Claim">
              <ArrowLeft size={15} />
            </Link>
            <h1 className="yrp-header__title">Documents — {claim?.claimNumber || ''}</h1>
          </div>
          <p className="yrp-header__sub pl-9">Upload claim forms, police reports, or repair invoices (PDF, PNG, JPG).</p>
        </div>

        {canReview && (
          <Link to={`/claims/${id}/risk`} className="dcare-btn-primary">
            <span>Risk &amp; Decision</span>
            <ArrowRight size={14} />
          </Link>
        )}
      </header>

      <ClaimStepper claimId={id} activeStep="documents" docCount={documents.length} riskScore={claim?.riskScore} />

      {/* Upload Bar */}
      <form onSubmit={handleFileUpload} className="dcare-card grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
        <div>
          <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            Document Type
          </label>
          <CustomSelect value={docType} onChange={setDocType} options={DOC_TYPE_OPTIONS} />
        </div>

        <div>
          <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            File (Max 25 MB)
          </label>
          <input
            type="file"
            required
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(e) => setSelectedFile(e.target.files[0])}
            className="dcare-input text-[12.5px] py-1.5"
          />
        </div>

        <button type="submit" disabled={uploading || !selectedFile} className="dcare-btn-primary justify-center">
          <Upload size={14} />
          <span>{uploading ? 'Processing…' : 'Upload & Extract'}</span>
        </button>
      </form>

      {/* Uploaded Files Table */}
      <div className="dcare-card p-0 overflow-hidden">
        <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="font-heading font-semibold text-[15px]">Uploaded Files ({documents.length})</h2>
          <button type="button" onClick={loadAll} className="dcare-btn-secondary py-1 px-2.5 text-[12px]">
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {loading ? (
          <SkeletonTable rows={3} />
        ) : documents.length === 0 ? (
          <div className="p-6">
            <div className="yrp-empty text-[13px]">
              <strong style={{ color: 'var(--text-primary)' }}>No documents uploaded</strong>
              <span>Upload a claim form, accident report, or repair invoice above.</span>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="dcare-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Filename</th>
                  <th>SHA-256</th>
                  <th className="text-right">Size</th>
                  <th>OCR</th>
                  <th>Uploaded</th>
                  <th className="text-right">File</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={d.id}>
                    <td className="font-medium">{formatEnumLabel(d.documentType)}</td>
                    <td className="font-mono text-[12px]">{d.originalFilename}</td>
                    <td className="font-mono text-[11.5px]" style={{ color: 'var(--text-muted)' }} title={d.fileHashSha256}>
                      {d.fileHashSha256?.substring(0, 12)}…
                    </td>
                    <td className="text-right tabular-nums text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                      {(Number(d.fileSize) / 1024).toFixed(1)} KB
                    </td>
                    <td>
                      <span className={`badge ${d.ocrStatus === 'COMPLETED' ? 'badge-low' : d.ocrStatus === 'FAILED' ? 'badge-critical' : 'badge-medium'}`}>
                        {formatEnumLabel(d.ocrStatus)}
                      </span>
                    </td>
                    <td className="tabular-nums whitespace-nowrap">{formatDate(d.createdAt)}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => api.openDocument(d.id).catch((err) => toast.error(err.message))}
                        className="dcare-btn-secondary py-1 px-2.5 text-[12px]"
                      >
                        <ExternalLink size={12} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Extracted Fields Table */}
      <div className="dcare-card p-0 overflow-hidden">
        <div className="px-5 py-3.5 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="font-heading font-semibold text-[15px]">Extracted Details ({extractedFields.length})</h2>
        </div>

        {extractedFields.length === 0 ? (
          <div className="p-6 text-center text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Extracted fields appear automatically after uploading a document.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="dcare-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Field</th>
                  <th>Value</th>
                  <th>Source</th>
                  {canReview && <th className="text-right">Edit</th>}
                </tr>
              </thead>
              <tbody>
                {extractedFields.map((f) => {
                  const sourceDoc = documents.find((d) => d.id === f.documentId);
                  return (
                    <tr key={f.id}>
                      <td className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                        {formatEnumLabel(sourceDoc?.documentType || 'CLAIM')}
                      </td>
                      <td className="font-medium">{formatEnumLabel(f.fieldName)}</td>
                      <td className="font-mono text-[12.5px] font-semibold">
                        {(f.fieldName === 'invoice_amount' || f.fieldName === 'claimed_amount') && Number.isFinite(Number(f.normalizedValue))
                          ? formatCurrency(f.normalizedValue)
                          : formatDisplayText(f.normalizedValue)}
                      </td>
                      <td>
                        <span className={`badge ${f.provenance === 'MANUAL_CORRECTION' ? 'badge-high' : 'badge-info'}`}>
                          {f.provenance === 'MANUAL_CORRECTION' ? 'Corrected' : 'OCR'}
                        </span>
                      </td>
                      {canReview && (
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingField(f);
                              setCorrectedValue(f.normalizedValue);
                            }}
                            className="dcare-btn-secondary py-1 px-2 text-[12px]"
                            title="Edit value"
                          >
                            <Edit2 size={12} />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Field Modal */}
      {editingField && (
        <div className="modal-overlay">
          <div className="modal-card p-6">
            <h3 className="font-heading font-bold text-[17px] mb-1">Edit Extracted Value</h3>
            <p className="text-[12.5px] mb-4" style={{ color: 'var(--text-muted)' }}>
              Changes are saved to the audit log and used on the next risk check.
            </p>
            <form onSubmit={handleFieldCorrection} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Field</label>
                <input type="text" disabled value={formatEnumLabel(editingField.fieldName)} className="dcare-input opacity-70" />
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Corrected Value *</label>
                <input
                  type="text"
                  required
                  value={correctedValue}
                  onChange={(e) => setCorrectedValue(e.target.value)}
                  className="dcare-input font-mono"
                />
              </div>
              <div className="pt-3 border-t flex justify-end gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <button type="button" onClick={() => setEditingField(null)} className="dcare-btn-secondary">Cancel</button>
                <button type="submit" disabled={correcting} className="dcare-btn-primary">
                  {correcting ? 'Saving…' : 'Save Change'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
