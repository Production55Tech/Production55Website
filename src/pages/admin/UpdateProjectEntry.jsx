import { ArrowLeft, Upload, Eye, AlertCircle, CheckCircle, ImageIcon, Loader2 } from "lucide-react";
import {
  FileUpload,
  FileUploadDropZone,
  FileListItemProgressBar,
  FileListItemProgressFill,
} from "@/components/fileUploader/application/file-upload/file-upload-base";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { updateProject, getProjects } from "@/db/api/ProjectApi";
import {
  uploadMultipleToTemp,
  moveTempToProject,
  cleanupTempUploads,
  getProjectMedia,
} from "@/db/api/MediaApi";
import { supabase } from "@/db/utils/supabaseClient";

export default function UpdateProjectEntry() {
  const navigate = useNavigate();
  const { id } = useParams();
  const projectId = parseInt(id, 10);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [files, setFiles] = useState([]);
  const [thumbnailIndex, setThumbnailIndex] = useState(0);
  const [tempUploads, setTempUploads] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [existingMedia, setExistingMedia] = useState([]);

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    director: "",
    client: "",
    brief_description: "",
    full_description: "",
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const projects = await getProjects();
        const project = projects.find((p) => p.id === projectId);
        if (project) {
          setFormData({
            title: project.title || "",
            slug: project.slug || "",
            director: project.director || "",
            client: project.client || "",
            brief_description: project.brief_description || "",
            full_description: project.full_description || "",
          });
        }

        const media = await getProjectMedia(projectId);
        setExistingMedia(media);

        const validMedia = media.filter((m) => m.file_path && !m.file_path.includes("/temp/"));

        const existingFiles = validMedia.map((m, i) => ({
          id: `existing-${m.id}`,
          name: m.file_path?.split("/").pop() || `image-${i}`,
          size: 0,
          progress: 100,
          failed: false,
          file: null,
          tempUploaded: false,
          isExisting: true,
          mediaId: m.id,
          previewUrl: m.file_path,
          display_order: m.display_order,
          is_thumbnail: m.is_thumbnail,
        }));

        existingFiles.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

        setFiles(existingFiles);

        const thumbIndex = existingFiles.findIndex((f) => f.is_thumbnail);
        setThumbnailIndex(thumbIndex >= 0 ? thumbIndex : existingFiles.length > 0 ? 0 : -1);
      } catch (err) {
        console.error("Failed to load project:", err);
        setError("Failed to load project data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [projectId]);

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
      isExisting: false,
    }));

    setFiles((prev) => {
      const startIndex = prev.length;
      const updated = [...prev, ...newFiles];
      if (prev.length === 0 && newFiles.length > 0) {
        setThumbnailIndex(0);
      }
      return updated;
    });

    const startIndex = files.length;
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

      if (file.isExisting && file.mediaId) {
        setExistingMedia((prevMedia) => prevMedia.filter((m) => m.id !== file.mediaId));
      }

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
      const projectData = {
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        director: formData.director.trim() || null,
        client: formData.client.trim() || null,
        brief_description: formData.brief_description.trim() || null,
        full_description: formData.full_description.trim() || null,
      };

      await updateProject(projectId, projectData);

      // Separate new and existing files
      const newFiles = files.filter((f) => !f.isExisting);
      const existingFiles = files.filter((f) => f.isExisting);

      // Find which file is the thumbnail (by ID)
      const thumbnailFile = files[thumbnailIndex];
      const thumbnailIsNew = thumbnailFile && !thumbnailFile.isExisting;
      const thumbnailIsExisting = thumbnailFile && thumbnailFile.isExisting;

      // Calculate thumbnail index for NEW files only (for moveTempToProject)
      const newFileThumbnailIndex = thumbnailIsNew
        ? newFiles.findIndex((f) => f.id === thumbnailFile.id)
        : -1; // No new file is thumbnail

      // 1. Upload new files to project
      if (tempUploads.length > 0) {
        await moveTempToProject(tempUploads, projectId, newFileThumbnailIndex);
      }

      // 2. Update existing media: set display_order and is_thumbnail
      // First, reset all existing to not thumbnail
      for (let i = 0; i < existingFiles.length; i++) {
        const file = existingFiles[i];
        if (file.mediaId) {
          const isThumbnail = thumbnailIsExisting && file.id === thumbnailFile.id;
          await supabase
            .from("media")
            .update({
              display_order: i,
              is_thumbnail: isThumbnail,
            })
            .eq("id", file.mediaId);
        }
      }

      // 3. If thumbnail is a NEW file, we already set it in moveTempToProject
      // But we also need to ensure existing media don't have is_thumbnail=true
      // (moveTempToProject only sets thumbnail for new files)
      if (thumbnailIsNew) {
        for (const file of existingFiles) {
          if (file.mediaId) {
            await supabase
              .from("media")
              .update({ is_thumbnail: false })
              .eq("id", file.mediaId);
          }
        }
      }

      navigate("/admin/dashboard/project", { replace: true });
    } catch (err) {
      console.error("Update error:", err);
      setError(err.message || "Failed to update project");
      setFiles((prev) => prev.map((f) => ({ ...f, failed: true })));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = async () => {
    await cleanupTempUploads(tempUploads);
    navigate("/admin/dashboard/project");
  };

  useEffect(() => {
    return () => {
      cleanupTempUploads(tempUploads);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="w-full h-full p-5">
        <div className="w-full h-full grid grid-rows-[9vh_1fr] p-4 bg-white/5 rounded-lg">
          <div className="flex items-center justify-center h-full">
            <Loader2 className="size-8 text-prod-pink animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  return (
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
              <a
                href={`/gallery/${formData.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (!validateForm()) {
                    e.preventDefault();
                    return;
                  }
                  const previewData = {
                    title: formData.title,
                    slug: formData.slug,
                    director: formData.director,
                    client: formData.client,
                    brief_description: formData.brief_description,
                    full_description: formData.full_description,
                    thumbnailIndex,
                    tempUploads: tempUploads.map((t) => ({
                      tempPath: t.tempPath,
                      fileName: t.fileName,
                      size: t.size,
                    })),
                    timestamp: Date.now(),
                  };
                  localStorage.setItem(`project-preview-${formData.slug}`, JSON.stringify(previewData));
                }}
                className="flex items-center gap-2 py-3 px-4 bg-white rounded-lg text-prod-pink transition-colors hover:bg-prod-pink/90 hover:text-white"
                style={isSubmitting ? { opacity: 0.5, pointerEvents: 'none' } : {}}
              >
                <Eye size={20} />
                <span className="text-2xl uppercase">Preview</span>
              </a>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex items-center gap-2 py-3 px-4 bg-prod-pink rounded-lg text-black transition-colors hover:bg-prod-pink/90 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload size={20} />
                <span className="text-2xl uppercase">
                  {isSubmitting ? "Updating..." : "Update"}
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
              <div className="flex flex-col gap-1 col-span-2">
                <label className="text-sm font-medium text-gray-300">Placeholder</label>
                <input
                  type="text"
                  name="client"
                  placeholder="wala rani gamit."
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
                        previewUrl={f.previewUrl}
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
