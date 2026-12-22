import { useRef, useState } from 'react';
import { Upload, X, FileImage, FileText, Replace, Trash2, Download, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Plus } from 'lucide-react';

export default function AnswerUpload({ questionId, uploads = [], onSave, onReorder, onDelete, disabled = false }) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [zoomedImageIndex, setZoomedImageIndex] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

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

  const handleAddMore = () => {
    fileInputRef.current?.click();
  };

  const handleReorder = (fromIndex, toIndex) => {
    if (disabled) return;
    const newOrder = [...uploads.map((_, i) => i)];
    const [moved] = newOrder.splice(fromIndex, 1);
    newOrder.splice(toIndex, 0, moved);
    onReorder(questionId, newOrder);
  };

  const handleDelete = (index) => {
    if (disabled) return;
    if (confirm('Delete this uploaded answer?')) {
      onDelete(questionId, index);
    }
  };

  const handleDownload = (upload) => {
    const link = document.createElement('a');
    link.href = upload.dataUrl;
    link.download = upload.fileName;
    link.click();
  };

  const handleZoom = (index) => {
    setZoomedImageIndex(index);
    setZoomLevel(1);
  };

  const handleZoomClose = () => {
    setZoomedImageIndex(null);
    setZoomLevel(1);
  };

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 0.25, 0.5));
  };

  const handleNavigateImage = (direction) => {
    if (direction === 'next') {
      setZoomedImageIndex((prev) => (prev + 1) % uploads.length);
    } else {
      setZoomedImageIndex((prev) => (prev - 1 + uploads.length) % uploads.length);
    }
    setZoomLevel(1);
  };

  // Empty state - upload area
  if (uploads.length === 0) {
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
          Images (JPEG, PNG, GIF, WebP) or PDF · Max 5MB each
        </p>
      </div>
    );
  }

  const currentZoomedUpload = zoomedImageIndex !== null ? uploads[zoomedImageIndex] : null;
  const isZoomedImage = currentZoomedUpload?.fileType?.startsWith('image/');

  return (
    <>
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <FileImage className="h-4 w-4 text-blue-600" />
            <span>Uploaded Answers ({uploads.length})</span>
          </div>
          {!disabled && (
            <button
              onClick={handleAddMore}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition"
              title="Add more uploads"
            >
              <Plus className="h-3 w-3" />
              Add More
            </button>
          )}
        </div>

        {/* Uploads Grid */}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {uploads.map((upload, index) => {
            const isImage = upload.fileType?.startsWith('image/');
            const isPdf = upload.fileType === 'application/pdf';

            return (
              <div
                key={index}
                className="group relative rounded-lg border border-slate-200 bg-white overflow-hidden"
              >
                {/* Thumbnail */}
                <div
                  className="aspect-square flex items-center justify-center bg-slate-100 cursor-pointer hover:bg-slate-200 transition"
                  onClick={() => isImage && handleZoom(index)}
                >
                  {isImage ? (
                    <img
                      src={upload.dataUrl}
                      alt={`Upload ${index + 1}`}
                      className="h-full w-full object-contain"
                    />
                  ) : isPdf ? (
                    <div className="flex flex-col items-center gap-1 p-2 text-center">
                      <FileText className="h-8 w-8 text-rose-600" />
                      <span className="text-[10px] text-slate-600">PDF</span>
                    </div>
                  ) : null}
                </div>

                {/* Actions overlay */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1">
                  {isImage && (
                    <button
                      onClick={() => handleZoom(index)}
                      className="p-1.5 rounded bg-white text-slate-700 hover:bg-slate-100 transition"
                      title="Zoom"
                    >
                      <ZoomIn className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDownload(upload)}
                    className="p-1.5 rounded bg-white text-slate-700 hover:bg-slate-100 transition"
                    title="Download"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  {!disabled && (
                    <>
                      {index > 0 && (
                        <button
                          onClick={() => handleReorder(index, index - 1)}
                          className="p-1.5 rounded bg-white text-slate-700 hover:bg-slate-100 transition"
                          title="Move left"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                      )}
                      {index < uploads.length - 1 && (
                        <button
                          onClick={() => handleReorder(index, index + 1)}
                          className="p-1.5 rounded bg-white text-slate-700 hover:bg-slate-100 transition"
                          title="Move right"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(index)}
                        className="p-1.5 rounded bg-rose-600 text-white hover:bg-rose-700 transition"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>

                {/* Index badge */}
                <div className="absolute top-1 left-1 rounded-full bg-black/70 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center">
                  {index + 1}
                </div>
              </div>
            );
          })}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,application/pdf"
          onChange={handleInputChange}
          className="hidden"
        />
      </div>

      {/* Zoom Modal */}
      {zoomedImageIndex !== null && currentZoomedUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <button
            onClick={handleZoomClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Navigation buttons */}
          <button
            onClick={() => handleNavigateImage('prev')}
            className="absolute left-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
          >
            <ChevronLeft className="h-8 w-8" />
          </button>
          <button
            onClick={() => handleNavigateImage('next')}
            className="absolute right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
          >
            <ChevronRight className="h-8 w-8" />
          </button>

          {/* Zoom controls */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 rounded-full px-4 py-2">
            <button
              onClick={handleZoomOut}
              className="p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
            >
              <ZoomOut className="h-5 w-5" />
            </button>
            <span className="text-white text-sm font-semibold min-w-[3rem] text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={handleZoomIn}
              className="p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
            >
              <ZoomIn className="h-5 w-5" />
            </button>
          </div>

          {/* Image */}
          {isZoomedImage ? (
            <img
              src={currentZoomedUpload.dataUrl}
              alt={`Zoomed upload ${zoomedImageIndex + 1}`}
              className="max-w-full max-h-[80vh] object-contain transition-transform"
              style={{ transform: `scale(${zoomLevel})` }}
            />
          ) : (
            <div className="flex flex-col items-center gap-4 text-white">
              <FileText className="h-16 w-16 text-rose-400" />
              <div className="text-center">
                <p className="font-semibold">{currentZoomedUpload.fileName}</p>
                <p className="text-sm text-slate-300">PDF files cannot be previewed in zoom mode</p>
                <button
                  onClick={() => handleDownload(currentZoomedUpload)}
                  className="mt-2 inline-flex items-center gap-2 bg-white text-slate-900 px-4 py-2 rounded-lg font-semibold hover:bg-slate-200 transition"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
              </div>
            </div>
          )}

          {/* Counter */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
            {zoomedImageIndex + 1} / {uploads.length}
          </div>
        </div>
      )}
    </>
  );
}
