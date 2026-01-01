
import React, { useState, useEffect } from 'react';
import { AppMode, PropertyListing, ObjectionResponse, ImageFile, VideoFile, Language, ToneType, PropertyMetadata, ManagedListing } from './types';
import { generateListingFromData, resolveObjection, generateAIObjections, generateSingleAIObjection } from './services/geminiService';
import { ListingTool } from './components/ListingTool';
import { ObjectionTool } from './components/ObjectionTool';
import { CRMTool } from './components/CRMTool';
import { QuickSocialTool } from './components/QuickSocialTool';
import { SocialCommentsTool } from './components/SocialCommentsTool';
import { PricingTool } from './components/PricingTool';
import { LegalTool } from './components/LegalTool';
import { ListingManager } from './components/ListingManager';
import { translations } from './translations';

const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<AppMode>('listing');
  const [lang, setLang] = useState<Language>('es');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [showFabMenu, setShowFabMenu] = useState(false);
  
  // State for current generation
  const [listingResult, setListingResult] = useState<PropertyListing | null>(null);
  const [currentMetadata, setCurrentMetadata] = useState<PropertyMetadata | null>(null);
  const [currentTitle, setCurrentTitle] = useState('');
  const [propertyImages, setPropertyImages] = useState<ImageFile[]>([]);
  
  // State for managed listings (The database)
  const [managedListings, setManagedListings] = useState<ManagedListing[]>([]);
  
  const [objectionResult, setObjectionResult] = useState<ObjectionResponse | null>(null);
  const [aiFaqs, setAiFaqs] = useState<{question: string, answer: string, title: string, tip?: string}[]>([]);

  // Expose setActiveMode globally for deeper integration
  useEffect(() => {
    (window as any).setActiveMode = setActiveMode;
    return () => delete (window as any).setActiveMode;
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const t = translations[lang];

  const handleGenerateListing = async (
    title: string, 
    description: string, 
    notes: string, 
    images: ImageFile[], 
    tone: ToneType, 
    metadata: PropertyMetadata, 
    video?: VideoFile, 
    stagingIndex?: number
  ) => {
    setLoading(true);
    setPropertyImages(images);
    setCurrentMetadata(metadata);
    setCurrentTitle(title);
    setLoadingMessage(t.loading.listing);
    try {
      const result = await generateListingFromData(title, description, notes, images, tone, metadata, video, lang, stagingIndex);
      setListingResult(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error(error);
      alert('Error de conexión con la IA');
    } finally {
      setLoading(false);
    }
  };

  const handlePublishListing = () => {
    if (!listingResult || !currentMetadata) return;

    const newListing: ManagedListing = {
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      status: 'published',
      url: `https://inmomagic.ai/p/${Math.random().toString(36).substr(2, 6)}`,
      sslEnabled: true,
      listing: listingResult,
      metadata: currentMetadata,
      title: currentTitle,
      images: propertyImages
    };

    setManagedListings(prev => [newListing, ...prev]);
    setListingResult(null);
    setActiveMode('management');
  };

  const handleToggleListingStatus = (id: string) => {
    setManagedListings(prev => prev.map(l => 
      l.id === id ? { ...l, status: l.status === 'published' ? 'paused' : 'published' } : l
    ));
  };

  const handleDeleteListing = (id: string) => {
    if (confirm('¿Seguro que deseas eliminar esta propiedad de la red?')) {
      setManagedListings(prev => prev.filter(l => l.id !== id));
    }
  };

  const handleResolveObjection = async (text: string) => {
    setLoading(true);
    setLoadingMessage(t.loading.objections);
    try {
      const result = await resolveObjection(text, lang);
      setObjectionResult(result);
    } catch (error) {
      console.error(error);
      alert('Error al resolver la objeción');
    } finally {
      setLoading(false);
    }
  };

  const getContext = () => {
    return listingResult 
      ? `Property: ${listingResult.detectedFeatures?.join(', ')}. Text: ${listingResult.versions.es.descripcion_larga}`
      : "Standard professional real estate context";
  };

  const handleGenerateFaqs = async () => {
    setLoading(true);
    setLoadingMessage(t.loading.crm);
    try {
      const faqs = await generateAIObjections(getContext(), lang);
      setAiFaqs(faqs);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAI = async () => {
    setLoading(true);
    setLoadingMessage("Consultando al experto IA...");
    try {
      const newFaq = await generateSingleAIObjection(getContext(), lang);
      setAiFaqs(prev => [newFaq, ...prev]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const modes = [
    { id: 'listing', label: t.modes.listing, icon: 'fa-wand-magic-sparkles' },
    { id: 'management', label: 'Dashboard Web', icon: 'fa-globe' },
    { id: 'social_express', label: t.modes.social_express, icon: 'fa-paper-plane' },
    { id: 'social_comments', label: t.modes.social_comments, icon: 'fa-comments' },
    { id: 'objections', label: t.modes.objections, icon: 'fa-shield-halved' },
    { id: 'crm', label: t.modes.crm, icon: 'fa-user-tie' },
    { id: 'pricing', label: t.modes.pricing, icon: 'fa-crown' },
  ];

  const languages: {id: Language, flag: string}[] = [
    { id: 'es', flag: '🇪🇸' },
    { id: 'en', flag: '🇺🇸' },
    { id: 'fr', flag: '🇫🇷' },
    { id: 'pt', flag: '🇵🇹' }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#020617] text-slate-900 dark:text-slate-100 selection:bg-indigo-100 dark:selection:bg-indigo-900/30 transition-colors duration-700 ease-in-out pb-20 md:pb-0">
      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-10px); } 100% { transform: translateY(0px); } }
        .animate-float { animation: float 6s ease-in-out infinite; }
        html { scroll-behavior: smooth; }
      `}</style>

      {/* Premium Header */}
      <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border-b border-slate-200/60 dark:border-slate-800/60 sticky top-0 z-50 transition-all duration-500">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-4 group cursor-pointer" onClick={() => setActiveMode('listing')}>
            <div className="bg-gradient-to-br from-indigo-600 to-indigo-900 w-9 h-9 md:w-11 md:h-11 rounded-xl md:rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-200 dark:shadow-indigo-950/40 transition-transform group-hover:scale-110">
              <i className="fas fa-magic text-sm md:text-xl"></i>
            </div>
            <div className="flex flex-col">
              <h1 className="text-lg md:text-xl font-black tracking-tight text-slate-900 dark:text-white transition-colors leading-none">InmoMagic <span className="text-indigo-600">AI</span></h1>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                <span className="text-[8px] md:text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest transition-colors">{t.ui.active}</span>
              </div>
            </div>
          </div>

          <nav className="hidden lg:flex bg-slate-100/80 dark:bg-slate-800/50 p-1.5 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 overflow-x-auto max-w-[60%] transition-colors">
            {modes.map((mode) => (
              <button 
                key={mode.id}
                onClick={() => setActiveMode(mode.id as AppMode)} 
                className={`relative px-4 py-2.5 text-[9px] font-black uppercase tracking-widest transition-all rounded-xl whitespace-nowrap ${
                  activeMode === mode.id 
                    ? 'text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 shadow-md ring-1 ring-slate-200 dark:ring-slate-700' 
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                }`}
              >
                <i className={`fas ${mode.icon} mr-1.5 opacity-50`}></i>
                {mode.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 md:gap-4">
             <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-full border border-slate-200/60 dark:border-slate-700/60 transition-all">
                <button 
                  onClick={() => setDarkMode(false)}
                  className={`w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center transition-all ${!darkMode ? 'bg-white text-amber-500 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                  title="Modo Día"
                >
                  <i className="fas fa-sun text-xs md:text-sm"></i>
                </button>
                <button 
                  onClick={() => setDarkMode(true)}
                  className={`w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center transition-all ${darkMode ? 'bg-slate-900 text-indigo-400 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                  title="Modo Noche"
                >
                  <i className="fas fa-moon text-xs md:text-sm"></i>
                </button>
             </div>

             <div className="flex gap-1 bg-slate-100/50 dark:bg-slate-800/50 p-1 rounded-xl md:rounded-2xl border border-slate-200/40 dark:border-slate-700/40 transition-colors">
               {languages.map(l => (
                 <button 
                  key={l.id} 
                  onClick={() => setLang(l.id)}
                  className={`w-8 h-8 md:w-9 md:h-9 rounded-lg md:rounded-xl flex items-center justify-center transition-all ${lang === l.id ? 'bg-white dark:bg-slate-700 shadow-lg scale-110 border border-slate-100 dark:border-slate-600' : 'opacity-40 hover:opacity-100 grayscale hover:grayscale-0'}`}
                  title={l.id.toUpperCase()}
                 >
                   <span className="text-sm md:text-lg">{l.flag}</span>
                 </button>
               ))}
             </div>
          </div>
        </div>
      </header>

      {/* FAB for Mobile Navigation */}
      <div className="fixed bottom-6 right-6 z-[1000] lg:hidden">
        <div className="relative">
          {showFabMenu && (
            <div className="absolute bottom-16 right-0 flex flex-col items-end gap-3 mb-2 animate-in slide-in-from-bottom-4 duration-300">
              {modes.map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => { setActiveMode(mode.id as AppMode); setShowFabMenu(false); }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl transition-all ${
                    activeMode === mode.id ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase tracking-widest">{mode.label}</span>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${activeMode === mode.id ? 'bg-indigo-500' : 'bg-slate-50 dark:bg-slate-900'}`}>
                    <i className={`fas ${mode.icon} text-xs`}></i>
                  </div>
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => setShowFabMenu(!showFabMenu)}
            className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 transform ${showFabMenu ? 'bg-slate-900 text-white rotate-45' : 'bg-indigo-600 text-white hover:scale-110 active:scale-95'}`}
          >
            <i className={`fas ${showFabMenu ? 'fa-times' : 'fa-grid-2'} text-xl`}></i>
          </button>
        </div>
      </div>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-6 py-6 md:py-12">
        <div className="mb-10 md:mb-14 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 rounded-full border border-indigo-100 dark:border-indigo-900/30 text-[9px] md:text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] mb-4 md:mb-6 transition-all">
             <i className="fas fa-sparkles"></i>
             <span>{t.tagline}</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-4 md:mb-6 tracking-tight leading-tight transition-colors px-2">
            {activeMode === 'management' ? 'Centro de Operaciones Digitales' : t.hero[activeMode]}
          </h2>
          <div className="w-16 md:w-24 h-1 md:h-1.5 bg-gradient-to-r from-indigo-600 to-indigo-400 rounded-full mx-auto"></div>
        </div>

        <div className="relative">
          {activeMode === 'listing' && (
            <ListingTool 
              onGenerate={handleGenerateListing} 
              onClear={() => setListingResult(null)} 
              onPublish={handlePublishListing}
              isLoading={loading} 
              result={listingResult} 
              lang={lang} 
            />
          )}
          {activeMode === 'management' && (
            <ListingManager 
              listings={managedListings} 
              onToggleStatus={handleToggleListingStatus}
              onDelete={handleDeleteListing}
              lang={lang} 
            />
          )}
          {activeMode === 'social_express' && <QuickSocialTool lang={lang} />}
          {activeMode === 'social_comments' && <SocialCommentsTool lang={lang} />}
          {activeMode === 'objections' && <ObjectionTool onResolve={handleResolveObjection} onGenerateAIObjections={handleGenerateFaqs} onAskAI={handleAskAI} isLoading={loading} result={objectionResult} aiFaqs={aiFaqs} hasPropertyContext={!!listingResult} propertyImages={propertyImages} lang={lang} />}
          {activeMode === 'crm' && <CRMTool propertyContext={getContext()} lang={lang} />}
          {activeMode === 'pricing' && <PricingTool lang={lang} />}
          {activeMode === 'legal' && <LegalTool lang={lang} />}
        </div>
      </main>

      {loading && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-md flex items-center justify-center z-[2000] animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 p-8 md:p-12 rounded-[2rem] md:rounded-[3rem] shadow-2xl border border-white/20 dark:border-slate-800/50 flex flex-col items-center gap-6 md:gap-8 animate-in zoom-in-95 transition-all mx-6 max-w-sm w-full">
            <div className="relative">
               <div className="w-16 h-16 md:w-20 md:h-20 border-4 border-indigo-100 dark:border-slate-800 rounded-full"></div>
               <div className="w-16 h-16 md:w-20 md:h-20 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute inset-0"></div>
               <div className="absolute inset-0 flex items-center justify-center text-indigo-600">
                  <i className="fas fa-wand-magic-sparkles text-lg md:text-xl animate-pulse"></i>
               </div>
            </div>
            <div className="text-center space-y-2">
               <p className="font-black text-xl md:text-2xl text-slate-800 dark:text-white tracking-tight leading-tight">{loadingMessage}</p>
               <p className="text-[9px] md:text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em]">{t.loading.general}</p>
            </div>
          </div>
        </div>
      )}

      <footer className="bg-white dark:bg-[#020617] border-t border-slate-200 dark:border-slate-800/60 py-8 md:py-12 px-6 transition-colors duration-500 hidden md:block">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8 text-slate-400">
          <div className="flex items-center gap-3 grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer" onClick={() => setActiveMode('listing')}>
             <i className="fas fa-magic text-indigo-600 text-lg"></i>
             <span className="font-black text-sm text-slate-800 dark:text-slate-200 transition-colors">InmoMagic AI</span>
          </div>
          
          <div className="flex gap-8 text-[10px] font-black uppercase tracking-widest">
             <button onClick={() => setActiveMode('legal')} className="hover:text-indigo-600 transition-colors">{t.modes.legal}</button>
             <button onClick={() => setActiveMode('pricing')} className="hover:text-indigo-600 transition-colors">{t.modes.pricing}</button>
          </div>

          <p className="text-xs font-medium dark:text-slate-500 transition-colors">&copy; {new Date().getFullYear()} InmoMagic AI Premium. Intelligence for top performers.</p>
          
          <div className="flex gap-6 items-center">
             <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 transition-colors text-lg" title="Facebook">
                <i className="fab fa-facebook-f"></i>
             </a>
             <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 transition-colors text-lg" title="Instagram">
                <i className="fab fa-instagram"></i>
             </a>
             <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 transition-colors text-lg" title="X (Twitter)">
                <i className="fab fa-x-twitter"></i>
             </a>
             <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 transition-colors text-lg" title="LinkedIn">
                <i className="fab fa-linkedin-in"></i>
             </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
