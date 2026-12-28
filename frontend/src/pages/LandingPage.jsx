import { useState } from "react";
import FeatureSections from "./landingpage/FeatureSections";
import Footer from "./landingpage/Footer";
import HeroSection from "./landingpage/HeroSection";
import PipelineSection from "./landingpage/PipelineSection";
import SampleShowcase from "./landingpage/SampleShowcase";

export default function LandingPage({ onStart }) {
  const [startMessage, setStartMessage] = useState("");

  const handleStart = () => {
    if (typeof onStart === "function") {
      onStart();
    } else {
      setStartMessage("Hãy truyền prop onStart để mở khu vực Playground.");
    }
  };

  const handleNavClick = (event, id) => {
    if (id === "top") {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div id="top" className="d-flex flex-column min-vh-100 bg-body-tertiary">
      {startMessage && (
        <div className="container pt-3">
          <div className="alert alert-secondary alert-dismissible fade show mb-0" role="alert">
            {startMessage}
            <button
              type="button"
              className="btn-close"
              aria-label="Đóng thông báo"
              onClick={() => setStartMessage("")}
            />
          </div>
        </div>
      )}

      <HeroSection onStart={handleStart} onNavClick={handleNavClick} />

      <main className="flex-grow-1">
        <SampleShowcase onStart={handleStart} />
        <FeatureSections />
        <PipelineSection onStart={handleStart} />
      </main>

      <Footer onNavClick={handleNavClick} />
    </div>
  );
}
