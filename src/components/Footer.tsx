import type { AppRoute } from '../types/sportbridge';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0B162C] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <p className="font-display text-2xl font-bold tracking-tight text-white">
              SPORTBRIDGE <span className="text-[#00E676]">AI</span>
            </p>
            <p className="mt-2 text-sm font-medium text-[#00E676]">
              Connecting Athletes to Opportunities.
            </p>
            <p className="mt-4 text-sm text-slate-400 leading-relaxed">
              Built for aspiring Football and Athletics athletes in Ahmedabad, Gujarat.
              Connecting grassroots talent with affordable coaching, tracks, grounds, and verified trials.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('coaching')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Find Coaching & Academies
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('facilities')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Ahmedabad Sports Facilities
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('opportunities')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Tournaments & Trials
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-match')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  AI Recommendations & Assistant
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">For Partners</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Register as Coach or Academy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  List a Sports Facility
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Business & Partnership Model
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Partner & Admin Workspace
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">Contact & Ahmedabad Hub</h3>
            <div className="mt-4 space-y-2 text-sm text-slate-400">
              <p>Navrangpura Sports Corridor, Ahmedabad, Gujarat 380009</p>
              <p>Email: hello@sportbridge.in</p>
              <p>Partner Desk: +91 79 4000 2200 (Demo)</p>
            </div>
            <div className="mt-5 flex items-center gap-4 text-xs font-medium text-slate-400">
              <a
                href="#instagram-placeholder"
                onClick={(e) => e.preventDefault()}
                className="hover:text-[#00E676] transition-colors"
              >
                Instagram
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="#linkedin-placeholder"
                onClick={(e) => e.preventDefault()}
                className="hover:text-[#00E676] transition-colors"
              >
                LinkedIn
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="#youtube-placeholder"
                onClick={(e) => e.preventDefault()}
                className="hover:text-[#00E676] transition-colors"
              >
                YouTube
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} SportBridge AI. Launch Focus: Football & Athletics in Ahmedabad.</p>
          <p>Basic athlete access is always free. Sample listings are clearly labelled.</p>
        </div>
      </div>
    </footer>
  );
}
