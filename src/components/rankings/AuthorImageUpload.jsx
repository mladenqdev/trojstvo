import { useState, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { compressImage, validateMedia } from "../../lib/imageCompression";

export default function AuthorImageUpload({ imageUrl, onChange, onError }) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    onError("");

    const validation = validateMedia(file);
    if (!validation.valid) {
      onError(validation.error);
      return;
    }
    if (validation.mediaType !== "image") {
      onError("Дозвољене су само слике");
      return;
    }

    setUploading(true);

    const uploadFile = await compressImage(file);
    const fileExt =
      uploadFile.type === "image/jpeg" ? "jpg" : file.name.split(".").pop();
    const fileName = `author-${Date.now()}.${fileExt}`;
    const filePath = `authors/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("photos")
      .upload(filePath, uploadFile, { contentType: uploadFile.type });

    if (uploadError) {
      onError("Грешка при аплоуду слике");
      setUploading(false);
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("photos").getPublicUrl(filePath);

    onChange(publicUrl);
    setUploading(false);
  };

  const handleRemoveImage = async () => {
    if (!imageUrl) return;

    // Extract file path from URL
    const urlParts = imageUrl.split("/photos/");
    if (urlParts.length > 1) {
      const filePath = urlParts[1];
      await supabase.storage.from("photos").remove([filePath]);
    }

    onChange("");
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Слика аутора
      </label>
      <div className="flex items-start gap-4">
        {imageUrl ? (
          <div className="relative">
            <img
              src={imageUrl}
              alt="Author"
              className="w-24 h-24 object-cover rounded-lg"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="absolute -top-2 -right-2 w-6 h-6 bg-accent-danger rounded-full
                       flex items-center justify-center text-white text-xs"
            >
              ×
            </button>
          </div>
        ) : (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="w-24 h-24 bg-dark-bg border border-dark-border border-dashed rounded-lg
                     flex items-center justify-center cursor-pointer hover:border-gray-500 transition-colors"
          >
            {uploading ? (
              <span className="text-gray-500 text-xs">...</span>
            ) : (
              <svg
                className="w-8 h-8 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
            )}
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
      </div>
    </div>
  );
}
