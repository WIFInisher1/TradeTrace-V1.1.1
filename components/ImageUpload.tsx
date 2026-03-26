
import React, { useState, useRef, useEffect } from 'react';
import { Button } from './Button';
import { uploadFileAndSync, deleteFileAndSync } from '../services/syncService';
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
        const base64 = reader.result as string;
        try {
          // 1. Upload to storage
          const downloadUrl = await uploadFileAndSync(tradeId, base64, { notes });
          
          // 2. AI Analysis
          const aiData = await analyzeChartImage(base64);
          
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

  const handleDelete = async () => {
    if (!image) return;
    setIsUploading(true);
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
