import { X, ExternalLink, ImageIcon, Maximize2 } from "lucide-react";
import { motion } from "motion/react";
import { supabase } from "@/db/utils/supabaseClient";
import { cx } from "@/utils/cx";

/**
 * Reusable preview modal for admin create/update pages
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether modal is open
 * @param {Function} props.onClose - Close handler
 * @param {string} props.type - Entry type: "project" | "crew" | "gear"
 * @param {Object} props.formData - Form data object
 * @param {Array} props.tempUploads - Array of temp upload results
 * @param {number} props.thumbnailIndex - Current thumbnail index
 * @param {string} props.title - Preview title (defaults to formData title/name)
 * @param {string} props.slug - Slug for public page link
 * @param {string} props.publicRoute - Public route path (e.g., "/project/:slug")
 */
export default function PreviewModal({
  isOpen,
  onClose,
  type = "project",
  formData = {},
  tempUploads = [],
  thumbnailIndex = 0,
  title = "",
  slug = "",
  publicRoute = "",
}) {
  if (!isOpen) return null;

  // Build preview image URLs from temp uploads
  const getPreviewImageUrls = () => {
    return tempUploads
      .map((t, i) => {
        const { data } = supabase.storage.from("media").getPublicUrl(t.tempPath);
        return {
          url: data.publicUrl,
          isThumbnail: i === thumbnailIndex,
          displayOrder: i,
          name: t.fileName,
        };
      })
      .sort((a, b) => a.displayOrder - b.displayOrder);
  };

  const previewImages = getPreviewImageUrls();
  const displayTitle =
    title || formData.title || formData.crew_name || formData.equipment_name || "Untitled";

  const typeLabels = {
    project: {
      icon: ImageIcon,
      label: "Project",
      color: "bg-prod-pink/20 text-prod-pink",
    },
    crew: {
      icon: ImageIcon,
      label: "Crew Member",
      color: "bg-blue-500/20 text-blue-400",
    },
    gear: {
      icon: ImageIcon,
      label: "Equipment",
      color: "bg-green-500/20 text-green-400",
    },
  };

  const {
    icon: TypeIcon,
    label: typeLabel,
    color: typeColor,
  } = typeLabels[type] || typeLabels.project;

  const fieldConfigs = {
    project: [
      { key: "slug", label: "Slug", mono: true },
      { key: "director", label: "Director" },
      { key: "client", label: "Client" },
    ],
    crew: [],
    gear: [
      { key: "category", label: "Category" },
      { key: "quantity", label: "Quantity" },
      { key: "price", label: "Price (PHP)", prefix: "₱" },
    ],
  };

  const fields = fieldConfigs[type] || [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${typeLabel} preview`}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-primary rounded-xl shadow-2xl border border-white/10"
      >
        {/* Preview Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between p-4 border-b border-white/10 bg-primary/95 backdrop-blur-sm rounded-t-xl">
          <div className="flex items-center gap-3">
            <div className={cx("w-12 h-12 rounded-lg flex items-center justify-center", typeColor)}>
              <TypeIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Preview: {displayTitle}</h3>
              <p className="text-sm text-gray-400">
                This is how your {typeLabel.toLowerCase()} will appear publicly
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {publicRoute && slug && (
              <button
                onClick={() => window.open(publicRoute.replace(":slug", slug), "_blank")}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-300 hover:text-white transition-colors"
                title="Open in new tab"
              >
                <ExternalLink className="w-4 h-4" />
                <span>View Public Page</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/10"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Preview Content */}
        <div className="p-6">
          {/* Hero/Thumbnail Section */}
          <div className="mb-8">
            {previewImages.length > 0 ? (
              <div className="relative aspect-video rounded-xl overflow-hidden bg-white/5">
                {previewImages.map((img, idx) => (
                  <img
                    key={img.name}
                    src={img.url}
                    alt={`${displayTitle} - Image ${idx + 1}`}
                    className={cx(
                      "absolute inset-0 w-full h-full object-cover transition-opacity duration-500",
                      img.isThumbnail ? "opacity-100 z-10" : "opacity-0",
                    )}
                  />
                ))}
                {previewImages.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                    {previewImages.map((img, idx) => (
                      <button
                        key={img.name}
                        className={cx(
                          "w-2.5 h-2.5 rounded-full transition-all",
                          img.isThumbnail ? "bg-prod-pink w-8" : "bg-white/50 hover:bg-white",
                        )}
                        aria-label={`View image ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-video rounded-xl bg-white/5 flex items-center justify-center border border-dashed border-white/20">
                <div className="text-center text-gray-500">
                  <ImageIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No images uploaded</p>
                </div>
              </div>
            )}
          </div>

          {/* Details Grid */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Info Panel */}
            <div className="space-y-4">
              <h4 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                {typeLabel} Information
              </h4>
              <dl className="space-y-3 text-gray-300">
                {fields.map(
                  (field) =>
                    formData[field.key] && (
                      <div key={field.key}>
                        <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {field.label}
                        </dt>
                        <dd className={cx(field.mono && "font-mono text-sm")}>
                          {field.prefix || ""}
                          {formData[field.key]}
                        </dd>
                      </div>
                    ),
                )}
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Images
                  </dt>
                  <dd>
                    {previewImages.length} image
                    {previewImages.length !== 1 ? "s" : ""}
                  </dd>
                </div>
                {previewImages.length > 0 && (
                  <div>
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Thumbnail
                    </dt>
                    <dd>
                      Image {thumbnailIndex + 1} of {previewImages.length}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Descriptions Panel */}
            <div className="space-y-4">
              <h4 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                Descriptions
              </h4>
              <div className="space-y-4">
                {formData.brief_description && (
                  <div>
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Brief Description
                    </dt>
                    <dd className="text-gray-300 whitespace-pre-wrap">
                      {formData.brief_description}
                    </dd>
                  </div>
                )}
                {formData.full_description && (
                  <div>
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Full Description
                    </dt>
                    <dd className="text-gray-300 whitespace-pre-wrap">
                      {formData.full_description}
                    </dd>
                  </div>
                )}
                {formData.description && (
                  <div>
                    <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Description
                    </dt>
                    <dd className="text-gray-300 whitespace-pre-wrap">{formData.description}</dd>
                  </div>
                )}
                {!formData.brief_description &&
                  !formData.full_description &&
                  !formData.description && (
                    <p className="text-gray-500 italic">No descriptions provided</p>
                  )}
              </div>
            </div>
          </div>

          {/* Gallery Preview */}
          {previewImages.length > 1 && (
            <div className="mt-8">
              <h4 className="text-xl font-bold text-white border-b border-white/10 pb-2 mb-4">
                All Images
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {previewImages.map((img, idx) => (
                  <div
                    key={img.name}
                    className={cx(
                      "relative aspect-square rounded-lg overflow-hidden bg-white/5",
                      img.isThumbnail && "ring-2 ring-prod-pink",
                    )}
                  >
                    <img
                      src={img.url}
                      alt={`${displayTitle} - Image ${idx + 1}`}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                    />
                    {img.isThumbnail && (
                      <div className="absolute top-2 left-2 bg-prod-pink text-white text-xs px-2 py-1 rounded">
                        Thumbnail
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                      {idx + 1} / {previewImages.length}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
