import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import VlogsPage from "./pages/VlogsPage";

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/vlogs" element={<VlogsPage />} />
        <Route path="/vlogs/:vlogId" element={<VlogsPage />} />
        <Route path="/watch" element={<VlogsPage />} />
        <Route path="*" element={<Index />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
