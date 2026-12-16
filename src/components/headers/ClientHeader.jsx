import { NavLink, Link, Outlet } from "react-router-dom";
import Logo from "../../assets/logos/prod55-white.png";
import LogoPink from "../../assets/logos/prod55-pink.png";
import ClientNavButton from "../../components/buttons/ClientNavButton";

export default function ClientHeader() {
  return (
    <header className="fixed top-0 z-50 w-full h-[6dvh] mt-4 mix-blend-exclusion">
      <div className="grid grid-cols-[3dvw_5dvw_3dvw] h-full items-center justify-between max-w-[11dvw] mx-auto group">
        <div></div>
        {/* <ClientNavButton /> */}
        <div className="">
          <Link to="/" className="flex items-center justify-center h-full">
            <img
              src={Logo}
              className="h-full max-h-[6dvh] w-auto object-contain transition-opacity duration-300 group-hover:opacity-0"
              alt="Production 55"
            />
            <img
              src={LogoPink}
              className="absolute h-full max-h-[6dvh] w-auto object-contain opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              alt="Production 55"
            />
          </Link>
        </div>
        <div></div>
        {/* <div className="">a</div> */}
      </div>
    </header>
  );
}
