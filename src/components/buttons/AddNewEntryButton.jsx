import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const ENTRY_TYPES = [
  { label: "New Project", path: "/admin/create-entry/gallery" },
  { label: "New Crew", path: "/admin/create-entry/crew" },
  { label: "New Gear", path: "/admin/create-entry/gear" },
];

export default function AddNewEntryButton() {
  const navigate = useNavigate();
  const [isClicked, setIsClicked] = useState(false);

  const handleAddEntry = (path) => {
    navigate(path, { replace: true });
    setIsClicked(false);
  };

  return (
    <div className="z-50 absolute bottom-10 right-10">
      <button
        className={`w-15 h-15 bg-prod-pink text-white rounded-lg transition-transform cursor-pointer ${isClicked ? "scale-120" : "hover:scale-110"} flex items-center justify-center`}
        onClick={() => setIsClicked(!isClicked)}
      >
        {isClicked ? (
          <X className="h-10 w-10 transition-all duration-300 transform rotate-0 scale-100 opacity-100" />
        ) : (
          <Plus className="h-10 w-10 transition-all duration-300 transform rotate-0 scale-100 opacity-100" />
        )}
      </button>

      {isClicked && (
        <div className="absolute bottom-19 right-0 mb-2 w-35">
          <div className="bg-[#181818] border border-white/10 rounded-lg p-2 shadow-lg text-prod-pink">
            <div className="flex flex-col gap-1">
              {ENTRY_TYPES.map((entry) => (
                <button
                  key={entry.path}
                  onClick={() => handleAddEntry(entry.path)}
                  className="w-full text-right px-2 py-2 text-md text-white rounded transition-colors hover:text-prod-pink hover:bg-white/10 font-prodFont"
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
