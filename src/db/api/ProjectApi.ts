import { supabase } from "../utils/supabaseClient";
import type { Tables, TablesInsert, TablesUpdate } from "../helpers/database.types";

export type Project = Tables<"project">;
type ProjectInsert = TablesInsert<"project">;
type ProjectUpdate = TablesUpdate<"project">;

export async function getProjects() {
  const { data, error } = await supabase
    .from("project")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

export async function createProject(project: ProjectInsert) {
  const { data, error } = await supabase.from("project").insert(project).select().single();

  if (error) throw error;
  return data;
}

export async function updateProject(id: Project["id"], changes: ProjectUpdate) {
  const { data, error } = await supabase
    .from("project")
    .update(changes)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getProjectBySlug(slug: string) {
  const { data, error } = await supabase
    .from("project")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // Not found
    throw error;
  }
  return data;
}

export async function deleteProject(idOrRow: Project["id"] | Project) {
  const id = typeof idOrRow === "object" ? idOrRow.id : idOrRow;

  const { data: media, error: mediaError } = await supabase
    .from("media")
    .select("file_path")
    .eq("project_id", id);

  if (mediaError) throw mediaError;

  if (media && media.length > 0) {
    const filePaths = media
      .map((m) => {
        const path = m.file_path;
        if (!path) return null;
        const parts = path.split("/media/");
        return parts[1] || parts[0];
      })
      .filter((p): p is string => !!p);

    if (filePaths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("media")
        .remove(filePaths);

      if (storageError) throw storageError;
    }
  }

  const { data, error } = await supabase.from("project").delete().eq("id", id).select();

  if (error) throw error;
  if (data.length === 0) {
    throw new Error(
      "Nothing was deleted. The project doesn't exist or you're not allowed to delete it.",
    );
  }
}
