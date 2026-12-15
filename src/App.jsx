import { Component, Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import Home from "./Pages/Home.jsx";
import Auth from "./Pages/Auth.jsx";
import ScrollToTop from "./Components/ScrollToTop.jsx";
import { AuthProvider } from "./Context/AuthContext.jsx";

const Setup = lazy(() => import("./Pages/Setup.jsx"));
const Interview = lazy(() => import("./Pages/Interview.jsx"));
const Result = lazy(() => import("./Pages/Result.jsx"));
const History = lazy(() => import("./Pages/History.jsx"));
const QuestionBank = lazy(() => import("./Pages/QuestionBank.jsx"));
const Dashboard = lazy(() => import("./Pages/Dashboard.jsx"));
const Settings = lazy(() => import("./Pages/Settings.jsx"));
const Mentor = lazy(() => import("./Pages/Mentor.jsx"));
const ShareReport = lazy(() => import("./Pages/ShareReport.jsx"));

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    const msg = String(error?.message || "");
    // Auto-recover once if a stale lazy chunk fails to load after a new Vercel deploy
    if (
      (msg.includes("dynamically imported module") || msg.includes("Loading chunk")) &&
      !sessionStorage.getItem("prepforge_chunk_reloaded")
    ) {
      sessionStorage.setItem("prepforge_chunk_reloaded", "1");
      window.location.reload();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-black px-6 text-center text-white">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-zinc-400">
            A new version may have been deployed. Refresh to load the latest page.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-black transition hover:bg-zinc-200"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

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
        <RouteErrorBoundary>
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
        </RouteErrorBoundary>
      </div>
    </AuthProvider>
  );
};

export default App;
