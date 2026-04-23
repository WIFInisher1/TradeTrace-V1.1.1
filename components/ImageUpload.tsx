
import React, { useState, useRef, useEffect } from 'react';
import { Button } from './Button';
import { uploadFileAndSync, deleteFileAndSync } from '../services/syncService';
import { ConfirmationModal } from './ConfirmationModal';
import { Upload, RefreshCw, Loader2, Trash2, Sparkles } from 'lucide-react';
import { analyzeChartImage, ExtractedTradeInfo } from '../services/aiService';

interface ImageUploadProps {
  tradeId: string;
  initialImage?: string;
  onSave: (imageUrl: string, aiData?: ExtractedTradeInfo) => void;
  notes?: string;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ tradeId, initialImage, onSave, notes }) => {
  const [image, setImage] = useState<string | null>(initialImage || null);
  const [isUploading, setIsUploading] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setImage(initialImage || null);
  }, [initialImage]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const originalBase64 = reader.result as string;
        
        // Compress image before upload
        const compressedBase64 = await compressImage(originalBase64);
        
        try {
          // 1. Upload to storage
          const downloadUrl = await uploadFileAndSync(tradeId, compressedBase64, { notes });
          
          // 2. AI Analysis
          const aiData = await analyzeChartImage(compressedBase64);
          
          setImage(downloadUrl);
          onSave(downloadUrl, aiData || undefined);
        } catch (err) {
          console.error("Upload or AI analysis failed", err);
          // Still save the image even if AI fails
        } finally {
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const compressImage = (base64: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1280;
        const MAX_HEIGHT = 720;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7)); // 70% quality JPEG
      };
    });
  };

  const handleDelete = async () => {
    if (!image) return;
    setShowConfirmDelete(true);
  };

  const confirmDelete = async () => {
    setIsUploading(true);
    setShowConfirmDelete(false);
    try {
      await deleteFileAndSync(tradeId);
      setImage(null);
      onSave('');
    } catch (err) {
      console.error("Delete failed", err);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      {showConfirmDelete && (
        <ConfirmationModal
          title="Delete Photo?"
          message="Are you sure you want to delete this chart screenshot? This action is permanent."
          onConfirm={confirmDelete}
          onCancel={() => setShowConfirmDelete(false)}
          isLoading={isUploading}
        />
      )}
      <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 rounded-xl p-4 bg-slate-800/50 min-h-[200px]">
        {isUploading ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
            <p className="text-sm text-slate-400 font-bold uppercase tracking-widest">Processing...</p>
          </div>
        ) : image ? (
          <div className="relative group w-full">
            <img src={image} alt="Chart" className="max-h-96 w-full object-contain rounded-lg shadow-xl" />
            <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-2 bg-slate-900/80 hover:bg-slate-800 rounded-full transition-colors"
                title="Replace Image"
              >
                <RefreshCw className="w-4 h-4 text-white" />
              </button>
              <button 
                onClick={handleDelete}
                className="p-2 bg-rose-500/80 hover:bg-rose-600 rounded-full transition-colors"
                title="Delete Image"
              >
                <Trash2 className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <Upload className="w-12 h-12 text-slate-500 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Upload your trading chart screenshot</p>
            <Button variant="ghost" className="mt-4" onClick={() => fileInputRef.current?.click()}>
              Choose File
            </Button>
          </div>
        )}
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*" 
          onChange={handleFileChange} 
        />
      </div>
    </div>
  );
};
