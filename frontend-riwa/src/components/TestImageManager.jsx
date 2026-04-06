import React, { useState, useRef, useImperativeHandle } from 'react';
import { simulationService } from '../services/simulationService';

const TestImageManager = React.forwardRef(({ onImagesUpdate }, ref) => {
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // Load images on mount
  React.useEffect(() => {
    loadImages();
  }, []);

  const loadImages = async () => {
    try {
      const data = await simulationService.listImages();
      setImages(data.images || []);
      if (onImagesUpdate) onImagesUpdate(data.count);
    } catch (error) {
      console.error('Failed to load images:', error);
    }
  };

  // Expose loadImages to parent via ref
  useImperativeHandle(ref, () => ({
    loadImages
  }));

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await uploadFiles(files);
    }
  };

  const handleFileSelect = async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadFiles(files);
    }
  };

  const uploadFiles = async (files) => {
    setUploading(true);
    try {
      await simulationService.uploadImages(files);
      await loadImages();
    } catch (error) {
      alert('Failed to upload images: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (filename) => {
    if (!confirm(`Delete ${filename}?`)) return;

    try {
      await simulationService.deleteImage(filename);
      await loadImages();
    } catch (error) {
      alert('Failed to delete image: ' + error.message);
    }
  };

  const handleClearAll = async () => {
    if (!confirm('Delete all test images?')) return;

    try {
      await simulationService.clearAllImages();
      await loadImages();
    } catch (error) {
      alert('Failed to clear images: ' + error.message);
    }
  };

  return (
    <div className="test-image-manager">
      <div className="manager-header">
        <h2>📸 Test Images</h2>
        <div className="image-count">
          {images.length} image{images.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div
        className={`upload-zone ${dragActive ? 'drag-active' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        {uploading ? (
          <div className="upload-status">
            <div className="spinner"></div>
            <p>Uploading...</p>
          </div>
        ) : (
          <div className="upload-prompt">
            <div className="upload-icon">📤</div>
            <p>Drag & drop images here</p>
            <p className="upload-hint">or click to browse</p>
          </div>
        )}
      </div>

      {images.length > 0 && (
        <>
          <div className="image-grid">
            {images.map((img) => (
              <div key={img.filename} className="image-card">
                <div className="image-name">{img.filename}</div>
                <div className="image-size">
                  {(img.size / 1024).toFixed(1)} KB
                </div>
                <button
                  className="delete-btn"
                  onClick={() => handleDelete(img.filename)}
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>

          <button className="clear-all-btn" onClick={handleClearAll}>
            🗑️ Clear All Images
          </button>
        </>
      )}

      <style jsx>{`
        .test-image-manager {
          background: white;
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
        }

        .manager-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .manager-header h2 {
          margin: 0;
          font-size: 22px;
          font-weight: 700;
          color: #1f2937;
        }

        .image-count {
          padding: 6px 14px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 20px;
          font-weight: 600;
          font-size: 14px;
        }

        .upload-zone {
          border: 3px dashed #cbd5e1;
          border-radius: 12px;
          padding: 40px 20px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
          margin-bottom: 20px;
        }

        .upload-zone:hover {
          border-color: #667eea;
          background: rgba(102, 126, 234, 0.05);
        }

        .upload-zone.drag-active {
          border-color: #667eea;
          background: rgba(102, 126, 234, 0.1);
        }

        .upload-icon {
          font-size: 48px;
          margin-bottom: 12px;
        }

        .upload-prompt p {
          margin: 4px 0;
          color: #475569;
        }

        .upload-hint {
          font-size: 14px;
          color: #94a3b8;
        }

        .upload-status {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid rgba(102, 126, 234, 0.2);
          border-top-color: #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .image-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 12px;
          margin-bottom: 16px;
        }

        .image-card {
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          border-radius: 10px;
          padding: 16px;
          position: relative;
          transition: transform 0.2s ease;
        }

        .image-card:hover {
          transform: translateY(-4px);
        }

        .image-name {
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .image-size {
          font-size: 12px;
          color: #64748b;
        }

        .delete-btn {
          position: absolute;
          top: 8px;
          right: 8px;
          background: rgba(239, 68, 68, 0.9);
          border: none;
          border-radius: 6px;
          padding: 6px 10px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .delete-btn:hover {
          background: #dc2626;
          transform: scale(1.1);
        }

        .clear-all-btn {
          width: 100%;
          padding: 12px;
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          color: white;
          border: none;
          border-radius: 10px;
          font-weight: 700;
          font-size: 16px;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .clear-all-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(239, 68, 68, 0.3);
        }
      `}</style>
    </div>
  );
});

TestImageManager.displayName = 'TestImageManager';

export default TestImageManager;
