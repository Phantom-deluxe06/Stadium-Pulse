import { NavLink } from "react-router-dom";

export default function NavBar() {
  return (
    <header className="top-nav">
      <NavLink to="/" className="top-nav__brand">
        <span className="top-nav__brand-mark">🏟️</span>
        StadiumPulse
      </NavLink>
      <nav className="top-nav__links">
        <NavLink
          to="/"
          end
          className={({ isActive }) => "top-nav__link" + (isActive ? " is-active" : "")}
        >
          Fan Assistant
        </NavLink>
        <NavLink
          to="/ops"
          className={({ isActive }) => "top-nav__link" + (isActive ? " is-active" : "")}
        >
          Ops Dashboard
        </NavLink>
        <NavLink
          to="/plan"
          className={({ isActive }) => "top-nav__link" + (isActive ? " is-active" : "")}
        >
          Plan My Day
        </NavLink>
      </nav>
    </header>
  );
}
