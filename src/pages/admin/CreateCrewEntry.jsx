import { ArrowLeft, Upload, Eye, AlertCircle, CheckCircle, ImageIcon, Loader2 } from "lucide-react";
import {
  FileUpload,
  FileUploadDropZone,
  FileListItemProgressBar,
  FileListItemProgressFill,
} from "@/components/fileUploader/application/file-upload/file-upload-base";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { createCrew } from "../../db/api/CrewApi";
import { uploadMultipleToTemp, moveTempToCrew, cleanupTempUploads } from "@/db/api/MediaApi";
import PreviewModal from "@/components/admin/PreviewModal";

export default function CreateCrewEntry() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [files, setFiles] = useState([]);
  const [thumbnailIndex, setThumbnailIndex] = useState(0);
  const [tempUploads, setTempUploads] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const [formData, setFormData] = useState({
    id: "",
    crew_name: "",
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const processedDropRef = useRef(new Set());

  const getFileSignature = (file) => {
    return `${file.name}-${file.size}-${file.lastModified}`;
  };

  const handleDrop = (fileList) => {
    const filesArray = Array.from(fileList);

    const signatures = filesArray.map(getFileSignature);
    const batchKey = signatures.sort().join("|");
    const now = Date.now();

    const existingKeys = Array.from(processedDropRef.current).filter(
      (key) => key.startsWith(`${batchKey}:`) && now - parseInt(key.split(":")[1]) < 1000,
    );

    if (existingKeys.length > 0) {
      return;
    }

    processedDropRef.current.add(`${batchKey}:${now}`);

    if (processedDropRef.current.size > 50) {
      const cutoff = now - 10000;
      for (const key of processedDropRef.current) {
        const timestamp = parseInt(key.split(":")[1]);
        if (timestamp < cutoff) {
          processedDropRef.current.delete(key);
        }
      }
    }

    const newFiles = filesArray.map((file, i) => ({
      id: Date.now() + i,
      name: file.name,
      size: file.size,
      progress: 0,
      failed: false,
      file: file,
      tempUploaded: false,
    }));

    // Capture startIndex from the functional update to avoid stale closure
    let startIndex = 0;
    setFiles((prev) => {
      startIndex = prev.length;
      const updated = [...prev, ...newFiles];
      if (prev.length === 0 && newFiles.length > 0) {
        setThumbnailIndex(0);
      }
      return updated;
    });

    uploadToTemp(
      newFiles.map((f) => f.file),
      startIndex,
    );
  };

  const uploadToTemp = async (fileList, startIndex = 0) => {
    setIsUploading(true);
    try {
      const results = await uploadMultipleToTemp(fileList, (fileIndex, progress) => {
        const globalIndex = startIndex + fileIndex;
        setFiles((prev) =>
          prev.map((f, i) =>
            i === globalIndex ? { ...f, progress, tempUploaded: progress === 100 } : f,
          ),
        );
      });
      setTempUploads((prev) => [...prev, ...results]);
    } catch (err) {
      console.error("Temp upload error:", err);
      setFiles((prev) => prev.map((f) => (f.tempUploaded ? f : { ...f, failed: true })));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = (fileId) => {
    setFiles((prev) => {
      const index = prev.findIndex((f) => f.id === fileId);
      const file = prev[index];
      const updated = prev.filter((f) => f.id !== fileId);
      if (index === thumbnailIndex) {
        setThumbnailIndex(updated.length > 0 ? 0 : -1);
      } else if (index < thumbnailIndex) {
        setThumbnailIndex(thumbnailIndex - 1);
      }
      if (file.tempUploaded) {
        setTempUploads((prevTemp) => prevTemp.filter((t) => t.file !== file.file));
      }
      return updated;
    });
  };

  const handleRetry = (fileId) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId ? { ...f, progress: 0, failed: false, tempUploaded: false } : f,
      ),
    );
    const file = files.find((f) => f.id === fileId);
    if (file) {
      const fileIndex = files.findIndex((f) => f.id === fileId);
      uploadToTemp([file.file], fileIndex);
    }
  };

  const handleSetThumbnail = (fileId) => {
    setFiles((prev) => {
      const index = prev.findIndex((f) => f.id === fileId);
      if (index !== -1) {
        setThumbnailIndex(index);
      }
      return prev;
    });
  };

  const handleReorder = (fromIndex, toIndex) => {
    setFiles((prev) => {
      const updated = [...prev];
      const [removed] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, removed);
      return updated;
    });
    setTempUploads((prev) => {
      const updated = [...prev];
      const [removed] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, removed);
      return updated;
    });
    setThumbnailIndex((prev) => {
      if (prev === fromIndex) return toIndex;
      if (fromIndex < prev && toIndex >= prev) return prev - 1;
      if (fromIndex > prev && toIndex <= prev) return prev + 1;
      return prev;
    });
  };

  const validateForm = () => {
    if (!formData.crew_name.trim()) {
      setError("Crew name is required!");
      return false;
    }
    if (files.length === 0) {
      setError("At least one image is required");
      return false;
    }
    if (thumbnailIndex === -1) {
      setError("Please select a thumbnail image");
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    setError("");

    try {
      const crewData = {
        crew_name: formData.crew_name.trim(),
      };

      const crew = await createCrew(crewData);

      await moveTempToCrew(tempUploads, crew.id, thumbnailIndex);

      await cleanupTempUploads(tempUploads);

      navigate("/admin/dashboard/crew", { replace: true });
    } catch (err) {
      console.error("Upload error:", err);
      setError(err.message || "Failed to add crew member");
      setFiles((prev) => prev.map((f) => ({ ...f, failed: true })));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = async () => {
    await cleanupTempUploads(tempUploads);
    navigate("/admin/dashboard/crew");
  };

  useEffect(() => {
    return () => {
      cleanupTempUploads(tempUploads);
    };
  }, []);

  return (
    <>
      <div className="w-full h-full p-5">
        <div className="w-full h-full grid grid-rows-[9vh_1fr] p-4 bg-white/5 rounded-lg">
          <div className="grid grid-rows-[6vh_3vh] gap-3">
            <div className="flex items-center justify-between">
              <button
                onClick={handleBack}
                disabled={isSubmitting}
                className="flex items-center gap-2 py-3 px-4 bg-white rounded-lg text-black transition-colors hover:bg-prod-pink hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowLeft size={22} />
                <span className="text-2xl uppercase">Back</span>
              </button>
              <div className="flex items-center justify-end gap-4">
                <button
                  onClick={() => {
                    if (validateForm()) setIsPreviewOpen(true);
                  }}
                  className="flex items-center gap-2 py-3 px-4 bg-white rounded-lg text-prod-pink transition-colors hover:bg-prod-pink/90 hover:text-white"
                  disabled={isSubmitting}
                >
                  <Eye size={20} />
                  <span className="text-2xl uppercase">Preview</span>
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex items-center gap-2 py-3 px-4 bg-prod-pink rounded-lg text-black transition-colors hover:bg-prod-pink/90 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload size={20} />
                  <span className="text-2xl uppercase">
                    {isSubmitting ? "Creating..." : "Create"}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-6 py-5 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300">
                <AlertCircle size={20} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-[60%_40%] pt-10">
            <div className="flex flex-col gap-4 px-6 pr-10">
              <div className="uppercase text-4xl text-prod-pink">Entry Details</div>
              <div className="grid grid-cols-6 gap-5">
                <div className="flex flex-col gap-1 col-span-3">
                  <label className="text-sm font-medium text-gray-300">Crew Name *</label>
                  <input
                    type="text"
                    name="crew_name"
                    placeholder="Juan dela Cruz"
                    value={formData.crew_name}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                    className="border-2 w-full border-white/40 rounded-lg h-[3.5vh] font-prodFont p-2 bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-prod-pink focus:border-transparent transition-colors duration-100 disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col h-full pr-6">
              <div className="h-full rounded-lg flex flex-col overflow-hidden">
                <FileUpload.Root className="flex flex-col h-full">
                  <div className="sticky top-0 z-10 bg-white/5">
                    <FileUpload.DropZone
                      onDropFiles={handleDrop}
                      accept="image/*"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="flex-1 overflow-y-auto pr-1">
                    <FileUpload.List className="h-0">
                      {files.map((f, index) => (
                        <FileUpload.ListItemProgressBar
                          key={f.id}
                          name={f.name}
                          size={f.size}
                          progress={f.progress}
                          failed={f.failed}
                          isThumbnail={index === thumbnailIndex}
                          onDelete={() => handleDelete(f.id)}
                          onRetry={() => handleRetry(f.id)}
                          onSetThumbnail={() => handleSetThumbnail(f.id)}
                          index={index}
                          onReorder={handleReorder}
                          file={f.file}
                        />
                      ))}
                    </FileUpload.List>
                  </div>
                </FileUpload.Root>
              </div>
            </div>
          </div>
        </div>
      </div>
      <PreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        type="crew"
        formData={formData}
        tempUploads={tempUploads}
        thumbnailIndex={thumbnailIndex}
        title={formData.crew_name}
      />
    </>
  );
}
