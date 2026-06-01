import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import Upload from "./pages/Upload";
import Gallery from "./pages/Gallery";
import Statistics from "./pages/Statistics";
import MapPage from "./pages/MapPage";
import VideoAnnotator from "./components/VideoAnnotator";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Main Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/statistics" element={<Statistics />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/annotate" element={<VideoAnnotator />} />
        
        {/* Fallback Route - Redirect to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;