import React, { useState, useCallback, useEffect } from 'react';
import { SlideView } from './components/SlideView';
import { Loader } from './components/Loader';
import { generatePresentation, regenerateSingleSlide } from './services/geminiService';
import { Slide } from './types';
import { Logo } from './components/Logo';
import { ThemeToggle } from './components/ThemeToggle';

function App() {
  const [topic, setTopic] = useState('');
  const [slides, setSlides] = useState<Slide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [animationsEnabled, setAnimationsEnabled] = useState(() => {
    const saved = localStorage.getItem('animationsEnabled');
    return saved !== 'false'; // Default to true if not set or if it's 'true'
  });
  
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('animationsEnabled', String(animationsEnabled));
  }, [animationsEnabled]);

  const handleGeneratePresentation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError('Please enter a topic.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setCurrentSlide(0);
    setSlides([]);

    try {
      const generatedSlides = await generatePresentation(topic);
      setSlides(generatedSlides);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      setSlides([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerateSlide = useCallback(async (slide: Slide) => {
    setIsRegenerating(true);
    setError(null);
    try {
      const regeneratedSlide = await regenerateSingleSlide(topic, slide);
      setSlides(prevSlides => {
        const newSlides = [...prevSlides];
        newSlides[currentSlide] = regeneratedSlide;
        return newSlides;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred during regeneration.');
    } finally {
      setIsRegenerating(false);
    }
  }, [topic, currentSlide]);
  
  const handleUpdateSlide = (updatedSlide: Slide) => {
    setSlides(prevSlides => {
      const newSlides = [...prevSlides];
      newSlides[currentSlide] = updatedSlide;
      return newSlides;
    });
  };

  const handleNextSlide = () => {
    setCurrentSlide(prev => Math.min(prev + 1, slides.length - 1));
  };

  const handlePrevSlide = () => {
    setCurrentSlide(prev => Math.max(prev - 1, 0));
  };

  const handleNewPresentation = () => {
    setSlides([]);
    setTopic('');
    setCurrentSlide(0);
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-8">
      <header className="w-full max-w-4xl text-center mb-8">
        <div className="flex items-center justify-center gap-4">
          <Logo />
          <h1 className="text-4xl md:text-5xl font-bold text-sky-600 dark:text-sky-400">AI Presentation Generator</h1>
        </div>
        <p className="text-slate-600 dark:text-slate-400 mt-2">Enter a topic and let Gemini create a slide deck for you.</p>
        <div className="mt-4 flex justify-center items-center gap-4">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="animations-toggle"
              checked={animationsEnabled}
              onChange={() => setAnimationsEnabled(prev => !prev)}
              className="w-4 h-4 text-sky-600 bg-slate-200 border-slate-400 rounded focus:ring-sky-500 focus:ring-offset-slate-100 dark:bg-slate-700 dark:border-slate-600 dark:focus:ring-offset-slate-950"
              aria-describedby="animations-label"
            />
            <label id="animations-label" htmlFor="animations-toggle" className="text-sm text-slate-600 dark:text-slate-400 select-none cursor-pointer">Enable Slide Transitions</label>
          </div>
           <ThemeToggle theme={theme} setTheme={setTheme} />
        </div>
      </header>
      
      <main className="w-full max-w-4xl flex-grow flex flex-col items-center justify-center">
        {slides.length === 0 && !isLoading ? (
          <form onSubmit={handleGeneratePresentation} className="w-full max-w-lg flex flex-col gap-4 bg-white/50 dark:bg-slate-900 p-8 rounded-xl shadow-lg">
            <label htmlFor="topic-input" className="text-slate-700 dark:text-slate-300 font-medium">Presentation Topic</label>
            <input
              id="topic-input"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., The History of Space Exploration"
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none transition dark:bg-slate-800 dark:border-slate-700"
              disabled={isLoading}
            />
            <button
              type="submit"
              className="w-full bg-sky-600 text-white font-semibold p-3 rounded-lg hover:bg-sky-500 disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors"
              disabled={isLoading}
            >
              Generate Presentation
            </button>
          </form>
        ) : null}

        {isLoading && <Loader />}
        
        {error && (
          <div className="bg-red-100 border border-red-300 text-red-800 dark:bg-red-900/50 dark:border-none dark:text-red-300 p-4 rounded-lg w-full max-w-4xl mt-4 text-center">
            <p><strong>Error:</strong> {error}</p>
            <button onClick={handleNewPresentation} className="mt-2 px-4 py-2 bg-slate-300/50 dark:bg-slate-700/50 rounded-lg hover:bg-slate-400/50 dark:hover:bg-slate-600/50 transition">Try a new topic</button>
          </div>
        )}

        {!isLoading && slides.length > 0 && (
          <div className="w-full flex flex-col gap-6 items-center">
            <SlideView
              slides={slides}
              currentSlide={currentSlide}
              onNext={handleNextSlide}
              onPrev={handlePrevSlide}
              onUpdateSlide={handleUpdateSlide}
              onRegenerateSlide={handleRegenerateSlide}
              isRegenerating={isRegenerating}
              setCurrentSlide={setCurrentSlide}
              animationsEnabled={animationsEnabled}
            />
            <button onClick={handleNewPresentation} className="bg-slate-300/50 dark:bg-slate-700/50 font-semibold px-6 py-2 rounded-lg hover:bg-slate-400/50 dark:hover:bg-slate-600/50 transition-colors">
              New Presentation
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;