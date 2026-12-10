import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import Home from "./Pages/Home.jsx";
import ScrollToTop from "./Components/ScrollToTop.jsx";
import { AuthProvider } from "./Context/AuthContext.jsx";

const Setup = lazy(() => import("./Pages/Setup.jsx"));
const Interview = lazy(() => import("./Pages/Interview.jsx"));
const Result = lazy(() => import("./Pages/Result.jsx"));
const History = lazy(() => import("./Pages/History.jsx"));
const QuestionBank = lazy(() => import("./Pages/QuestionBank.jsx"));
const Dashboard = lazy(() => import("./Pages/Dashboard.jsx"));
const Auth = lazy(() => import("./Pages/Auth.jsx"));
const Settings = lazy(() => import("./Pages/Settings.jsx"));
const Mentor = lazy(() => import("./Pages/Mentor.jsx"));
const ShareReport = lazy(() => import("./Pages/ShareReport.jsx"));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-800 border-t-white" />
    </div>
  );
}

const App = () => {
  return (
    <AuthProvider>
      <div>
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/setup" element={<Setup />} />
            <Route path="/interview" element={<Interview />} />
            <Route path="/result" element={<Result />} />
            <Route path="/history" element={<History />} />
            <Route path="/questions" element={<QuestionBank />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/mentor" element={<Mentor />} />
            <Route path="/share/:id" element={<ShareReport />} />
          </Routes>
        </Suspense>
      </div>
    </AuthProvider>
  );
};

export default App;
