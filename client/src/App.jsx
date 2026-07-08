import { Routes, Route, useLocation } from "react-router-dom";
import NavBar from "./components/NavBar.jsx";
import FanAssistant from "./pages/FanAssistant.jsx";
import OpsDashboard from "./pages/OpsDashboard.jsx";
import Itinerary from "./pages/Itinerary.jsx";
import BroadcastAlert from "./components/BroadcastAlert.jsx";
import { StadiumStateProvider, useStadiumStateContext } from "./context/StadiumStateContext.jsx";
import { useIncidentAlerts } from "./hooks/useIncidentAlerts";

function BroadcastAlertHost() {
  const { state } = useStadiumStateContext();
  const { current, dismiss } = useIncidentAlerts(state?.incidents);
  return <BroadcastAlert incident={current} onDismiss={dismiss} />;
}

export default function App() {
  const location = useLocation();
  const themeClass = location.pathname.startsWith("/ops") ? "theme-ops" : "theme-fan";

  return (
    <StadiumStateProvider>
      <div className="app-shell">
        <NavBar />
        <main className={`app-main ${themeClass}`}>
          <Routes>
            <Route path="/" element={<FanAssistant />} />
            <Route path="/ops" element={<OpsDashboard />} />
            <Route path="/plan" element={<Itinerary />} />
          </Routes>
        </main>
        <BroadcastAlertHost />
      </div>
    </StadiumStateProvider>
  );
}
