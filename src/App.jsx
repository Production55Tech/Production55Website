import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/client/Home";
import Gallery from "./pages/client/Gallery";
import Crew from "./pages/client/Crew";
import CrewMember from "./pages/client/CrewMember";
import Gears from "./pages/client/Gears";
import GearDetail from "./pages/client/GearDetail";
import Reviews from "./pages/client/Reviews";
import Contact from "./pages/client/Contact";
import AboutUs from "./pages/client/AboutUs";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminGalleryDashboard from "./pages/admin/AdminGalleryDashboard";
import AdminCrewDashboard from "./pages/admin/AdminCrewDashboard";
import AdminGearDashboard from "./pages/admin/AdminGearDashboard";
import NotFound from "./pages/client/NotFound";
import ClientPageLayout from "./components/layouts/ClientPageLayout";
import { RequireAdmin } from "./db/services/adminAuthServices";
import RedirectIfAuthed from "./db/services/redirectIfLoggedIn";
import AdminPageLayout from "./components/layouts/AdminPageLayout";
import CreateGalleryEntry from "./pages/admin/CreateGalleryEntry";
import CreateCrewEntry from "./pages/admin/CreateCrewEntry";
import CreateGearEntry from "./pages/admin/CreateGearEntry";
import UpdateGalleryEntry from "./pages/admin/UpdateGalleryEntry";
import UpdateCrewEntry from "./pages/admin/UpdateCrewEntry";
import UpdateGearEntry from "./pages/admin/UpdateGearEntry";

function App() {
  return (
    <div className="font-prodFont-bold">
      <BrowserRouter>
        <Routes>
          <Route element={<ClientPageLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/gallery/:slug?" element={<Gallery />} />
            <Route path="/crew" element={<Crew />} />
            <Route path="/crew/:id" element={<CrewMember />} />
            <Route path="/gears" element={<Gears />} />
            <Route path="/gears/:id" element={<GearDetail />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/about-us" element={<AboutUs />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route element={<RedirectIfAuthed />}>
            <Route path="/admin/login" element={<AdminLogin />} />
          </Route>

          <Route element={<RequireAdmin />}>
            <Route element={<AdminPageLayout />}>
              <Route path="/admin/dashboard/gallery" element={<AdminGalleryDashboard />} />
              <Route path="/admin/dashboard/crew" element={<AdminCrewDashboard />} />
              <Route path="/admin/dashboard/gear" element={<AdminGearDashboard />} />
              <Route path="/admin/create-entry/gallery" element={<CreateGalleryEntry />} />
              <Route path="/admin/create-entry/crew" element={<CreateCrewEntry />} />
              <Route path="/admin/create-entry/gear" element={<CreateGearEntry />} />
              <Route path="/admin/update-entry/gallery" element={<UpdateGalleryEntry />} />
              <Route path="/admin/update-entry/crew" element={<UpdateCrewEntry />} />
              <Route path="/admin/update-entry/gear" element={<UpdateGearEntry />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
