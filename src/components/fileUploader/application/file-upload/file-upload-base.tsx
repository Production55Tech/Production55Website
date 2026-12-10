import type { ComponentProps, ComponentPropsWithRef } from "react";
import { useId, useRef, useState, useEffect } from "react";
import type { FileIcon } from "@untitledui/file-icons";
import { FileIcon as FileTypeIcon } from "@untitledui/file-icons";
import { CheckCircle, Trash01, UploadCloud02, XCircle } from "@untitledui/icons";
import { SquareSparkles, GripVertical, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/fileUploader/base/buttons/button";
import { ButtonUtility } from "@/components/fileUploader/base/buttons/button-utility";
import { ProgressBar } from "@/components/fileUploader/base/progress-indicators/progress-indicators";
import { FeaturedIcon } from "@/components/fileUploader/foundations/featured-icon/featured-icon";
import { cx } from "../../../../utils/cx";

/**
 * Returns a human-readable file size.
 * @param bytes - The size of the file in bytes.
 * @returns A string representing the file size in a human-readable format.
 */
export const getReadableFileSize = (bytes: number) => {
  if (bytes === 0) return "0 KB";

  const suffixes = ["B", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];

  const i = Math.floor(Math.log(bytes) / Math.log(1024));

  return Math.floor(bytes / Math.pow(1024, i)) + " " + suffixes[i];
};

interface FileUploadDropZoneProps {
  /** The class name of the drop zone. */
  className?: string;
  /**
   * A hint text explaining what files can be dropped.
   */
  hint?: string;
  /**
   * Disables dropping or uploading files.
   */
  isDisabled?: boolean;
  /**
   * Specifies the types of files that the server accepts.
   * Examples: "image/*", ".pdf,image/*", "image/*,video/mpeg,application/pdf"
   */
  accept?: string;
  /**
   * Allows multiple file uploads.
   */
  allowsMultiple?: boolean;
  /**
   * Maximum file size in bytes.
   */
  maxSize?: number;
  /**
   * Callback function that is called with the list of dropped files
   * when files are dropped on the drop zone.
   */
  onDropFiles?: (files: FileList) => void;
  /**
   * Callback function that is called with the list of unaccepted files
   * when files are dropped on the drop zone.
   */
  onDropUnacceptedFiles?: (files: FileList) => void;
  /**
   * Callback function that is called with the list of files that exceed
   * the size limit when files are dropped on the drop zone.
   */
  onSizeLimitExceed?: (files: FileList) => void;
}

export const FileUploadDropZone = ({
  className,
  hint,
  isDisabled,
  accept,
  allowsMultiple = true,
  maxSize,
  onDropFiles,
  onDropUnacceptedFiles,
  onSizeLimitExceed,
}: FileUploadDropZoneProps) => {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isInvalid, setIsInvalid] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const isFileTypeAccepted = (file: File): boolean => {
    if (!accept) return true;

    // Split the accept string into individual types
    const acceptedTypes = accept.split(",").map((type) => type.trim());

    return acceptedTypes.some((acceptedType) => {
      // Handle file extensions (e.g., .pdf, .doc)
      if (acceptedType.startsWith(".")) {
        const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
        return extension === acceptedType.toLowerCase();
      }

      // Handle wildcards (e.g., image/*)
      if (acceptedType.endsWith("/*")) {
        const typePrefix = acceptedType.split("/")[0];
        return file.type.startsWith(`${typePrefix}/`);
      }

      // Handle exact MIME types (e.g., application/pdf)
      return file.type === acceptedType;
    });
  };

  const handleDragIn = (event: React.DragEvent<HTMLDivElement>) => {
    if (isDisabled) return;

    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragOut = (event: React.DragEvent<HTMLDivElement>) => {
    if (isDisabled) return;

    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOver(false);
  };

  // Prevent double processing when both drop and click/change fire
  // Track recently processed file signatures to deduplicate
  const processedFilesRef = useRef<Set<string>>(new Set());
  const isProcessingRef = useRef(false);

  const getFileSignature = (file: File): string => {
    return `${file.name}-${file.size}-${file.lastModified}`;
  };

  const processFiles = (files: File[]): void => {
    if (isProcessingRef.current) return;

    // Create signatures for all files in this batch
    const signatures = files.map(getFileSignature);
    const batchKey = signatures.sort().join("|");

    // Check if this exact batch was processed recently (within 500ms)
    const now = Date.now();
    const recentBatches = Array.from(processedFilesRef.current).filter(
      (key) => key.startsWith(`${batchKey}:`) && now - parseInt(key.split(":")[1]) < 500
    );
    if (recentBatches.length > 0) {
      return;
    }

    isProcessingRef.current = true;
    processedFilesRef.current.add(`${batchKey}:${now}`);

    // Clean up old entries periodically
    if (processedFilesRef.current.size > 50) {
      const cutoff = now - 5000;
      for (const key of processedFilesRef.current) {
        const timestamp = parseInt(key.split(":")[1]);
        if (timestamp < cutoff) {
          processedFilesRef.current.delete(key);
        }
      }
    }

    // Reset the invalid state when processing files.
    setIsInvalid(false);

    const acceptedFiles: File[] = [];
    const unacceptedFiles: File[] = [];
    const oversizedFiles: File[] = [];

    // If multiple files are not allowed, only process the first file
    const filesToProcess = allowsMultiple ? files : files.slice(0, 1);

    filesToProcess.forEach((file) => {
      // Check file size first
      if (maxSize && file.size > maxSize) {
        oversizedFiles.push(file);
        return;
      }

      // Then check file type
      if (isFileTypeAccepted(file)) {
        acceptedFiles.push(file);
      } else {
        unacceptedFiles.push(file);
      }
    });

    // Handle oversized files
    if (oversizedFiles.length > 0 && typeof onSizeLimitExceed === "function") {
      const dataTransfer = new DataTransfer();
      oversizedFiles.forEach((file) => dataTransfer.items.add(file));

      setIsInvalid(true);
      onSizeLimitExceed(dataTransfer.files);
    }

    // Handle accepted files
    if (acceptedFiles.length > 0 && typeof onDropFiles === "function") {
      const dataTransfer = new DataTransfer();
      acceptedFiles.forEach((file) => dataTransfer.items.add(file));
      onDropFiles(dataTransfer.files);
    }

    // Handle unaccepted files
    if (unacceptedFiles.length > 0 && typeof onDropUnacceptedFiles === "function") {
      const unacceptedDataTransfer = new DataTransfer();
      unacceptedFiles.forEach((file) => unacceptedDataTransfer.items.add(file));

      setIsInvalid(true);
      onDropUnacceptedFiles(unacceptedDataTransfer.files);
    }

    // Clear the input value to ensure the same file can be selected again
    if (inputRef.current) {
      inputRef.current.value = "";
    }

    // Allow next processing after a brief moment
    setTimeout(() => {
      isProcessingRef.current = false;
    }, 0);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    if (isDisabled) return;

    handleDragOut(event);
    processFiles(Array.from(event.dataTransfer.files));
  };

  const handleInputFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(Array.from(event.target.files || []));
  };

  // Prevent browser from dispatching drag events to the hidden input
  const handleInputDragOver = (e: React.DragEvent<HTMLInputElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const handleInputDrop = (e: React.DragEvent<HTMLInputElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <>
      {/* Hidden file input - positioned off-screen so it can't receive drop events */}
      <input
        ref={inputRef}
        id={id}
        type="file"
        className="sr-only"
        disabled={isDisabled}
        accept={accept}
        multiple={allowsMultiple}
        onChange={handleInputFileChange}
        onDragOver={handleInputDragOver}
        onDrop={handleInputDrop}
        style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}
      />

      {/* Drop zone - separate from input */}
      <div
        data-dropzone
        onDragOver={handleDragIn}
        onDragEnter={handleDragIn}
        onDragLeave={handleDragOut}
        onDragEnd={handleDragOut}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={cx(
          "relative flex flex-col items-center gap-4 rounded-lg bg-primary px-4 py-6 text-tertiary border-dashed border-2 border-white/30 transition hover:border-prod-pink duration-100 ease-linear cursor-pointer font-prodFont-bold group",
          isDraggingOver && "border-prod-pink",
          isDisabled && "cursor-not-allowed bg-secondary",
          className,
        )}
      >
        <FeaturedIcon
          icon={UploadCloud02}
          theme="modern"
          size="lg"
          className={cx(
            isDisabled && "opacity-50",
            "group-hover:text-prod-pink",
            "transition-colors duration-100 ease-linear",
          )}
        />

        <div className="flex flex-col gap-1 text-center text-lg">
          <div className="flex justify-center gap-1 text-center">
            <label htmlFor={id} className="flex cursor-pointer">
              <div color="link-color">
                <span className="text-prod-pink">Click or drag and drop</span> to upload and attach
                files
              </div>
            </label>
          </div>
          <p
            className={cx(
              "text-xs transition duration-100 ease-linear font-prodFont",
              isInvalid && "text-error-primary",
            )}
          >
            {hint || "PNG, JPG, GIF, MP4 (dipako sure unsay pwede nga formats)"}
          </p>
        </div>
      </div>
    </>
  );
};

export interface FileListItemProps {
  /** The name of the file. */
  name: string;
  /** The size of the file. */
  size: number;
  /** The upload progress of the file. */
  progress: number;
  /** Whether the file failed to upload. */
  failed?: boolean;
  /** The type of the file. */
  type?: ComponentProps<typeof FileIcon>["type"];
  /** The class name of the file list item. */
  className?: string;
  /** The variant of the file icon. */
  fileIconVariant?: ComponentProps<typeof FileTypeIcon>["variant"];
  /** The function to call when the file is deleted. */
  onDelete?: () => void;
  /** The function to call when the file upload is retried. */
  onRetry?: () => void;
  /** The function to call when the file is set as thumbnail. */
  onSetThumbnail?: () => void;
  /** Whether this file is currently the thumbnail. */
  isThumbnail?: boolean;
  /** The index of the file in the list. */
  index?: number;
  /** Callback when file is reordered. */
  onReorder?: (fromIndex: number, toIndex: number) => void;
  /** Preview image URL (for image files) */
  previewUrl?: string;
  /** The actual File object (for creating object URL) */
  file?: File;
}

export const FileListItemProgressBar = ({
  name,
  size,
  progress,
  failed,
  type,
  fileIconVariant,
  onDelete,
  onRetry,
  onSetThumbnail,
  isThumbnail,
  className,
  index = 0,
  onReorder,
  previewUrl,
  file,
}: FileListItemProps) => {
  const isComplete = progress === 100;
  const [isDragging, setIsDragging] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  // Create object URL from file for preview
  useEffect(() => {
    if (file && !previewUrl) {
      const url = URL.createObjectURL(file);
      setObjectUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file, previewUrl]);

  const previewSrc = previewUrl || objectUrl;
  const isImage = file?.type.startsWith("image/") || name.match(/\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i);

  const handleDragStart = (e: React.DragEvent) => {
    if (!onReorder || index === undefined) return;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!onReorder || index === undefined) return;
    const fromIndex = Number(e.dataTransfer.getData("text/plain"));
    const toIndex = index;
    if (fromIndex !== toIndex) {
      onReorder(fromIndex, toIndex);
    }
    setIsDragging(false);
  };

  const handlePreviewClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isImage && previewSrc) {
      setIsPreviewOpen(true);
    }
  };

  const handlePreviewClose = () => {
    setIsPreviewOpen(false);
  };

  return (
    <>
      <motion.li
        layout="position"
        draggable={!!onReorder}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDrop={handleDrop}
        className={cx(
          "relative flex gap-3 rounded-lg bg-primary p-4 border border-dashed border-white/40 transition-shadow duration-100 ease-linear ring-inset",
          failed && "ring-2 ring-error",
          isComplete && "border-solid",
          isDragging && "opacity-50 shadow-xl",
          className,
        )}
      >
        <button
          type="button"
          draggable={false}
          className="flex items-center justify-center w-8 h-full text-gray-400 hover:text-prod-pink cursor-grab active:cursor-grabbing -ml-2 mr-2"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-5 w-5" />
        </button>
        {isImage && previewSrc ? (
          <button
            type="button"
            onClick={handlePreviewClick}
            className="relative size-10 shrink-0 rounded-lg overflow-hidden bg-white/5 border border-white/10 transition-transform hover:scale-105 cursor-zoom-in"
            aria-label="Preview image"
          >
            <img
              src={previewSrc}
              alt={name}
              className="w-full h-full object-cover"
            />
          </button>
        ) : (
          <>
            <FileTypeIcon
              className="size-10 shrink-0 dark:hidden"
              type={type ?? "empty"}
              theme="light"
              variant={fileIconVariant ?? "default"}
            />
            <FileTypeIcon
              className="size-10 shrink-0 not-dark:hidden"
              type={type ?? "empty"}
              theme="dark"
              variant={fileIconVariant ?? "default"}
            />
          </>
        )}
        <div className="flex min-w-0 flex-1 flex-col items-start">
          <div className="flex w-full max-w-full min-w-0 flex-1">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-secondary">{name}</p>

              <div className="mt-0.5 flex items-center gap-2">
                <p className="truncate text-sm whitespace-nowrap text-tertiary">
                  {getReadableFileSize(size)}
                </p>

                <hr className="h-3 w-px rounded-t-full rounded-b-full border-none bg-border-primary" />

                <div className="flex items-center gap-1">
                  {isComplete && (
                    <CheckCircle className="size-4 stroke-[2.5px] text-fg-success-primary" />
                  )}
                  {isComplete && <p className="text-sm font-medium text-success-primary">Complete</p>}

                  {!isComplete && !failed && (
                    <UploadCloud02 className="size-4 stroke-[2.5px] text-fg-quaternary" />
                  )}
                  {!isComplete && !failed && (
                    <p className="text-sm font-medium text-quaternary">Uploading...</p>
                  )}

                  {failed && <XCircle className="size-4 text-fg-error-primary" />}
                  {failed && <p className="text-sm font-medium text-error-primary">Failed</p>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 -mt-2 -mr-2 self-start">
              <button
                type="button"
                onClick={onSetThumbnail}
                disabled={isThumbnail}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium transition-colors duration-100 ${
                  isThumbnail
                    ? "bg-prod-pink/20 text-prod-pink border border-prod-pink/30 cursor-default"
                    : "bg-white/5 text-white/70 border border-white/10 hover:bg-prod-pink/10 hover:text-prod-pink hover:border-prod-pink/20"
                }`}
              >
                <SquareSparkles className="size-4" />
                <span>Set as thumbnail</span>
              </button>
              <ButtonUtility
                color="tertiary"
                tooltip="Delete"
                icon={Trash01}
                size="sm"
                className="transition-colors hover:text-prod-pink"
                onClick={onDelete}
              />
            </div>
          </div>

          {!failed && (
            <div className="mt-1 w-full">
              <ProgressBar labelPosition="right" max={100} min={0} value={progress} />
            </div>
          )}

          {failed && (
            <Button color="link-destructive" size="sm" onClick={onRetry} className="mt-1.5">
              Try again
            </Button>
          )}
        </div>
      </motion.li>

      {/* Full-screen preview modal */}
      {isPreviewOpen && previewSrc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handlePreviewClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-full max-h-full p-4"
          >
            <img
              src={previewSrc}
              alt={name}
              className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
            />
            <button
              onClick={handlePreviewClose}
              className="fixed top-4 right-4 z-60 text-white/70 hover:text-white transition-colors p-2 bg-black/50 rounded-full"
              aria-label="Close preview"
            >
              <X className="size-6" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </>
  );
};

export const FileListItemProgressFill = ({
  name,
  size,
  progress,
  failed,
  type,
  fileIconVariant,
  onDelete,
  onRetry,
  onSetThumbnail,
  isThumbnail,
  className,
  index = 0,
  onReorder,
}: FileListItemProps) => {
  const isComplete = progress === 100;
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = (e: React.DragEvent) => {
    if (!onReorder || index === undefined) return;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!onReorder || index === undefined) return;
    const fromIndex = Number(e.dataTransfer.getData("text/plain"));
    const toIndex = index;
    if (fromIndex !== toIndex) {
      onReorder(fromIndex, toIndex);
    }
    setIsDragging(false);
  };

  return (
    <motion.li
      layout="position"
      draggable={!!onReorder}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDrop={handleDrop}
      className={cx("relative flex gap-3 overflow-hidden rounded-lg bg-primary p-4", isDragging && "opacity-50 shadow-xl", className)}
    >
      <button
        type="button"
        draggable={false}
        className="flex items-center justify-center w-8 h-full text-gray-400 hover:text-prod-pink cursor-grab active:cursor-grabbing -ml-2 mr-2"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-5 w-5" />
      </button>
      {/* Progress fill. */}
      <div
        style={{ transform: `translateX(-${100 - progress}%)` }}
        className={cx(
          "absolute inset-0 size-full bg-secondary transition duration-75 ease-linear",
          isComplete && "opacity-0",
        )}
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      />
      {/* Inner ring. */}
      <div
        className={cx(
          "absolute inset-0 size-full rounded-[inherit] ring-1 ring-secondary transition duration-100 ease-linear ring-inset",
          failed && "ring-2 ring-error",
        )}
      />
      <FileTypeIcon
        className="relative size-10 shrink-0 dark:hidden"
        type={type ?? "empty"}
        theme="light"
        variant={fileIconVariant ?? "solid"}
      />
      <FileTypeIcon
        className="relative size-10 shrink-0 not-dark:hidden"
        type={type ?? "empty"}
        theme="dark"
        variant={fileIconVariant ?? "solid"}
      />

      <div className="relative flex min-w-0 flex-1">
        <div className="relative flex min-w-0 flex-1 flex-col items-start">
          <div className="w-full min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-secondary">{name}</p>

            <div className="mt-0.5 flex items-center gap-2">
              <p className="text-sm text-tertiary">
                {failed ? "Upload failed, please try again" : getReadableFileSize(size)}
              </p>

              {!failed && (
                <>
                  <hr className="h-3 w-px rounded-t-full rounded-b-full border-none bg-border-primary" />
                  <div className="flex items-center gap-1">
                    {isComplete && (
                      <CheckCircle className="size-4 stroke-[2.5px] text-fg-success-primary" />
                    )}
                    {!isComplete && (
                      <UploadCloud02 className="size-4 stroke-[2.5px] text-fg-quaternary" />
                    )}

                    <p className="text-sm text-tertiary">{progress}%</p>
                  </div>
                </>
              )}
            </div>
          </div>

          {failed && (
            <Button color="link-destructive" size="sm" onClick={onRetry} className="mt-1.5">
              Try again
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2 -mt-2 -mr-2 self-start">
          <button
            type="button"
            onClick={onSetThumbnail}
            disabled={isThumbnail}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium transition-colors duration-100 ${
              isThumbnail
                ? "bg-prod-pink/20 text-prod-pink border border-prod-pink/30 cursor-default"
                : "bg-white/5 text-white/70 border border-white/10 hover:bg-prod-pink/10 hover:text-prod-pink hover:border-prod-pink/20"
            }`}
          >
            <SquareSparkles className="size-3.5" />
            <span>Set as thumbnail</span>
          </button>
          <ButtonUtility
            color="tertiary"
            tooltip="Delete"
            icon={Trash01}
            size="xs"
            className="transition-colors hover:text-prod-pink"
            onClick={onDelete}
          />
        </div>
      </div>
    </motion.li>
  );
};

const FileUploadRoot = (props: ComponentPropsWithRef<"div">) => (
  <div {...props} className={cx("flex flex-col gap-4", props.className)}>
    {props.children}
  </div>
);

const FileUploadList = (props: ComponentPropsWithRef<"ul">) => (
  <ul {...props} className={cx("flex flex-col gap-3", props.className)}>
    <AnimatePresence initial={false}>{props.children}</AnimatePresence>
  </ul>
);

export const FileUpload = {
  Root: FileUploadRoot,
  List: FileUploadList,
  DropZone: FileUploadDropZone,
  ListItemProgressBar: FileListItemProgressBar,
  ListItemProgressFill: FileListItemProgressFill,
};
