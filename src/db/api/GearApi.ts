import { supabase } from "../utils/supabaseClient";
import type { Tables, TablesInsert, TablesUpdate } from "../helpers/database.types";

export type Gear = Tables<"gear">;
type GearInsert = TablesInsert<"gear">;
type GearUpdate = TablesUpdate<"gear">;

export async function getGear() {
  const { data, error } = await supabase
    .from("gear")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

export async function createGear(gear: GearInsert) {
  const { data, error } = await supabase.from("gear").insert(gear).select().single();

  if (error) throw error;
  return data;
}

export async function updateGear(id: Gear["id"], changes: GearUpdate) {
  const { data, error } = await supabase
    .from("gear")
    .update(changes)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteGear(idOrRow: Gear["id"] | Gear) {
  const id = typeof idOrRow === "object" ? idOrRow.id : idOrRow;

  const { data: media, error: mediaError } = await supabase
    .from("media")
    .select("file_path")
    .eq("gear_id", id);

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
      const { error: storageError } = await supabase.storage.from("media").remove(filePaths);

      if (storageError) throw storageError;
    }
  }

  const { data, error } = await supabase.from("gear").delete().eq("id", id).select();

  if (error) throw error;
  if (data.length === 0) {
    throw new Error(
      "Nothing was deleted. The gear item doesn't exist or you're not allowed to delete it.",
    );
  }
}
