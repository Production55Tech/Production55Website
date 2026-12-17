import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { getProjects } from "@/db/api/ProjectApi";
import { getProjectMedia } from "@/db/api/MediaApi";
import { supabase } from "@/db/utils/supabaseClient";
import { Eye } from "lucide-react";
import HighlightHoverText from "../../components/HighlightHoverText";

export default function PreviewProjectEntry() {
  const { slug } = useParams();
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [previewData, setPreviewData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) {
        setError("No slug provided");
        setLoading(false);
        return;
      }

      try {
        const previewDataKey = `project-preview-${slug}`;
        const previewDataStr = sessionStorage.getItem(previewDataKey);
        let isCreationPreview = false;

        if (previewDataStr) {
          const parsed = JSON.parse(previewDataStr);

          if (Date.now() - parsed.timestamp < 10 * 60 * 1000) {
            setPreviewData(parsed);
            isCreationPreview = true;

            const { tempUploads, thumbnailIndex } = parsed;

            if (tempUploads && tempUploads.length > 0) {
              const thumbIndex =
                thumbnailIndex >= 0 && thumbnailIndex < tempUploads.length ? thumbnailIndex : 0;
              const thumbUpload = tempUploads[thumbIndex];

              if (thumbUpload?.tempPath) {
                const { data } = supabase.storage.from("media").getPublicUrl(thumbUpload.tempPath);
                setThumbnailUrl(data.publicUrl);
                setLoading(false);
                return;
              }
            }
          }
        }

        const projects = await getProjects();
        const project = projects.find((p) => p.slug === slug);

        if (!project) {
          setError("Project not found");
          setLoading(false);
          return;
        }

        const media = await getProjectMedia(project.id);
        const thumbnail = media.find((m) => m.is_thumbnail === true);

        if (!thumbnail?.file_path) {
          setError("No thumbnail found");
          setLoading(false);
          return;
        }

        setThumbnailUrl(thumbnail.file_path);
        setPreviewData({
          title: project.title,
          slug: project.slug,
          director: project.director,
          client: project.client,
          brief_description: project.brief_description,
          full_description: project.full_description,
        });
      } catch (err) {
        console.error("Error fetching preview:", err);
        setError("Failed to load preview");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [slug]);

  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-prod-pink border-t-transparent" />
      </div>
    );
  }

  if (error || !thumbnailUrl) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-black text-white">
        <div className="text-center">
          <p className="text-xl">{error || "No preview available"}</p>
          <p className="text-gray-500 mt-2">Thumbnail not found</p>
        </div>
      </div>
    );
  }

  const title = previewData?.title || "Untitled";
  const director = previewData?.director;
  const client = previewData?.client;
  const briefDesc = previewData?.brief_description;
  const fullDesc = previewData?.full_description;

  return (
    <div>
      {/* first page - Hero/Thumbnail */}
      <div className="w-full h-screen relative">
        <div className="absolute top-6 right-4 z-10">
          <div className="flex p-1 px-2 gap-1 bg-white text-black text-[0.9rem] font-prodFont uppercase rounded-lg justify-center items-center">
            <Eye className="text-prod-pink" />
            Preview only (This is how it would look on the client side)
          </div>
        </div>
        <img src={thumbnailUrl} className="w-full h-full object-cover" />
        <HighlightHoverText
          text={title}
          className="absolute bottom-5 left-5 text-white text-[13rem] font-prodFont-bold font-bold uppercase select-none leading-0 overflow-hidden"
        />
      </div>
      {/* second page */}
      <div className="w-full h-screen bg-black text-8xl">details here idk layout </div>
    </div>
  );
}
