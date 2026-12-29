import { useEffect, useRef, useState } from "react";
import Navbar from "./components/Navbar";
import LandingPage from "./pages/LandingPage";
import CompressPlayground from "./pages/CompressPlayground";
import { loadUiPreferences, saveUiPreferences } from "./utils/uiPreferences";

export default function App() {
  const [preferences, setPreferences] = useState(loadUiPreferences);
  const compressionCalibration = useRef({ stageRates: {} });

  useEffect(() => {
    saveUiPreferences(preferences);
  }, [preferences]);

  const navigate = (nextPage) => {
    setPreferences((current) => ({ ...current, activeView: nextPage }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updatePreference = (key, value) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  };

  return (
    <>
      <Navbar page={preferences.activeView} onNavigate={navigate} />
      {preferences.activeView === "landing" ? (
        <LandingPage onStart={() => navigate("compress")} />
      ) : (
        <CompressPlayground
          preferences={preferences}
          onPreferenceChange={updatePreference}
          compressionCalibration={compressionCalibration.current}
        />
      )}
    </>
  );
}
