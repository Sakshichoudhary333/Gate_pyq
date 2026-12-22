import { useRef, useState } from 'react';
import { Upload, X, FileImage, FileText, Replace, Trash2 } from 'lucide-react';

export default function AnswerUpload({ questionId, upload, onSave, onDelete, disabled = false }) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (file) => {
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload an image (JPEG, PNG, GIF, WebP) or PDF file.');
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('File size must be less than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      onSave(questionId, e.target.result, file.name, file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    // Reset input so same file can be selected again
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleReplace = () => {
    fileInputRef.current?.click();
  };

  const handleDelete = () => {
    onDelete(questionId);
  };

  const isImage = upload?.fileType?.startsWith('image/');
  const isPdf = upload?.fileType === 'application/pdf';

  if (upload) {
    return (
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              {isImage ? (
                <FileImage className="h-4 w-4 text-blue-600" />
              ) : (
                <FileText className="h-4 w-4 text-rose-600" />
              )}
              <span className="truncate">Uploaded Answer</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 truncate">{upload.fileName}</p>
          </div>
          <div className="flex items-center gap-1">
            {!disabled && (
              <>
                <button
                  onClick={handleReplace}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition"
                  title="Replace upload"
                >
                  <Replace className="h-3 w-3" />
                  <span className="hidden sm:inline">Replace</span>
                </button>
                <button
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition"
                  title="Delete upload"
                >
                  <Trash2 className="h-3 w-3" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Preview */}
        <div className="mt-3">
          {isImage ? (
            <div className="relative inline-block max-w-full">
              <img
                src={upload.dataUrl}
                alt="Uploaded answer"
                className="max-h-48 rounded border border-slate-300 bg-white object-contain"
              />
            </div>
          ) : isPdf ? (
            <div className="flex items-center gap-3 rounded border border-slate-300 bg-white p-3">
              <FileText className="h-8 w-8 text-rose-600" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">{upload.fileName}</p>
                <p className="text-[11px] text-slate-500">PDF document</p>
              </div>
              <a
                href={upload.dataUrl}
                download={upload.fileName}
                className="inline-flex items-center gap-1 rounded-md bg-[#0B2D5C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#103d7a] transition"
              >
                Download
              </a>
            </div>
          ) : null}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,application/pdf"
          onChange={handleInputChange}
          className="hidden"
        />
      </div>
    );
  }

  // Empty state - upload area
  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`mt-4 rounded-lg border-2 border-dashed p-4 text-center transition ${
        isDragging
          ? 'border-blue-500 bg-blue-50'
          : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      onClick={() => !disabled && fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,application/pdf"
        onChange={handleInputChange}
        disabled={disabled}
        className="hidden"
      />
      <Upload className="mx-auto h-6 w-6 text-slate-400" />
      <p className="mt-2 text-xs font-semibold text-slate-700">
        {disabled ? 'Upload disabled' : 'Upload your handwritten answer'}
      </p>
      <p className="mt-1 text-[11px] text-slate-500">
        Images (JPEG, PNG, GIF, WebP) or PDF · Max 5MB
      </p>
    </div>
  );
}
