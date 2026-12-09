import { Trash2, Pencil } from "lucide-react";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { getGear } from "../../db/api/GearApi";

/**
 * @typedef {import("../../db/helpers/database.types").Tables<"gear">} GearRow
 */

const GEAR_COLUMNS = [
  { key: "equipment_name", label: "Equipment Name", width: 130, min: 120 },
  { key: "category", label: "Category", width: 110, min: 110 },
  { key: "price", label: "Price", width: 120, min: 100 },
  { key: "quantity", label: "Qty", width: 80, min: 60 },
  { key: "actions", label: "Actions", width: 110, min: 110 },
];

const SEARCH_KEYS = ["equipment_name", "category", "description"];

export default function AdminGearTable({
  initialData = undefined,
  onEdit = undefined,
  onDelete = undefined,
  searchQuery = "",
  onSearchChange = undefined,
}) {
  const navigate = useNavigate();
  const [widths, setWidths] = useState(() => GEAR_COLUMNS.map((c) => c.width));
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
    const fetchGear = async () => {
      try {
        const result = await getGear();
        setData(result);
      } catch (error) {
        console.error("Failed to fetch gear:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchGear();
  }, [initialData]);

  const startResize = (e, index) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = widths[index];
    const min = GEAR_COLUMNS[index].min;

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

  const formatPrice = (price) => {
    if (price === null || price === undefined) return "—";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "PHP",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleEdit = (row) => {
    if (onEdit) {
      onEdit(row);
    } else {
      navigate(`/admin/update-entry?id=${row.id}&type=gear`, { replace: true });
    }
  };

  const refreshData = useCallback(async () => {
    if (initialData) return;
    try {
      const result = await getGear();
      setData(result);
    } catch (error) {
      console.error("Failed to refresh gear:", error);
    }
  }, [initialData]);

  const handleDelete = async (row) => {
    if (!window.confirm("Are you sure you want to delete this equipment?")) {
      return;
    }
    if (onDelete) {
      try {
        await onDelete(row);
        await refreshData();
      } catch (error) {
        console.error("Delete failed:", error);
        alert(error.message || "Failed to delete equipment");
      }
    }
  };

  if (loading) {
    return (
      <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-lg bg-white/5">
        <div className="custom-scrollbar h-full overflow-auto flex items-center justify-center py-12">
          <div className="text-gray-400">Loading equipment...</div>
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
            {GEAR_COLUMNS.map((col, i) => (
              <col key={col.key} style={widths[i] ? { width: widths[i] } : undefined} />
            ))}
          </colgroup>

          <thead className="sticky top-0 z-10 bg-[#232323] text-xs uppercase tracking-wide text-gray-400">
            <tr>
              {GEAR_COLUMNS.map((col, i) => (
                <th
                  key={col.key}
                  className={`relative px-4 py-3 font-medium ${
                    col.key === "actions" ? "text-right" : ""
                  }`}
                >
                  <span className="block truncate">{col.label}</span>

                  {i < GEAR_COLUMNS.length - 1 && (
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
                {GEAR_COLUMNS.map((col) => (
                  <td key={col.key} className="truncate px-4 py-3">
                    {col.key === "created_at" ? (
                      formatDate(row[col.key])
                    ) : col.key === "price" ? (
                      formatPrice(row[col.key])
                    ) : col.key === "actions" ? (
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleEdit(row)}
                          title="Edit"
                          type="button"
                          aria-label={`Edit ${row.id}`}
                          className="rounded-lg p-3 text-gray-300 transition-colors hover:bg-white/10 hover:text-prod-pink"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(row)}
                          title="Delete"
                          type="button"
                          aria-label={`Delete ${row.id}`}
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
                <td colSpan={GEAR_COLUMNS.length} className="px-4 py-12 text-center text-gray-400">
                  {searchQuery ? "No equipment found." : "No equipment yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
