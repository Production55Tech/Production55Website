import { useLocation } from "react-router-dom";
import SignOutButton from "../buttons/SignoutButton";
import ProdLogoWhite from "../../assets/logos/prod55-white.png";
import { Camera, Images, UserGroup } from "lucide-react";
import { NavLink } from "react-router-dom";

const NAV_ITEMS = [
  {
    key: "gallery",
    path: "/admin/dashboard/gallery",
    icon: Images,
    label: "Gallery",
  },
  {
    key: "crew",
    path: "/admin/dashboard/crew",
    icon: UserGroup,
    label: "Crew",
  },
  {
    key: "gear",
    path: "/admin/dashboard/gear",
    icon: Camera,
    label: "Equipment",
  },
];

export default function AdminSidebar() {
  const location = useLocation();

  const getActiveKey = () => {
    const pathname = location.pathname;
    if (pathname.includes("/gallery")) return "gallery";
    if (pathname.includes("/crew")) return "crew";
    if (pathname.includes("/gear")) return "gear";
    return "gallery";
  };

  const currentSelectedPage = getActiveKey();

  return (
    <div className="left-0 w-[5%] grid grid-rows-[4rem_auto_5rem] h-full justify-stretch bg-black border-r border-white/10">
      <div className="flex items-center justify-center">
        <img src={ProdLogoWhite} className="w-[4.5dvw] p-3 mx-auto" alt="Production 55" />
      </div>
      <nav className="flex flex-col justify-center gap-5 p-4" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => {
          const isActive = currentSelectedPage === item.key;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.key}
              to={item.path}
              title={item.label}
              className={({ isActive: navIsActive }) =>
                `mx-auto p-3 rounded-lg transition-colors ease-in-out duration-300 ${
                  navIsActive ? "bg-white text-prod-pink" : "text-white hover:bg-[#262626]"
                }`
              }
              aria-current={isActive ? "page" : undefined}
            >
              <Icon
                className="mx-auto"
                size={35}
                stroke="currentColor"
                style={isActive ? { color: "var(--prod-pink)" } : undefined}
              />
            </NavLink>
          );
        })}
      </nav>
      <div className="mx-auto border-t border-white/10 pt-4">
        <SignOutButton
          size={35}
          className="p-3 rounded-lg transition-colors ease-in-out duration-300 hover:text-red-500 hover:bg-[#262626] z-50"
        />
      </div>
    </div>
  );
}
