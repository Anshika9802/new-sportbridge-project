import type { AppRoute } from '../types/sportbridge';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0B162C] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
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
            <h3 className="text-sm font-semibold text-white tracking-wide">Discover</h3>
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
                  Competitions, Trials &amp; Scholarships
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('athletes')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Sample Athlete Profiles
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('athlete-dashboard')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Athlete Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('find-for-me')}
                  className="hover:text-white transition-colors cursor-pointer font-semibold text-[#00E676]"
                >
                  Find Opportunities For Me
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('demo-data')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Explore Demo Data (61 Records)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Sports Opportunity Analytics
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('register-partner')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Register Coach / Academy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-match')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  AI Recommendations &amp; Assistant
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">Company & Support</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('faq')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Terms
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">Ahmedabad Hub & Social</h3>
            <div className="mt-4 space-y-2 text-sm text-slate-400">
              <p>Navrangpura Sports Corridor, Ahmedabad, Gujarat 380009</p>
              <p>Email: hello@sportbridge.in</p>
              <p>Partner Desk: +91 79 4000 2200</p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-300">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#00E676] transition-colors"
              >
                Instagram
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#00E676] transition-colors"
              >
                LinkedIn
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#00E676] transition-colors"
              >
                YouTube
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#00E676] transition-colors"
              >
                X
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} SportBridge AI. Launch Focus: Football & Athletics in Ahmedabad.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="hover:text-white cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('terms')}
              className="hover:text-white cursor-pointer"
            >
              Terms of Use
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-[#00E676] cursor-pointer"
            >
              Admin Access
            </button>
            <span>Basic athlete access is always free.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
