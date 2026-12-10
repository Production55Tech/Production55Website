import { supabase } from "../utils/supabaseClient";
import type { Tables, TablesInsert } from "../helpers/database.types";

export type Media = Tables<"media">;
type MediaInsert = TablesInsert<"media">;

const MEDIA_BUCKET = "media";

export interface UploadProgressCallback {
  (progress: number): void;
}

export interface TempUploadResult {
  tempPath: string;
  fileName: string;
  size: number;
  file: File;
}

export async function uploadToTemp(
  file: File,
  onProgress?: UploadProgressCallback
): Promise<TempUploadResult> {
  const fileExt = file.name.split(".").pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
  const tempId = crypto.randomUUID();
  const tempPath = `temp/${tempId}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(tempPath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) throw uploadError;

  onProgress?.(100);

  return { tempPath, fileName, size: file.size, file };
}

export async function uploadMultipleToTemp(
  files: File[],
  onFileProgress?: (fileIndex: number, progress: number) => void
): Promise<TempUploadResult[]> {
  const results: TempUploadResult[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const result = await uploadToTemp(file, (progress) => {
      onFileProgress?.(i, progress);
    });
    results.push(result);
  }
  return results;
}

export async function moveTempToProject(
  tempResults: TempUploadResult[],
  projectId: number,
  thumbnailIndex: number = 0
): Promise<Tables<"media">[]> {
  const results: Tables<"media">[] = [];

  for (let i = 0; i < tempResults.length; i++) {
    const { tempPath, fileName, size, file } = tempResults[i];
    const isThumbnail = i === thumbnailIndex;
    const displayOrder = i;
    const projectPath = `projects/${projectId}/${fileName}`;

    // Copy from temp to project location
    const { error: copyError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .copy(tempPath, projectPath);

    if (copyError) throw copyError;

    // Delete temp file
    await supabase.storage.from(MEDIA_BUCKET).remove([tempPath]);

    const { data: urlData } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(projectPath);

    const mediaInsert: MediaInsert = {
      project_id: projectId,
      file_path: urlData.publicUrl,
      display_order: displayOrder,
      is_thumbnail: isThumbnail,
    };

    const { data, error } = await supabase.from("media").insert(mediaInsert).select().single();

    if (error) throw error;
    results.push(data);
  }

  return results;
}

export async function cleanupTempUploads(tempResults: TempUploadResult[]) {
  const paths = tempResults.map((r) => r.tempPath);
  if (paths.length > 0) {
    await supabase.storage.from(MEDIA_BUCKET).remove(paths);
  }
}

export async function moveTempToCrew(
  tempResults: TempUploadResult[],
  crewId: number
): Promise<Tables<"media">[]> {
  const results: Tables<"media">[] = [];

  for (let i = 0; i < tempResults.length; i++) {
    const { tempPath, fileName, file } = tempResults[i];
    const isThumbnail = i === 0;
    const crewPath = `crew/${crewId}/${fileName}`;

    const { error: copyError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .copy(tempPath, crewPath);

    if (copyError) throw copyError;

    await supabase.storage.from(MEDIA_BUCKET).remove([tempPath]);

    const { data: urlData } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(crewPath);

    const { data, error } = await supabase
      .from("media")
      .insert({
        crew_id: crewId,
        file_path: urlData.publicUrl,
        display_order: i,
        is_thumbnail: isThumbnail,
      })
      .select()
      .single();

    if (error) throw error;
    results.push(data);
  }

  return results;
}

export async function moveTempToGear(
  tempResults: TempUploadResult[],
  gearId: number
): Promise<Tables<"media">[]> {
  const results: Tables<"media">[] = [];

  for (let i = 0; i < tempResults.length; i++) {
    const { tempPath, fileName, file } = tempResults[i];
    const isThumbnail = i === 0;
    const gearPath = `gear/${gearId}/${fileName}`;

    const { error: copyError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .copy(tempPath, gearPath);

    if (copyError) throw copyError;

    await supabase.storage.from(MEDIA_BUCKET).remove([tempPath]);

    const { data: urlData } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(gearPath);

    const { data, error } = await supabase
      .from("media")
      .insert({
        gear_id: gearId,
        file_path: urlData.publicUrl,
        display_order: i,
        is_thumbnail: isThumbnail,
      })
      .select()
      .single();

    if (error) throw error;
    results.push(data);
  }

  return results;
}

export async function uploadMediaFile(
  file: File,
  projectId: number,
  displayOrder: number = 0,
  isThumbnail: boolean = false,
  onProgress?: UploadProgressCallback
) {
  const fileExt = file.name.split(".").pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
  const filePath = `projects/${projectId}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) throw uploadError;

  onProgress?.(50);

  const { data: urlData } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);

  const mediaInsert: MediaInsert = {
    project_id: projectId,
    file_path: urlData.publicUrl,
    display_order: displayOrder,
    is_thumbnail: isThumbnail,
  };

  const { data, error } = await supabase.from("media").insert(mediaInsert).select().single();

  if (error) throw error;

  onProgress?.(100);
  return data;
}

export async function uploadMediaFiles(
  files: File[],
  projectId: number,
  thumbnailIndex: number = 0,
  onFileProgress?: (fileIndex: number, progress: number) => void
) {
  const results = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const isThumbnail = i === thumbnailIndex;
    const media = await uploadMediaFile(file, projectId, i, isThumbnail, (progress) => {
      onFileProgress?.(i, progress);
    });
    results.push(media);
  }
  return results;
}

export async function deleteMediaFile(mediaId: number) {
  const { data: media, error: fetchError } = await supabase
    .from("media")
    .select("file_path")
    .eq("id", mediaId)
    .single();

  if (fetchError) throw fetchError;

  const filePath = media.file_path.split(`/${MEDIA_BUCKET}/`)[1];
  if (filePath) {
    const { error: storageError } = await supabase.storage.from(MEDIA_BUCKET).remove([filePath]);
    if (storageError) throw storageError;
  }

  const { error } = await supabase.from("media").delete().eq("id", mediaId);
  if (error) throw error;
}

export async function getProjectMedia(projectId: number) {
  const { data, error } = await supabase
    .from("media")
    .select("*")
    .eq("project_id", projectId)
    .order("display_order", { ascending: true });

  if (error) throw error;
  return data;
}

export async function getGearMedia(gearId: number) {
  const { data, error } = await supabase
    .from("media")
    .select("*")
    .eq("gear_id", gearId)
    .order("display_order", { ascending: true });

  if (error) throw error;
  return data;
}

export async function getCrewMedia(crewId: number) {
  const { data, error } = await supabase
    .from("media")
    .select("*")
    .eq("crew_id", crewId)
    .order("display_order", { ascending: true });

  if (error) throw error;
  return data;
}

export async function updateMediaDisplayOrder(mediaId: number, displayOrder: number) {
  const { data, error } = await supabase
    .from("media")
    .update({ display_order: displayOrder })
    .eq("id", mediaId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function setThumbnail(mediaId: number, projectId: number) {
  const { error: resetError } = await supabase
    .from("media")
    .update({ is_thumbnail: false })
    .eq("project_id", projectId);

  if (resetError) throw resetError;

  const { data, error } = await supabase
    .from("media")
    .update({ is_thumbnail: true })
    .eq("id", mediaId)
    .select()
    .single();

  if (error) throw error;
  return data;
}