import React, { useRef, useState, useEffect } from 'react';
import './Upload.css';

export default function Upload({ onUpload, isProcessing, processingStatus = [] }) {
  const fileInputRef = useRef();
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [processedSuccessfully, setProcessedSuccessfully] = useState(false);

  // Clear files when processing completes successfully
  useEffect(() => {
    if (!isProcessing && processingStatus.length > 0) {
      // Check if processing completed successfully
      const hasCompleteMessage = processingStatus.some(status => 
        status.message && (
          status.message.includes('Processing complete!') || 
          status.message.includes('Successfully ingested')
        )
      );
      
      if (hasCompleteMessage && !processedSuccessfully) {
        // Clear files after successful processing
        setTimeout(() => {
          setFiles([]);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          setProcessedSuccessfully(true); // Set success state and keep it
        }, 1000);
      }
    }
  }, [isProcessing, processingStatus, processedSuccessfully]);

  // Reset success state when processing starts
  useEffect(() => {
    if (isProcessing) {
      setProcessedSuccessfully(false);
    }
  }, [isProcessing]);

  const handleChange = (e) => {
    setFiles(Array.from(e.target.files));
    setProcessedSuccessfully(false); // Reset success state when new files selected
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setProcessedSuccessfully(false); // Reset success state when new files dropped
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleUploadAreaClick = (e) => {
    // Don't open file dialog if in success state, processing, or clicking on interactive elements
    if (e.target.closest('.upload-button') || 
        e.target.closest('.file-list') || 
        e.target.closest('.success-message') ||
        e.target.closest('.upload-another-button') ||
        isProcessing ||
        processedSuccessfully) {
      return;
    }
    fileInputRef.current?.click();
  };

  const handleBrowseClick = (e) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleIngestClick = (e) => {
    e.stopPropagation();
    onUpload(files);
  };

  const handleClearFiles = (e) => {
    e.stopPropagation();
    setFiles([]);
    setProcessedSuccessfully(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadAnother = (e) => {
    e.stopPropagation();
    // Only reset success state when user explicitly clicks "Upload Another"
    setProcessedSuccessfully(false);
    setFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    // Small delay to ensure state is reset before opening file dialog
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 100);
  };

  return (
    <div className="upload-container">
      <div 
        className={`upload-area ${dragActive ? 'drag-active' : ''} ${isProcessing ? 'processing' : ''} ${processedSuccessfully ? 'success' : ''}`}
        onDragEnter={!processedSuccessfully ? handleDrag : undefined}
        onDragLeave={!processedSuccessfully ? handleDrag : undefined}
        onDragOver={!processedSuccessfully ? handleDrag : undefined}
        onDrop={!processedSuccessfully ? handleDrop : undefined}
        onClick={handleUploadAreaClick}
      >
        <input 
          ref={fileInputRef} 
          type="file" 
          multiple 
          accept=".pdf,image/*" 
          onChange={handleChange}
          className="hidden-file-input"
          disabled={isProcessing}
        />
        
        {!processedSuccessfully && !isProcessing && (
          <div className="upload-content">
            <div className="upload-icon">📄</div>
            <div className="upload-text">
              <h4>Upload Documents</h4>
              <p>Drag & drop files here or click to browse</p>
            </div>
          </div>
        )}

        {processedSuccessfully && (
          <div className="success-message" onClick={(e) => e.stopPropagation()}>
            <div className="success-icon">🎉</div>
            <div className="success-text">
              <h4>Processing Complete!</h4>
              <p>Your documents have been successfully processed and indexed</p>
              <div className="success-stats">
                {processingStatus
                  .filter(status => status.message && status.message.includes('Processing complete!'))
                  .map((status, i) => (
                    <span key={i} className="success-stat">{status.message}</span>
                  ))
                }
              </div>
            </div>
          </div>
        )}

        {files.length > 0 && !processedSuccessfully && !isProcessing && (
          <div className="file-list" onClick={(e) => e.stopPropagation()}>
            <div className="file-list-header">
              <h5>Selected Files:</h5>
              <button 
                className="clear-files-button"
                onClick={handleClearFiles}
                type="button"
                disabled={isProcessing}
              >
                ✕ Clear
              </button>
            </div>
            {files.map((file, i) => (
              <div key={i} className="file-item">
                <span className="file-name">{file.name}</span>
                <span className="file-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
              </div>
            ))}
          </div>
        )}

        <div className="upload-actions">
          {processedSuccessfully ? (
            <button 
              className="upload-another-button"
              onClick={handleUploadAnother}
              type="button"
            >
              📁 Upload Another Document
            </button>
          ) : files.length === 0 ? (
            <button 
              className="browse-button"
              onClick={handleBrowseClick}
              type="button"
              disabled={isProcessing}
            >
              📁 Browse Files
            </button>
          ) : (
            <button 
              className={`upload-button ${!files.length ? 'disabled' : ''}`}
              onClick={handleIngestClick}
              type="button"
              disabled={!files.length || isProcessing}
            >
              {isProcessing ? (
                <>
                  <div className="spinner"></div>
                  Processing...
                </>
              ) : (
                <>📥 Ingest & Index</>
              )}
            </button>
          )}
        </div>

        {!processedSuccessfully && !isProcessing && (
          <p className="upload-description">
            PDFs or images. We OCR scans and charts, extract text, and index into Mongo with vector embeddings.
          </p>
        )}
      </div>

      {isProcessing && processingStatus && Array.isArray(processingStatus) && (
        <div className="processing-status">
          <div className="status-header">
            <div className="status-icon">🔄</div>
            <h4>Processing Document...</h4>
          </div>
          <div className="terminal-output">
            {processingStatus
              .filter(status => status && typeof status === 'object')
              .map((status, i) => (
                <div key={i} className={`status-line ${status.type || 'info'}`}>
                  <span className="status-emoji">{status.emoji || '•'}</span>
                  <span className="status-text">{status.message || 'Processing...'}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
