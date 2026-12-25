import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  FileText,
  FolderTree,
  GraduationCap,
  Lock,
  Moon,
  NotebookPen,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import { Logo } from "../components/Logo";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";

export function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#0B0F19] text-navy-900 dark:text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800/80 bg-[#FAF8F5]/85 dark:bg-[#0B0F19]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Logo showTagline />
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-navy-800 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-700 dark:text-violet-300 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Academics & Placement Prep in One Private Vault
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-navy-900 dark:text-white leading-[1.1]">
              Your Personal Knowledge Space
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Organize semester notes, lecture PDFs, assignments, DSA sheets, interview preparation, certificates, and rich-text study notes in one calm, fast, and private workspace.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              {user ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold shadow-card transition-all hover:-translate-y-0.5"
                >
                  Go to Your Workspace
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold shadow-card transition-all hover:-translate-y-0.5"
                  >
                    Create Free Account
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 text-navy-900 dark:text-white font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </motion.div>

          {/* Product Preview Cards */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-navy-900 dark:text-white">
                      ACADEMICS
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Your personal academic library
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300">
                  Semesters 1–8
                </span>
              </div>
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60">
                  <span className="font-medium">Semester 5 / Machine Learning</span>
                  <span className="text-slate-400">Notes • Assignments • PDFs</span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60">
                  <span className="font-medium">Important Documents</span>
                  <span className="text-slate-400">Transcripts & Syllabi</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-navy-900 dark:text-white">
                      PLACEMENT
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Your career preparation workspace
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300">
                  Career Ready
                </span>
              </div>
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60">
                  <span className="font-medium">DSA / Dynamic Programming & Graphs</span>
                  <span className="text-slate-400">Sheets & Patterns</span>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60">
                  <span className="font-medium">Resume, Projects & Core CS</span>
                  <span className="text-slate-400">DBMS • OS • CN • OOPs</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Feature Grid */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: FolderTree,
                title: "Unlimited Nested Folders",
                desc: "Create, rename, move, star, and navigate folders with breadcrumbs.",
              },
              {
                icon: FileText,
                title: "Document Previews",
                desc: "Drag-and-drop uploads with inline PDF, image, and text previews.",
              },
              {
                icon: NotebookPen,
                title: "Rich-Text Notes + Autosave",
                desc: "Write formatted study notes with instant autosave status.",
              },
              {
                icon: Lock,
                title: "Private & Isolated",
                desc: "Protected routes, bcrypt hashing, and strict user ownership checks.",
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-5"
              >
                <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-3">
                  <feat.icon className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-navy-900 dark:text-white mb-1">
                  {feat.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 dark:border-slate-800/80 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        MY NOTEBOOK – Your Personal Knowledge Space • Built with FastAPI, MySQL & React
      </footer>
    </div>
  );
}
