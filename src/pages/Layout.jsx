import React from "react";
import { createPageUrl } from "@/utils";
import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  FileText, 
  Calendar, 
  LogOut, 
  Menu, 
  Wrench, 
  BarChart3,
  KeyRound,
  Shield,
  Search
} from "lucide-react";
import { api } from "@/api/apiClient"
import { AppProvider } from "@/components/shared/contexts/AppContext";
import { ToastProvider } from "@/components/shared/ui/Toast";
import { ErrorBoundary } from "@/components/shared/ui/ErrorBoundary";
import GlobalSearch from "@/components/shared/ui/GlobalSearch";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: LayoutDashboard,
  },
  {
    title: "Schedule",
    url: createPageUrl("Schedule"),
    icon: Calendar,
  },
  {
    title: "Jobs",
    url: createPageUrl("Jobs"),
    icon: Shield,
  },
  {
    title: "Orders",
    url: createPageUrl("PurchaseOrders"),
    icon: FileText,
  },
  {
    title: "Clients",
    url: createPageUrl("Customers"),
    icon: Users,
  },
  {
    title: "Invoices",
    url: createPageUrl("Invoices"),
    icon: FileText,
  },
  {
    title: "Reports",
    url: createPageUrl("Reports"),
    icon: BarChart3,
  },
];

export default function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = React.useState(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const [isCheckingSetup, setIsCheckingSetup] = React.useState(true);
  const [showDesktopSearch, setShowDesktopSearch] = React.useState(false);
  const desktopSearchRef = React.useRef(null);

  // ✅ FIX 1: toolsOpen MUST be inside the component
  const [toolsOpen, setToolsOpen] = React.useState(false);


  // Read search term from URL
  const searchParams = new URLSearchParams(window.location.search);
  const desktopSearchTerm = searchParams.get('search') || '';
  
  // Update URL when search changes
  const setDesktopSearchTerm = (value) => {
    const newParams = new URLSearchParams(window.location.search);
    if (value) {
      newParams.set('search', value);
    } else {
      newParams.delete('search');
    }
    const newUrl = `${window.location.pathname}?${newParams.toString()}`;
    window.history.replaceState({}, '', newUrl);
    // Trigger re-render
    window.dispatchEvent(new Event('popstate'));
  };

  React.useEffect(() => {
    // TEMP AUTH MOCK — Replace later with real login logic
    const currentUser = {
      id: "local-user",
      full_name: "Admin User",
      email: "admin@locksmithpro.app",
      setup_completed: true, // change to false if you want setup screen
      role: "admin"
    };

    setUser(currentUser);
    setIsCheckingSetup(false);

    // Optional redirect to setup UI
    if (!currentUser.setup_completed && !location.pathname.includes(createPageUrl('Welcome_Setup'))) {
      window.location.href = createPageUrl('Welcome_Setup');
    }
  }, [location.pathname]);

  // Focus search input when shown
  React.useEffect(() => {
    if (showDesktopSearch && desktopSearchRef.current) {
      desktopSearchRef.current.focus();
    }
  }, [showDesktopSearch]);
  

  // Handle ESC key to close search
  React.useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && showDesktopSearch) {
        setShowDesktopSearch(false);
        setDesktopSearchTerm('');
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [showDesktopSearch]);

  // Show loading screen while checking setup status
  if (isCheckingSetup) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppProvider>
          <div className="min-h-screen bg-gray-50">
            <style>{`
              :root {
                /* Locksmith Professional Theme */
                --deep-navy: #0B1F3F;
                --charcoal-gray: #2C3E50;
                --metallic-silver: #C0C5CE;
                --sharp-gold: #D4AF37;
                --accent-gold: #F4A300;
                --light-silver: #E8EAED;
                --dark-navy: #071426;
                
                /* Legacy variables for compatibility */
                --primary-navy: #0B1F3F;
                --accent-orange: #D4AF37;
                --surface-white: #FFFFFF;
                --background-gray: #F5F7FA;
                --text-dark: #1A2332;
                --text-gray: #5A6C7D;
                --border-gray: #D1D5DB;
                --touch-target: 44px;
                --safe-area-bottom: env(safe-area-inset-bottom, 0px);
              }
              
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
                -webkit-font-smoothing: antialiased;
                -moz-osx-font-smoothing: grayscale;
                overscroll-behavior-y: none;
                background: linear-gradient(135deg, #F5F7FA 0%, #E8EAED 100%);
              }

              /* Mobile-first scrolling */
              .scrollbar-hide {
                -ms-overflow-style: none;
                scrollbar-width: none;
                -webkit-overflow-scrolling: touch;
              }
              
              .scrollbar-hide::-webkit-scrollbar {
                display: none;
              }

              /* Touch-friendly tap states */
              .tap-highlight {
                -webkit-tap-highlight-color: rgba(212, 175, 55, 0.1);
              }

              button, a {
                -webkit-tap-highlight-color: transparent;
                touch-action: manipulation;
              }

              /* Smooth transitions */
              * {
                transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
              }

              /* Prevent pull-to-refresh on mobile */
              body {
                overscroll-behavior-y: contain;
              }

              /* Safe area for notched devices */
              @supports (padding: max(0px)) {
                .bottom-nav-safe {
                  padding-bottom: max(var(--safe-area-bottom), 0.5rem);
                }
                
                .content-safe {
                  padding-bottom: calc(80px + var(--safe-area-bottom));
                }
              }

              /* Locksmith Theme Enhancements */
              .locksmith-card {
                background: linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%);
                border: 1px solid var(--light-silver);
                box-shadow: 0 2px 8px rgba(11, 31, 63, 0.08);
              }

              .locksmith-header {
                background: linear-gradient(135deg, var(--deep-navy) 0%, var(--charcoal-gray) 100%);
                box-shadow: 0 4px 12px rgba(11, 31, 63, 0.15);
              }

              .gold-cta {
                background: linear-gradient(135deg, var(--sharp-gold) 0%, var(--accent-gold) 100%);
                box-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
                transition: all 0.3s ease;
              }

              .gold-cta:hover {
                box-shadow: 0 6px 20px rgba(212, 175, 55, 0.4);
                transform: translateY(-2px);
              }

              .gold-cta:active {
                transform: translateY(0);
              }
            `}</style>

            {/* Header with Menu Button - Locksmith Theme */}
            <header className="fixed top-0 left-0 right-0 z-50 locksmith-header border-b border-opacity-20 safe-top">
              <div className="flex items-center justify-between px-4 h-16 md:h-14">
                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                  <SheetTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-11 w-11 tap-highlight hover:bg-white/10"
                    >
                      <Menu className="w-6 h-6 text-white" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-80 p-0 border-r border-gray-800">
                    <div className="flex flex-col h-full locksmith-header">
                      {/* User Profile in Sidebar */}
                      <div className="p-6 border-b border-white/10">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl gold-cta">
                            {user?.full_name?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-white text-base truncate">{user?.full_name || 'User'}</p>
                            <p className="text-xs truncate" style={{ color: 'var(--metallic-silver)' }}>{user?.email}</p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Navigation Items */}
                      <nav className="flex-1 py-2 overflow-y-auto">
                        {navigationItems.map((item) => (
                          <Link
                            key={item.title}
                            to={item.url}
                            onClick={() => setIsOpen(false)}
                            className={`flex items-center gap-4 px-6 py-4 text-base font-medium transition-all tap-highlight ${
                              location.pathname === item.url
                                ? 'bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 text-white border-l-4 border-yellow-500'
                                : 'text-gray-300 hover:bg-white/5 hover:text-white'
                            }`}
                          >
                            <item.icon className="w-6 h-6" strokeWidth={2} />
                            <span>{item.title}</span>
                          </Link>
                        ))}

                       {/* ✅ TOOLS PARENT - ONLY TOGGLES, DOES NOT NAVIGATE */}
                          <button
                            onClick={(e) => {
                              e.preventDefault(); // Prevents any default link behavior
                              setToolsOpen((v) => !v);
                            }}
                            className="flex items-center gap-4 px-6 py-4 w-full text-base font-medium transition-all text-gray-300 hover:bg-white/5 hover:text-white"
                          >
                            <Wrench className="w-6 h-6" strokeWidth={2} />
                            <span className="flex-1 text-left">Tools</span>
                            <span className="text-sm">{toolsOpen ? "▾" : "▸"}</span>
                          </button>

                        {/* ✅ TOOLS CHILD: KEY DECODER */}
                        {toolsOpen && (
                          <button
                            onClick={() => {
                            setIsOpen(false);
                            navigate("/KeyDecoder");
                          }}

                            className="flex items-center gap-4 px-12 py-3 w-full text-sm font-medium transition-all tap-highlight text-gray-300 hover:bg-white/5 hover:text-white"
                          >
                            <KeyRound className="w-5 h-5" strokeWidth={2} />
                            <span>Key Decoder</span>
                          </button>
                        )}
                        
                        {/* Admin Link in Sidebar */}
                        <Link
                          to={createPageUrl("Admin")}
                          onClick={() => setIsOpen(false)}
                          className={`flex items-center gap-4 px-6 py-4 text-base font-medium transition-all tap-highlight ${
                            location.pathname === createPageUrl("Admin")
                              ? 'bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 text-white border-l-4 border-yellow-500'
                              : 'text-gray-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <Wrench className="w-6 h-6" strokeWidth={2} />
                          <span>Settings</span>
                        </Link>
                      </nav>

                      {/* Logout Button */}
                      <div className="p-4 border-t border-white/10 bottom-nav-safe">
                        <button
                          onClick={() => {
                            // TEMP logout until new auth exists
                            localStorage.clear();
                            window.location.href = createPageUrl("Login");
                          }}
                          className="flex items-center gap-3 px-4 py-3 w-full text-gray-300 hover:bg-white/5 hover:text-white rounded-lg transition-colors tap-highlight"
                        >
                          <LogOut className="w-5 h-5" />
                          <span className="font-medium">Logout</span>
                        </button>
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>

                <div className="flex items-center gap-3">
                  <KeyRound className="w-6 h-6 text-yellow-400" strokeWidth={2.5} />
                  <h1 className="text-xl font-bold text-white">
                    Locksmith Pro
                  </h1>
                </div>

                <div className="w-11 h-11 rounded-full flex items-center justify-center text-white font-semibold gold-cta">
                  {user?.full_name?.[0]?.toUpperCase() || 'U'}
                </div>
              </div>
            </header>

            {/* Desktop/Tablet Navigation Bar */}
            <nav className="hidden md:block fixed left-0 right-0 z-40 bg-white border-b border-gray-200 shadow-sm" style={{ top: '56px' }}>
              <div className="flex items-center gap-2 px-4 py-2 overflow-x-auto">
                <button
                  onClick={() => {
                    setShowDesktopSearch(!showDesktopSearch);
                    if (showDesktopSearch) setDesktopSearchTerm('');
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-gray-100 whitespace-nowrap ${
                    showDesktopSearch ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                  }`}
                >
                  <span className="text-lg">🔍</span>
                  <span className="text-sm">Search</span>
                </button>

                {showDesktopSearch && (
                  <input
                    ref={desktopSearchRef}
                    type="text"
                    placeholder="Search..."
                    value={desktopSearchTerm}
                    onChange={(e) => setDesktopSearchTerm(e.target.value)}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    style={{ width: '300px' }}
                  />
                )}

                <Link
                  to={createPageUrl("Invoices")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-gray-100 whitespace-nowrap ${
                    location.pathname === createPageUrl("Invoices") ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                  }`}
                >
                  <span className="text-lg">📄</span>
                  <span className="text-sm">Invoices</span>
                </Link>

                <Link
                  to={createPageUrl("Estimates")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-gray-100 whitespace-nowrap ${
                    location.pathname === createPageUrl("Estimates") ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                  }`}
                >
                  <span className="text-lg">🧾</span>
                  <span className="text-sm">Estimates</span>
                </Link>

                <Link
                  to={createPageUrl("Customers")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-gray-100 whitespace-nowrap ${
                    location.pathname === createPageUrl("Customers") ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                  }`}
                >
                  <span className="text-lg">👤</span>
                  <span className="text-sm">Customers</span>
                </Link>

                <Link
                  to={createPageUrl("Jobs")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-gray-100 whitespace-nowrap ${
                    location.pathname === createPageUrl("Jobs") ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                  }`}
                >
                  <span className="text-lg">🔧</span>
                  <span className="text-sm">Jobs</span>
                </Link>

                <Link
                  to={createPageUrl("PurchaseOrders")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-gray-100 whitespace-nowrap ${
                    location.pathname === createPageUrl("PurchaseOrders")
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-700'
                  }`}
                >
                  <span className="text-lg">📦</span>
                  <span className="text-sm">Orders</span>
                </Link>

                <Link
                  to={createPageUrl("Schedule")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-gray-100 whitespace-nowrap ${
                    location.pathname === createPageUrl("Schedule") ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                  }`}
                >
                  <span className="text-lg">📅</span>
                  <span className="text-sm">Schedule</span>
                </Link>

                {/* ✅ Desktop Tools dropdown (simple) */}
                <div className="relative">
                  <button
                    onClick={() => setToolsOpen((v) => !v)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors hover:bg-gray-100 whitespace-nowrap ${
                      toolsOpen ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                    }`}
                  >
                    <span className="text-lg">🧰</span>
                    <span className="text-sm">Tools</span>
                    <span className="text-xs">{toolsOpen ? "▾" : "▸"}</span>
                  </button>
                </div>

               {/* ✅ TOOLS CHILD: KEY DECODER & ZEMGO */}
{toolsOpen && (
  <> {/* <--- You MUST have this opening tag here around line 320 */}
    <button
      onClick={() => {
        setIsOpen(false);
        navigate("/KeyDecoder");
      }}
      className="flex items-center gap-4 px-12 py-3 w-full text-sm font-medium transition-all tap-highlight text-gray-300 hover:bg-white/5 hover:text-white"
    >
      <KeyRound className="w-5 h-5" strokeWidth={2} />
      <span>Key Decoder</span>
    </button>

    {/* ZEMGO */}

  </> /* <--- This matches the opening tag above */
)}
              </div>
            </nav>

            {/* Main Content */}
            <div className="pt-16 md:pt-[104px] content-safe">
              <main className="min-h-screen">
                {children}
              </main>
            </div>

            {/* Global Search */}
            <GlobalSearch />

            {/* Bottom Navigation - Locksmith Theme (Mobile Redesign) */}
            <nav className="fixed bottom-0 left-0 right-0 locksmith-header border-t border-white/10 shadow-2xl z-50 md:hidden bottom-nav-safe">
              <div className="flex items-center h-16 px-2">
                {/* Main Navigation Items - Scrollable */}
                <div className="flex-1 flex items-center gap-1 overflow-x-auto scrollbar-hide">
                  {navigationItems.slice(0, 5).map((item) => {
                    const isActive = location.pathname === item.url;
                    return (
                      <Link
                        key={item.title}
                        to={item.url}
                        className="flex flex-col items-center justify-center relative tap-highlight active:scale-95 transition-transform min-w-[60px] h-14"
                        style={{
                          color: isActive ? 'var(--sharp-gold)' : 'var(--metallic-silver)',
                        }}
                      >
                        <item.icon className="w-6 h-6 mb-1" strokeWidth={isActive ? 2.5 : 2} />
                        <span className="text-xs font-medium leading-none">{item.title}</span>
                        {isActive && (
                          <div 
                            className="absolute top-0 left-1/2 transform -translate-x-1/2 h-1 w-10 rounded-b-full"
                            style={{ background: 'linear-gradient(90deg, var(--sharp-gold), var(--accent-gold))' }} 
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>

                {/* Search Button - Triggers Global Search */}
                <button
                  onClick={() => {
                    const searchButton = document.querySelector('[data-global-search]');
                    if (searchButton) searchButton.click();
                  }}
                  className="flex flex-col items-center justify-center min-w-[60px] h-14 tap-highlight active:scale-95 transition-transform"
                  style={{ color: 'var(--metallic-silver)' }}
                >
                  <Search className="w-6 h-6 mb-1" strokeWidth={2} />
                  <span className="text-xs font-medium leading-none">Search</span>
                </button>

                {/* More Button - Opens Sheet */}
                <Sheet open={isOpen} onOpenChange={setIsOpen}>
                  <SheetTrigger asChild>
                    <button
                      className="flex flex-col items-center justify-center min-w-[60px] h-14 tap-highlight active:scale-95 transition-transform"
                      style={{ color: 'var(--metallic-silver)' }}
                    >
                      <Menu className="w-6 h-6 mb-1" strokeWidth={2} />
                      <span className="text-xs font-medium leading-none">More</span>
                    </button>
                  </SheetTrigger>
                  <SheetContent side="bottom" className="h-[70vh] rounded-t-3xl border-t border-gray-800">
                    <div className="flex flex-col h-full locksmith-header">
                      {/* Handle for drag */}
                      <div className="flex justify-center pt-3 pb-4">
                        <div className="w-12 h-1 bg-gray-600 rounded-full" />
                      </div>

                      {/* Navigation Items */}
                      <nav className="flex-1 py-2 overflow-y-auto">
                        <div className="px-4 mb-4">
                          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Main Menu</p>
                          {navigationItems.map((item) => {
                            const isActive = location.pathname === item.url;
                            return (
                              <Link
                                key={item.title}
                                to={item.url}
                                onClick={() => setIsOpen(false)}
                                className={`flex items-center gap-4 px-4 py-4 text-base font-medium transition-all tap-highlight rounded-lg mb-2 min-h-[48px] ${
                                  isActive
                                    ? 'bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 text-white'
                                    : 'text-gray-300 hover:bg-white/5 hover:text-white'
                                }`}
                              >
                                <item.icon className="w-6 h-6" strokeWidth={2} />
                                <span>{item.title}</span>
                                {isActive && (
                                  <div className="ml-auto w-2 h-2 rounded-full" style={{ background: 'var(--sharp-gold)' }} />
                                )}
                              </Link>
                            );
                          })}
                        </div>

                        {/* Tools Section */}
                        <div className="px-4 mb-4">
                          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Tools</p>
                          <button
                            onClick={() => {
                              setIsOpen(false);
                              navigate("/KeyDecoder");
                            }}
                            className="flex items-center gap-4 px-4 py-4 w-full text-base font-medium transition-all tap-highlight text-gray-300 hover:bg-white/5 hover:text-white rounded-lg mb-2 min-h-[48px]"
                          >
                            <KeyRound className="w-6 h-6" strokeWidth={2} />
                            <span>Key Decoder</span>
                          </button>
                        </div>

                        {/* Settings Section */}
                        <div className="px-4">
                          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Settings</p>
                          <Link
                            to={createPageUrl("Admin")}
                            onClick={() => setIsOpen(false)}
                            className={`flex items-center gap-4 px-4 py-4 text-base font-medium transition-all tap-highlight rounded-lg min-h-[48px] ${
                              location.pathname === createPageUrl("Admin")
                                ? 'bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 text-white'
                                : 'text-gray-300 hover:bg-white/5 hover:text-white'
                            }`}
                          >
                            <Wrench className="w-6 h-6" strokeWidth={2} />
                            <span>Settings</span>
                          </Link>
                        </div>
                      </nav>

                      {/* Logout Button */}
                      <div className="p-4 border-t border-white/10">
                        <button
                          onClick={() => {
                            localStorage.clear();
                            window.location.href = createPageUrl("Login");
                          }}
                          className="flex items-center gap-3 px-4 py-4 w-full text-gray-300 hover:bg-white/5 hover:text-white rounded-lg transition-colors tap-highlight min-h-[48px]"
                        >
                          <LogOut className="w-5 h-5" />
                          <span className="font-medium">Logout</span>
                        </button>
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </nav>
          </div>
        </AppProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
