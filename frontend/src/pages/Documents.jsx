import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AlertCircle, FileText, Loader2, RefreshCw, Trash2, Upload, FileSearch, Download, Sparkles } from "lucide-react";
import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const TYPES = ".pdf,.docx,.txt";

export default function Documents() {
  const { user } = useAuth();
  const { t, language, currentLanguage } = useLanguage();
  const [documents, setDocuments] = useState([]);
  const [cases, setCases] = useState([]);
  const [caseId, setCaseId] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [summarizing, setSummarizing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [downloading, setDownloading] = useState(null);
  const [error, setError] = useState("");

  const loadDocuments = useCallback(async () => {
    try {
      setError("");
      const { data } = await api.get("/documents");
      setDocuments(Array.isArray(data) ? data : []);
    } catch (err) {
      setDocuments([]);
      setError(err.response?.data?.message || "Unable to load documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCases = useCallback(async () => {
    try {
      const { data } = await api.get("/cases");
      setCases(Array.isArray(data) ? data : []);
    } catch {
      setCases([]);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
    loadCases();
  }, [loadDocuments, loadCases]);

  const selectableCases = useMemo(() => cases, [cases]);

  async function uploadDocument(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      setError("");
      const formData = new FormData();
      formData.append("file", file);
      if (caseId) formData.append("caseId", caseId);
      await api.post("/documents/upload", formData, { headers: { "Content-Type": "multipart/form-data" } });
      await loadDocuments();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to upload the document.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function summarizeDocument(id) {
    try {
      setSummarizing(id);
      setError("");
      await api.post(`/documents/${id}/summarize`, { language });
      await loadDocuments();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to summarize this document.");
    } finally {
      setSummarizing(null);
    }
  }

  async function downloadDocument(document) {
    try {
      setDownloading(document._id);
      setError("");
      const { data } = await api.get(`/documents/${document._id}/download`, { responseType: "blob" });
      const blobUrl = URL.createObjectURL(data);
      const link = window.document.createElement("a");
      link.href = blobUrl;
      link.download = document.name || "document";
      link.click();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to download this document.");
    } finally {
      setDownloading(null);
    }
  }

  async function deleteDocument(id) {
    if (!window.confirm("Are you sure you want to delete this document?")) return;
    try {
      setDeleting(id);
      setError("");
      await api.delete(`/documents/${id}`);
      setDocuments(current => current.filter(document => document._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete this document.");
    } finally {
      setDeleting(null);
    }
  }

  function sizeLabel(size) {
    const n = Number(size || 0);
    if (!n) return "";
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  }

  return <>
    <PageHeader
      eyebrow={t("docs.eyebrow")}
      title={t("docs.title")}
      description={t("docs.description")}
    />

    <div className="document-toolbar">
      <label className="btn primary upload-button">
        <Upload size={17} /> {uploading ? t("docs.uploading") : t("docs.uploadBtn")}
        <input type="file" hidden accept={TYPES} onChange={uploadDocument} disabled={uploading} />
      </label>
      {user?.role === "CITIZEN" && (
        <Link to="/app/generator" className="btn secondary" style={{ textDecoration: "none" }}>
          <Sparkles size={16} /> {t("docs.generateAIDraft")}
        </Link>
      )}
      <select value={caseId} onChange={e => setCaseId(e.target.value)} aria-label="Case for uploaded document">
        <option value="">{t("docs.noCase")}</option>
        {selectableCases.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
      </select>
      <button className="btn secondary" onClick={() => { setLoading(true); loadDocuments(); }} disabled={loading}>
        <RefreshCw size={16} className={loading ? "spin" : ""} /> {t("common.refresh")}
      </button>
    </div>

    {error && <div className="page-error"><AlertCircle size={18} /><span>{error}</span></div>}

    {loading ? <div className="empty panel"><Loader2 className="spin" size={28} /><h3>{t("common.loading")}</h3></div> : documents.length === 0 ? (
      <div className="empty panel"><FileText size={40} /><h3>{t("docs.emptyTitle")}</h3><p>{t("docs.emptySub")}</p></div>
    ) : (
      <div className="document-grid">
        {documents.map(document => {
          const isOwner = String(document.ownerId?._id || document.ownerId) === String(user?.id || user?._id);
          return <article className="document-card panel" key={document._id}>
            <div className="document-card-header"><div className="document-icon"><FileText size={22} /></div><span className="document-type">{document.name?.split(".").pop()?.toUpperCase() || "FILE"}</span></div>
            <h3 title={document.name}>{document.name || "Untitled document"}</h3>
            <div className="document-meta"><span>{sizeLabel(document.size)}</span>{document.createdAt && <><span aria-hidden="true">•</span><span>{new Date(document.createdAt).toLocaleDateString()}</span></>}</div>
            <p className="muted">{document.caseId ? `Case: ${document.caseId.title || ""}` : t("docs.noCase")}</p>
            {document.summary && (
              <div className="document-summary">
                <div className="document-summary-header">
                  <strong><Sparkles size={15} /> {t("docs.aiSummary")}</strong>
                  <span className="document-summary-badge">{currentLanguage?.nativeName || language}</span>
                </div>
                <div className="markdown-content document-summary-content">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{document.summary}</ReactMarkdown>
                </div>
              </div>
            )}
            <div className="document-actions">
              <button className="btn secondary" onClick={() => downloadDocument(document)} disabled={downloading === document._id}><Download size={16} /> {downloading === document._id ? t("docs.downloading") : t("docs.download")}</button>
              <button className="btn secondary" onClick={() => summarizeDocument(document._id)} disabled={summarizing === document._id}><FileSearch size={16} /> {summarizing === document._id ? t("docs.summarizing") : t("docs.summarize")}</button>
              {isOwner && <button className="btn danger" onClick={() => deleteDocument(document._id)} disabled={deleting === document._id}><Trash2 size={16} /> {t("common.delete")}</button>}
            </div>
          </article>;
        })}
      </div>
    )}
  </>;
}
