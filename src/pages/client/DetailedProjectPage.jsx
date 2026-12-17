import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { getProjects } from "@/db/api/ProjectApi";
import { getProjectMedia } from "@/db/api/MediaApi";
import { Eye } from "lucide-react";
import HighlightHoverText from "@/components/HighlightHoverText";

export default function DetailedProjectPage() {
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
        console.error("Error fetching project:", err);
        setError("Failed to load project");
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
          <p className="text-xl">{error || "Project not available"}</p>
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
            <span>Project View</span>
          </div>
        </div>
        <img src={thumbnailUrl} className="w-full h-full object-cover" />
        <HighlightHoverText
          text={title}
          className="absolute bottom-5 left-5 text-white text-[13rem] font-prodFont-bold font-bold uppercase select-none leading-0"
        />
      </div>

      {/* second page - Details */}
      <div className="w-full h-screen bg-black text-white p-10 flex flex-col justify-between">
        <div className="space-y-8">
          <div>
            <h1 className="text-5xl font-bold font-prodFont-bold">{title}</h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {director && (
              <div>
                <p className="text-xl font-medium">{director}</p>
              </div>
            )}
            {client && (
              <div>
                <p className="text-xl font-medium">{client}</p>
              </div>
            )}
          </div>

          {briefDesc && (
            <div>
              <p className="text-sm text-gray-500 uppercase tracking-wider mb-2">
                Brief Description
              </p>
              <p className="text-lg leading-relaxed whitespace-pre-wrap">{briefDesc}</p>
            </div>
          )}

          {fullDesc && (
            <div>
              <p className="text-sm text-gray-500 uppercase tracking-wider mb-2">
                Full Description
              </p>
              <p className="text-lg leading-relaxed whitespace-pre-wrap">{fullDesc}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
