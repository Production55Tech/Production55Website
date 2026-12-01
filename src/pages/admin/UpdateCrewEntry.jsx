import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function UpdateCrewEntry() {
  const navigate = useNavigate();

  return (
    <div className="w-full h-full p-5">
      <div className="w-full h-full bg-white/5 rounded-lg p-6 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-3xl font-prodFont text-prod-pink mb-4">Update Crew Entry</h2>
          <p className="text-gray-400 mb-6">Crew entry update form coming soon...</p>
          <button
            onClick={() => navigate("/admin/dashboard/crew", { replace: true })}
            className="px-6 py-3 bg-prod-pink text-white rounded-lg hover:bg-prod-pink/90 transition-colors"
          >
            Back to Crew Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}