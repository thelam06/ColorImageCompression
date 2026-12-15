import { useState } from "react";
import Navbar from "./components/Navbar";
import LandingPage from "./pages/LandingPage";
import CompressPlayground from "./pages/CompressPlayground";

export default function App() {
  const [page, setPage] = useState("landing");

  const navigate = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <Navbar page={page} onNavigate={navigate} />
      {page === "landing" ? (
        <LandingPage onStart={() => navigate("compress")} />
      ) : (
        <CompressPlayground />
      )}
    </>
  );
}
