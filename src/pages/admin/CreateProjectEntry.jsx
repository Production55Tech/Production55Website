import { ArrowLeft, Upload, Eye, AlertCircle, CheckCircle } from "lucide-react";
import {
  FileUpload,
  FileUploadDropZone,
  FileListItemProgressBar,
  FileListItemProgressFill,
} from "@/components/fileUploader/application/file-upload/file-upload-base";
import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { createProject } from "@/db/api/ProjectApi";
import { uploadMediaFiles } from "@/db/api/MediaApi";

export default function CreateProjectEntry() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [files, setFiles] = useState([]);

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    director: "",
    client: "",
    brief_description: "",
    full_description: "",
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDrop = (fileList) => {
    const newFiles = Array.from(fileList).map((file, i) => ({
      id: Date.now() + i,
      name: file.name,
      size: file.size,
      progress: 0,
      failed: false,
      file: file,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const handleDelete = (fileId) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleRetry = (fileId) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId ? { ...f, progress: 0, failed: false } : f
      )
    );
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      setError("Project name is required");
      return false;
    }
    if (!formData.slug.trim()) {
      setError("Slug is required");
      return false;
    }
    if (files.length === 0) {
      setError("At least one image is required");
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    setError("");

    try {
      const projectData = {
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        director: formData.director.trim() || null,
        client: formData.client.trim() || null,
        brief_description: formData.brief_description.trim() || null,
        full_description: formData.full_description.trim() || null,
      };

      const project = await createProject(projectData);

      const fileObjects = files.map((f) => f.file);
      await uploadMediaFiles(fileObjects, project.id, (fileIndex, progress) => {
        setFiles((prev) =>
          prev.map((f, i) =>
            i === fileIndex ? { ...f, progress, failed: progress === 100 ? false : f.failed } : f
          )
        );
      });

      navigate("/admin/dashboard/project", { replace: true });
    } catch (err) {
      console.error("Upload error:", err);
      setError(err.message || "Failed to create project");
      setFiles((prev) =>
        prev.map((f) => (f.progress < 100 ? { ...f, failed: true } : f))
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className="w-full h-full p-5">
      <div className="w-full h-full grid grid-rows-[5vh_1fr] p-4 bg-white/5 rounded-lg">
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
              <span className="text-2xl uppercase">{isSubmitting ? "Creating..." : "Create"}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 px-6 py-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300">
            <AlertCircle size={20} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-[60%_40%] pt-12 gap-6">
          <div className="flex flex-col gap-4 px-6 pr-10">
            <div className="uppercase text-4xl text-prod-pink">Entry Details</div>
            <div className="grid grid-cols-6 gap-5">
              <div className="flex flex-col gap-1 col-span-3">
                <label className="text-sm font-medium text-gray-300">Name *</label>
                <input
                  type="text"
                  name="title"
                  placeholder="project name"
                  value={formData.title}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  className="border-2 w-full border-white/40 rounded-lg h-[3.5vh] font-prodFont p-2 bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-prod-pink focus:border-transparent transition-colors duration-100 disabled:opacity-50"
                />
              </div>
              <div className="flex flex-col gap-1 col-span-3">
                <label className="text-sm font-medium text-gray-300">Slug *</label>
                <input
                  type="text"
                  name="slug"
                  placeholder="project-name"
                  value={formData.slug}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  className="border-2 w-full border-white/40 rounded-lg h-[3.5vh] font-prodFont p-2 bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-prod-pink focus:border-transparent transition-colors duration-100 disabled:opacity-50"
                />
              </div>
              <div className="flex flex-col gap-1 col-span-2">
                <label className="text-sm font-medium text-gray-300">Director</label>
                <input
                  type="text"
                  name="director"
                  placeholder="dodong/inday"
                  value={formData.director}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  className="border-2 w-full border-white/40 rounded-lg h-[3.5vh] font-prodFont p-2 bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-prod-pink focus:border-transparent transition-colors duration-100 disabled:opacity-50"
                />
              </div>
              <div className="flex flex-col gap-1 col-span-2">
                <label className="text-sm font-medium text-gray-300">Client</label>
                <input
                  type="text"
                  name="client"
                  placeholder="warning bros"
                  value={formData.client}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  className="border-2 w-full border-white/40 rounded-lg h-[3.5vh] font-prodFont p-2 bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-prod-pink focus:border-transparent transition-colors duration-100 disabled:opacity-50"
                />
              </div>
              <div className="flex flex-col gap-1 col-span-6">
                <label className="text-sm font-medium text-gray-300">Brief Description</label>
                <textarea
                  name="brief_description"
                  placeholder="lorem ipsum?"
                  rows={2}
                  value={formData.brief_description}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  className="border-2 w-full border-white/40 rounded-lg font-prodFont p-2 bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-prod-pink focus:border-transparent transition-colors duration-100 disabled:opacity-50"
                />
              </div>
              <div className="flex flex-col gap-1 col-span-6">
                <label className="text-sm font-medium text-gray-300">Full Description</label>
                <textarea
                  name="full_description"
                  placeholder="Project description..."
                  rows={3}
                  value={formData.full_description}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                  className="border-2 w-full border-white/40 rounded-lg font-prodFont p-2 bg-white/5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-prod-pink focus:border-transparent transition-colors duration-100 disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col p-2 h-full">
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
                    {files.map((f) => (
                      <FileUpload.ListItemProgressBar
                        key={f.id}
                        name={f.name}
                        size={f.size}
                        progress={f.progress}
                        failed={f.failed}
                        onDelete={() => handleDelete(f.id)}
                        onRetry={() => handleRetry(f.id)}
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
  );
}
