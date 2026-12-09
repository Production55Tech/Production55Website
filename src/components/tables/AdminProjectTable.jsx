import { Trash2, Pencil } from "lucide-react";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { getProjects } from "../../db/api/ProjectApi";

/**
 * @typedef {import("../../db/helpers/database.types").Tables<"project">} ProjectRow
 */

const PROJECT_COLUMNS = [
  { key: "title", label: "Title", width: 240, min: 120 },
  { key: "client", label: "Client", width: 200, min: 120 },
  { key: "director", label: "Director", width: 180, min: 100 },
  { key: "created_at", label: "Date Created", width: 150, min: 120 },
  { key: "actions", label: "Actions", width: 110, min: 110 },
];

const SEARCH_KEYS = ["title", "slug", "client", "director", "created_at"];

export default function AdminProjectTable({
  initialData = undefined,
  onEdit = undefined,
  onDelete = undefined,
  searchQuery = "",
  onSearchChange = undefined,
}) {
  const navigate = useNavigate();
  const [widths, setWidths] = useState(() => PROJECT_COLUMNS.map((c) => c.width));
  const [data, setData] = useState(initialData || []);
  const [loading, setLoading] = useState(!initialData);
  const [internalSearchQuery, setInternalSearchQuery] = useState("");

  const effectiveSearchQuery = searchQuery || internalSearchQuery;
  const handleSearchChange = (value) => {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setInternalSearchQuery(value);
    }
  };

  useEffect(() => {
    if (initialData) return;
    const fetchProjects = async () => {
      try {
        const result = await getProjects();
        setData(result);
      } catch (error) {
        console.error("Failed to fetch project:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, [initialData]);

  const startResize = (e, index) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = widths[index];
    const min = PROJECT_COLUMNS[index].min;

    const onMove = (ev) => {
      const next = Math.max(min, startWidth + ev.clientX - startX);
      setWidths((prev) => prev.map((w, i) => (i === index ? next : w)));
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const fixedTotal = widths.reduce((sum, w) => sum + (w ?? 0), 0);

  const filteredData = useMemo(() => {
    if (!effectiveSearchQuery) return data;
    const query = effectiveSearchQuery.toLowerCase();
    return data.filter((row) =>
      SEARCH_KEYS.some((key) => {
        const value = row[key];
        return value && String(value).toLowerCase().includes(query);
      }),
    );
  }, [data, effectiveSearchQuery]);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleEdit = (row) => {
    if (onEdit) {
      onEdit(row);
    } else {
      navigate(`/admin/update-entry?id=${row.id}&type=project`, {
        replace: true,
      });
    }
  };

  const refreshData = useCallback(async () => {
    if (initialData) return;
    try {
      const result = await getProjects();
      setData(result);
    } catch (error) {
      console.error("Failed to refresh projects:", error);
    }
  }, [initialData]);

  const handleDelete = async (row) => {
    if (!window.confirm("Are you sure you want to delete this project?")) {
      return;
    }
    if (onDelete) {
      try {
        await onDelete(row);
        await refreshData();
      } catch (error) {
        console.error("Delete failed:", error);
        alert(error.message || "Failed to delete project");
      }
    }
  };

  if (loading) {
    return (
      <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-lg bg-white/5">
        <div className="custom-scrollbar h-full overflow-auto flex items-center justify-center py-12">
          <div className="text-gray-400">Loading projects...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-lg bg-white/5">
      <div className="custom-scrollbar h-full overflow-auto">
        <table
          className="w-full table-fixed text-left text-sm text-white"
          style={{ minWidth: fixedTotal + 120 }}
        >
          <colgroup>
            {PROJECT_COLUMNS.map((col, i) => (
              <col key={col.key} style={widths[i] ? { width: widths[i] } : undefined} />
            ))}
          </colgroup>

          <thead className="sticky top-0 z-10 bg-[#232323] text-xs uppercase tracking-wide text-gray-400">
            <tr>
              {PROJECT_COLUMNS.map((col, i) => (
                <th
                  key={col.key}
                  className={`relative px-4 py-3 font-medium ${
                    col.key === "actions" ? "text-right" : ""
                  }`}
                >
                  <span className="block truncate">{col.label}</span>

                  {i < PROJECT_COLUMNS.length - 1 && (
                    <div
                      onPointerDown={(e) => startResize(e, i)}
                      className="group absolute -right-1.5 top-0 z-10 flex h-full w-3 cursor-col-resize touch-none items-center justify-center"
                    >
                      <div className="h-5 w-px bg-white/20 transition-colors group-hover:bg-prod-pink" />
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {filteredData.map((row) => (
              <tr
                key={row.id}
                className="odd:bg-white/3 even:bg-white/4 cursor-pointer transition-colors hover:bg-white/10 font-prodFont"
              >
                {PROJECT_COLUMNS.map((col) => (
                  <td key={col.key} className="truncate px-4 py-3">
                    {col.key === "created_at" ? (
                      formatDate(row[col.key])
                    ) : col.key === "actions" ? (
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleEdit(row)}
                          title="Edit"
                          type="button"
                          aria-label={`Edit ${row.slug ?? row.id}`}
                          className="rounded-lg p-3 text-gray-300 transition-colors hover:bg-white/10 hover:text-prod-pink"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(row)}
                          title="Delete"
                          type="button"
                          aria-label={`Delete ${row.slug ?? row.id}`}
                          className="rounded-lg p-3 text-gray-300 transition-colors hover:bg-red-500/20 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      (row[col.key] ?? "—")
                    )}
                  </td>
                ))}
              </tr>
            ))}

            {filteredData.length === 0 && (
              <tr>
                <td
                  colSpan={PROJECT_COLUMNS.length}
                  className="px-4 py-12 text-center text-gray-400"
                >
                  {searchQuery ? "No projects found." : "No projects yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
