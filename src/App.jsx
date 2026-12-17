import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/client/Home";
import Gallery from "./pages/client/Gallery";
import Crew from "./pages/client/Crew";
import CrewMember from "./pages/client/CrewMember";
import Gear from "./pages/client/Gear";
import Contact from "./pages/client/Contact";
import AboutUs from "./pages/client/AboutUs";
import DetailedProjectPage from "./pages/client/DetailedProjectPage";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminProjectDashboard from "./pages/admin/AdminProjectDashboard";
import AdminCrewDashboard from "./pages/admin/AdminCrewDashboard";
import AdminGearDashboard from "./pages/admin/AdminGearDashboard";
import NotFound from "./pages/client/NotFound";
import ClientPageLayout from "./components/layouts/ClientPageLayout";
import { RequireAdmin } from "./db/services/adminAuthServices";
import RedirectIfAuthed from "./db/services/redirectIfLoggedIn";
import AdminPageLayout from "./components/layouts/AdminPageLayout";
import CreateProjectEntry from "./pages/admin/CreateProjectEntry";
import CreateCrewEntry from "./pages/admin/CreateCrewEntry";
import CreateGearEntry from "./pages/admin/CreateGearEntry";
import UpdateProjectEntry from "./pages/admin/UpdateProjectEntry";
import UpdateCrewEntry from "./pages/admin/UpdateCrewEntry";
import UpdateGearEntry from "./pages/admin/UpdateGearEntry";
import PreviewProjectEntry from "./pages/admin/PreviewProjectEntry";

function App() {
  return (
    <div className="font-prodFont-bold">
      <BrowserRouter>
        <Routes>
          <Route element={<ClientPageLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/project/:slug?" element={<Gallery />} />
            <Route path="/crew" element={<Crew />} />
            <Route path="/crew/:id" element={<CrewMember />} />
            <Route path="/gears" element={<Gear />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/about-us" element={<AboutUs />} />
            <Route path="/gallery/:slug" element={<DetailedProjectPage />} />
            <Route path="*" element={<NotFound />} />

            <Route path="/admin/preview/:slug" element={<PreviewProjectEntry />} />
            <Route path="/gallery/:slug" element={<DetailedProjectPage />} />
          </Route>

          <Route element={<RedirectIfAuthed />}>
            <Route path="/admin/login" element={<AdminLogin />} />
          </Route>

          <Route element={<RequireAdmin />}>
            <Route element={<AdminPageLayout />}>
              <Route path="/admin/dashboard/project" element={<AdminProjectDashboard />} />
              <Route path="/admin/dashboard/crew" element={<AdminCrewDashboard />} />
              <Route path="/admin/dashboard/gear" element={<AdminGearDashboard />} />
              <Route path="/admin/create-entry/project" element={<CreateProjectEntry />} />
              <Route path="/admin/create-entry/crew" element={<CreateCrewEntry />} />
              <Route path="/admin/create-entry/gear" element={<CreateGearEntry />} />
              <Route path="/admin/update-entry/project/:id" element={<UpdateProjectEntry />} />
              <Route path="/admin/update-entry/crew/:id" element={<UpdateCrewEntry />} />
              <Route path="/admin/update-entry/gear/:id" element={<UpdateGearEntry />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
