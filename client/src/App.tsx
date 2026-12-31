import { Switch, Route, useLocation } from "wouter";
import { Suspense, lazy, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { MusicProvider } from "@/context/MusicContext";
import { AudioRoomProvider } from "@/context/AudioRoomContext";
import { MusicPlayer } from "@/components/music/MusicPlayer";
import { Background } from "@/components/layout/Background";
import { SectionLoader } from "@/components/ui/loaders";
import { SettingsProvider, useSettings } from "@/context/SettingsContext";
import { Header } from "@/components/layout/Header";

// Lazy Load Pages
const Home = lazy(() => import("@/pages/home"));
const MindMaze = lazy(() => import("@/pages/mind-maze"));
const NightCircles = lazy(() => import("@/pages/night-circles"));
const MusicMood = lazy(() => import("@/pages/music-mood"));
const NightConversations = lazy(() => import("@/pages/night-conversations"));
const DigitalJournals = lazy(() => import("@/pages/digital-journals"));
const MindfulSpaces = lazy(() => import("@/pages/mindful-spaces"));
const StarlitSpeaker = lazy(() => import("@/pages/starlit-speaker"));
const MoonMessenger = lazy(() => import("@/pages/moon-messenger"));
const NightlyReflection = lazy(() => import("@/pages/nightly-reflection"));
const Settings = lazy(() => import("@/pages/settings"));
const Profile = lazy(() => import("@/pages/profile"));
const Privacy = lazy(() => import("@/pages/privacy"));
const Notifications = lazy(() => import("@/pages/notifications"));
const Help = lazy(() => import("@/pages/help"));
const NotFound = lazy(() => import("@/pages/not-found"));
const AuthPage = lazy(() => import("@/pages/auth-page"));
const FirstNight = lazy(() => import("@/pages/first-night"));
const NightThoughts = lazy(() => import("@/pages/night-thoughts"));
const ReadCard = lazy(() => import("@/pages/read-card"));
const ReadAlone = lazy(() => import("@/pages/read-alone"));
const Reader = lazy(() => import("@/pages/reader"));
const ReadTonight = lazy(() => import("@/pages/read-tonight"));
const Library = lazy(() => import("@/pages/library"));
const BookHub = lazy(() => import("@/pages/book-hub"));
const EbookReader = lazy(() => import("@/pages/ebook-reader"));
const MidnightCafe = lazy(() => import("@/pages/midnight-cafe"));
const NightcapStudio = lazy(() => import("@/pages/nightcap-studio"));
const ResonanceDeck = lazy(() => import("@/pages/resonance-filter"));
const ResonanceChatRoom = lazy(() => import("@/pages/resonance-chat"));
const Feed = lazy(() => import("@/pages/feed"));
const Explore = lazy(() => import("@/pages/explore"));
const Sanctuary = lazy(() => import("@/pages/sanctuary"));
const Resonance = lazy(() => import("@/pages/resonance"));
const Practice = lazy(() => import("@/pages/practice"));

// Static Pages
const AboutPage = lazy(() => import("@/pages/static-pages").then(m => ({ default: m.AboutPage })));
const PrivacyPolicyPage = lazy(() => import("@/pages/static-pages").then(m => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import("@/pages/static-pages").then(m => ({ default: m.TermsPage })));
const GuidelinesPage = lazy(() => import("@/pages/static-pages").then(m => ({ default: m.GuidelinesPage })));
const ContactPage = lazy(() => import("@/pages/static-pages").then(m => ({ default: m.ContactPage })));

function Router() {
  const { user, isAuthenticated } = useAuth();
  const { defaultEntryRoute } = useSettings();
  const [location, setLocation] = useLocation();

  // Gently redirect to the user's chosen start screen once per browser session
  // only when opening the root URL directly (so clicking "Home" later always works).
  useEffect(() => {
    try {
      const hasRedirected = sessionStorage.getItem("nc_entry_redirected");
      if (!hasRedirected) {
        sessionStorage.setItem("nc_entry_redirected", "1");
        if (location === "/" && defaultEntryRoute && defaultEntryRoute !== "/") {
          setLocation(defaultEntryRoute);
        }
      }
    } catch { }
  }, [defaultEntryRoute, location, setLocation]);

  // Show First Night onboarding for authenticated users who haven't seen it
  if (isAuthenticated && user && !user.hasSeenOnboarding) {
    return (
      <Suspense fallback={<SectionLoader />}>
        <FirstNight />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<SectionLoader />}>
      <Switch>
        {/* Auth Routes */}
        <Route path="/auth" component={AuthPage} />
        <Route path="/login" component={AuthPage} />

        {/* Static Legal / Footer Routes */}
        <Route path="/about" component={AboutPage} />
        <Route path="/privacy-policy" component={PrivacyPolicyPage} />
        <Route path="/terms" component={TermsPage} />
        <Route path="/guidelines" component={GuidelinesPage} />
        <Route path="/contact" component={ContactPage} />

        {/* Feature Routes - Support Guest Access */}
        <Route path="/mind-maze" component={MindMaze} />
        <Route path="/night-circles" component={NightCircles} />
        <Route path="/music-mood" component={MusicMood} />
        <Route path="/nightly-reflection" component={NightlyReflection} />
        <Route path="/night-conversations" component={NightConversations} />
        <Route path="/digital-journals" component={DigitalJournals} />
        <Route path="/mindful-spaces" component={MindfulSpaces} />
        <Route path="/starlit-speaker" component={StarlitSpeaker} />
        <Route path="/moon-messenger" component={MoonMessenger} />
        {/* Core Consolidated Nocturne Routes */}
        <Route path="/feed" component={Feed} />
        <Route path="/sanctuary" component={Sanctuary} />
        <Route path="/practice" component={Practice} />
        <Route path="/resonance" component={Resonance} />
        <Route path="/whispers" component={Feed} />
        <Route path="/diaries" component={NightThoughts} />
        <Route path="/night-thoughts" component={NightThoughts} />
        <Route path="/explore" component={Explore} />
        <Route path="/featured" component={MusicMood} />
        <Route path="/read-card" component={ReadCard} />
        <Route path="/read-alone" component={ReadAlone} />
        <Route path="/reader/:id" component={Reader} />
        <Route path="/read-tonight" component={ReadTonight} />
        <Route path="/library" component={Library} />
        <Route path="/book/:id" component={BookHub} />
        <Route path="/ebook-reader/:id" component={EbookReader} />
        <Route path="/midnight-cafe" component={MidnightCafe} />
        <Route path="/midnight-cafe/:id" component={MidnightCafe} />
        <Route path="/nightcap-studio" component={NightcapStudio} />
        <Route path="/resonance-filter" component={ResonanceDeck} />
        <Route path="/resonance-chat/:chatId" component={ResonanceChatRoom} />

        {/* Protected / User Specific */}
        <Route path="/settings" component={Settings} />
        <Route path="/profile" component={Profile} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/notifications" component={Notifications} />
        <Route path="/help" component={Help} />

        {/* Root Route - Landing for Guest, Home for User */}
        <Route path="/" component={Home} />

        {/* 404 Fallback */}
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  // Allow immediate access without blocking on authentication (guest mode)
  // This ensures the application loads instantly without ever getting stuck on a loading screen.
  return (
    <SettingsProvider>
      <AudioRoomProvider>
        <MusicProvider>
          <div className="min-h-screen bg-transparent flex flex-col">
          <Background />
          <Header />
          <div className="flex-1">
            <Router />
          </div>
        </div>
        <MusicPlayer />
        </MusicProvider>
      </AudioRoomProvider>
    </SettingsProvider>
  );
}

export default App;