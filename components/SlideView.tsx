import React, { useEffect, useRef, useState } from 'react';
import { Slide as SlideType } from '../types';

declare global {
  interface Window {
    mermaid: any;
    html2canvas: any;
    jspdf: any;
  }
}

interface MermaidDiagramProps {
  code: string;
  id: string;
}

const MermaidDiagram: React.FC<MermaidDiagramProps> = ({ code, id }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const renderMermaid = async () => {
      if (ref.current && code && window.mermaid) {
        try {
          setError(null);
          const uniqueId = `mermaid-graph-${id}`;
          window.mermaid.initialize({ startOnLoad: false, theme: document.documentElement.classList.contains('dark') ? 'dark' : 'default' });
          const { svg } = await window.mermaid.render(uniqueId, code);
          setSvg(svg);
        } catch (e: any) {
          console.error("Mermaid rendering error:", e);
          setError("Failed to render diagram. Check the Mermaid syntax.");
          setSvg('');
        }
      }
    };
    renderMermaid();
  }, [code, id]);

  if (error) {
    return (
      <div className="bg-red-100 border-l-4 border-red-400 text-red-800 dark:bg-red-900/50 dark:border-red-500 dark:text-red-300 p-4 rounded-r-lg w-full h-full flex flex-col justify-center items-center" role="alert">
        <div className="flex items-center mb-2">
          <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
          <p className="font-bold">Diagram Error</p>
        </div>
        <p className="text-sm text-center">{error}</p>
        <details className="w-full mt-4 text-center">
          <summary className="cursor-pointer text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">Show Details & Code</summary>
          <pre className="mt-2 text-left text-xs whitespace-pre-wrap bg-slate-200 dark:bg-slate-800 p-2 rounded">{code}</pre>
        </details>
      </div>
    );
  }

  return <div key={id} ref={ref} dangerouslySetInnerHTML={{ __html: svg }} className="flex justify-center items-center bg-slate-100 dark:bg-slate-800 p-4 rounded-lg w-full h-full" />;
};


interface SlideViewProps {
  slides: SlideType[];
  currentSlide: number;
  onNext: () => void;
  onPrev: () => void;
  onUpdateSlide: (updatedSlide: SlideType) => void;
  onRegenerateSlide: (slideContent: SlideType) => void;
  isRegenerating: boolean;
  setCurrentSlide: (index: number) => void;
  animationsEnabled: boolean;
}

export const SlideView: React.FC<SlideViewProps> = ({
  slides,
  currentSlide,
  onNext,
  onPrev,
  onUpdateSlide,
  onRegenerateSlide,
  isRegenerating,
  setCurrentSlide,
  animationsEnabled,
}) => {
  const slide = slides[currentSlide];
  const [isEditing, setIsEditing] = useState(false);
  const [editedSlide, setEditedSlide] = useState<SlideType | null>(null);
  const [exportState, setExportState] = useState<'idle' | 'current-png' | 'all-png' | 'pdf'>('idle');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const slideContentRef = useRef<HTMLDivElement>(null);
  
  const [animationClasses, setAnimationClasses] = useState('opacity-100');
  const prevSlideRef = useRef(currentSlide);

  useEffect(() => {
    if (!animationsEnabled) {
      setAnimationClasses('opacity-100');
      prevSlideRef.current = currentSlide;
      return;
    }

    const isSlideChange = prevSlideRef.current !== currentSlide;

    let initialClasses = 'opacity-0';
    if (isSlideChange) {
        const direction = currentSlide > prevSlideRef.current ? 'next' : 'prev';
        initialClasses += direction === 'next' ? ' translate-x-5' : ' -translate-x-5';
    } else {
        // Subtle fade-up for initial load or when toggling edit mode
        initialClasses += ' translate-y-2';
    }

    setAnimationClasses(initialClasses);
    
    const timer = setTimeout(() => {
      setAnimationClasses('opacity-100 translate-x-0 translate-y-0');
    }, 20);

    prevSlideRef.current = currentSlide;

    return () => clearTimeout(timer);
  }, [currentSlide, isEditing, animationsEnabled]);
  
  useEffect(() => {
    if(isEditing) {
        setIsEditing(false);
        setEditedSlide(null);
    }
  }, [currentSlide]);


  if (!slide) {
    return null;
  }
  
  const handleEdit = () => {
    setEditedSlide(JSON.parse(JSON.stringify(slide))); // Deep copy
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedSlide(null);
  };

  const handleSave = () => {
    if (editedSlide) {
      onUpdateSlide(editedSlide);
    }
    setIsEditing(false);
    setEditedSlide(null);
  };

  const handleFieldChange = (field: keyof SlideType, value: string) => {
    if (editedSlide) {
        const newMermaidCode = field === 'mermaidCode' && value.trim() === '' ? null : value;
        setEditedSlide({ ...editedSlide, [field]: field === 'mermaidCode' ? newMermaidCode : value });
    }
  };
  
  const handleContentChange = (index: number, value: string) => {
    if (editedSlide) {
        const newContent = [...editedSlide.content];
        newContent[index] = value;
        setEditedSlide({ ...editedSlide, content: newContent });
    }
  };
  
  const handleAddBullet = () => {
      if(editedSlide) {
          const newContent = [...editedSlide.content, ''];
          setEditedSlide({...editedSlide, content: newContent});
      }
  };
  
  const handleRemoveBullet = (index: number) => {
      if(editedSlide) {
          const newContent = editedSlide.content.filter((_, i) => i !== index);
          setEditedSlide({...editedSlide, content: newContent});
      }
  };

  const captureSlide = async () => {
    if (!slideContentRef.current) throw new Error("Slide content ref not found");
    const isDarkMode = document.documentElement.classList.contains('dark');
    return await window.html2canvas(slideContentRef.current, {
        backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
        useCORS: true,
        scale: 2,
    });
  };

  const handleExport = async (type: 'current-png' | 'all-png' | 'pdf') => {
    setShowExportMenu(false);
    setExportState(type);
    const originalSlide = currentSlide;
    
    try {
        if (type === 'current-png') {
            const canvas = await captureSlide();
            const image = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            const safeTitle = slide.title.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 30);
            link.download = `slide-${currentSlide + 1}-${safeTitle}.png`;
            link.href = image;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else if (type === 'all-png') {
            for (let i = 0; i < slides.length; i++) {
                setCurrentSlide(i);
                await new Promise(resolve => setTimeout(resolve, 200));
                const canvas = await captureSlide();
                const image = canvas.toDataURL('image/png');
                const link = document.createElement('a');
                const safeTitle = slides[i].title.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 30);
                link.download = `slide-${i + 1}-${safeTitle}.png`;
                link.href = image;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                await new Promise(resolve => setTimeout(resolve, 300));
            }
        } else if (type === 'pdf') {
            const { jsPDF } = window.jspdf;
            if (!slideContentRef.current) return;
            const width = slideContentRef.current.offsetWidth;
            const height = slideContentRef.current.offsetHeight;
            const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [width, height] });

            for (let i = 0; i < slides.length; i++) {
                setCurrentSlide(i);
                await new Promise(resolve => setTimeout(resolve, 200));
                const canvas = await captureSlide();
                const imgData = canvas.toDataURL('image/png');
                if (i > 0) pdf.addPage([width, height], 'landscape');
                pdf.addImage(imgData, 'PNG', 0, 0, width, height);
            }
            pdf.save(`presentation.pdf`);
        }
    } catch (err) {
        console.error("Failed to export:", err);
    } finally {
        setExportState('idle');
        setCurrentSlide(originalSlide);
    }
  };
  
  const ViewMode = () => (
    <>
      <div ref={slideContentRef} className={`bg-white dark:bg-slate-900 w-full h-full flex-grow flex flex-col md:flex-row gap-8 items-start overflow-y-auto p-6 md:p-8 ${animationsEnabled ? 'transition-all duration-300 ease-in-out' : ''} ${animationClasses}`}>
        <div className={`w-full ${slide.mermaidCode ? 'md:w-1/2' : 'md:w-full'} h-full flex flex-col`}>
          <h2 className="text-2xl md:text-3xl font-bold text-sky-600 dark:text-sky-400 mb-4 flex-shrink-0">{slide.title}</h2>
          <ul className="space-y-2 text-slate-700 dark:text-slate-300 text-base md:text-lg list-disc list-inside flex-grow overflow-y-auto pr-4">
            {slide.content.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ul>
        </div>
        {slide.mermaidCode && (
          <div className="w-full md:w-1/2 h-full flex items-center justify-center p-4">
            <MermaidDiagram code={slide.mermaidCode} id={`mermaid-diagram-${currentSlide}`} />
          </div>
        )}
      </div>
      <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-4">
          <button onClick={onPrev} disabled={currentSlide === 0} className="px-4 py-2 bg-slate-300/50 dark:bg-slate-700/50 rounded-lg hover:bg-slate-400/50 dark:hover:bg-slate-600/50 transition disabled:opacity-50 disabled:cursor-not-allowed">Prev</button>
          <span className="text-slate-500 dark:text-slate-400">{currentSlide + 1} / {slides.length}</span>
          <button onClick={onNext} disabled={currentSlide === slides.length - 1} className="px-4 py-2 bg-slate-300/50 dark:bg-slate-700/50 rounded-lg hover:bg-slate-400/50 dark:hover:bg-slate-600/50 transition disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
        </div>
        <div className="flex items-center gap-4">
            <div className="relative">
                <button
                    onClick={() => setShowExportMenu(prev => !prev)}
                    disabled={exportState !== 'idle'}
                    className="bg-emerald-600 dark:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-lg hover:bg-emerald-500 dark:hover:bg-emerald-600 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors w-36 text-center"
                >
                    {exportState === 'idle' ? 'Export' : 'Exporting...'}
                </button>
                {showExportMenu && exportState === 'idle' && (
                    <div className="absolute bottom-full right-0 mb-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-20">
                        <ul className="p-1 text-sm text-slate-700 dark:text-slate-300">
                            <li className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md cursor-pointer" onClick={() => handleExport('current-png')}>Current Slide (PNG)</li>
                            <li className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md cursor-pointer" onClick={() => handleExport('all-png')}>All Slides (PNG)</li>
                            <li className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md cursor-pointer" onClick={() => handleExport('pdf')}>Presentation (PDF)</li>
                        </ul>
                    </div>
                )}
            </div>
            <button onClick={handleEdit} className="bg-slate-500 dark:bg-slate-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-slate-400 dark:hover:bg-slate-500 transition-colors">Edit</button>
            <button onClick={() => onRegenerateSlide(slide)} disabled={isRegenerating} className="bg-sky-600 dark:bg-sky-700 text-white font-semibold px-4 py-2 rounded-lg hover:bg-sky-500 dark:hover:bg-sky-600 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors">
                {isRegenerating ? 'Regenerating...' : 'Regenerate Slide'}
            </button>
        </div>
      </div>
    </>
  );
  
  const EditMode = () => (
    <>
      {editedSlide && (
        <div className={`flex-grow flex flex-col gap-4 h-[calc(100%-80px)] overflow-y-auto pr-2 ${animationsEnabled ? 'transition-all duration-300 ease-in-out' : ''} ${animationClasses}`}>
          <div className="flex flex-col gap-2">
            <label htmlFor="title" className="font-semibold text-sky-600 dark:text-sky-400">Title</label>
            <input id="title" type="text" value={editedSlide.title} onChange={(e) => handleFieldChange('title', e.target.value)} className="w-full p-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none transition"/>
          </div>
          <div className="flex flex-col gap-2">
            <label className="font-semibold text-sky-600 dark:text-sky-400">Content</label>
            {editedSlide.content.map((point, i) => (
                <div key={i} className="flex items-center gap-2">
                    <textarea value={point} onChange={(e) => handleContentChange(i, e.target.value)} className="w-full p-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none transition resize-none" rows={2}></textarea>
                    <button onClick={() => handleRemoveBullet(i)} className="p-2 bg-red-200 text-red-800 dark:bg-red-800/50 dark:text-red-300 rounded-lg hover:bg-red-300 dark:hover:bg-red-700/50">&times;</button>
                </div>
            ))}
            <button onClick={handleAddBullet} className="mt-2 text-sm px-3 py-1 bg-slate-300/50 dark:bg-slate-700/50 rounded-lg hover:bg-slate-400/50 dark:hover:bg-slate-600/50 self-start">Add Bullet Point</button>
          </div>
           <div className="flex flex-col gap-2">
            <label htmlFor="mermaid" className="font-semibold text-sky-600 dark:text-sky-400">Mermaid Code (optional)</label>
            <textarea id="mermaid" value={editedSlide.mermaidCode || ''} onChange={(e) => handleFieldChange('mermaidCode', e.target.value)} className="w-full p-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none transition font-mono text-sm" rows={6}></textarea>
          </div>
        </div>
      )}
      <div className="absolute bottom-6 right-6 flex items-center gap-4 z-10">
        <button onClick={handleCancel} className="px-4 py-2 bg-slate-300/50 dark:bg-slate-700/50 rounded-lg hover:bg-slate-400/50 dark:hover:bg-slate-600/50 transition">Cancel</button>
        <button onClick={handleSave} className="px-4 py-2 bg-sky-600 font-semibold rounded-lg hover:bg-sky-500 transition text-white">Save Changes</button>
      </div>
    </>
  );

  return (
    <div className="w-full max-w-4xl aspect-video bg-white dark:bg-slate-900 rounded-2xl shadow-2xl flex flex-col relative overflow-hidden">
        {isEditing ? <div className="p-6 md:p-8 w-full h-full flex flex-col"><EditMode /></div> : <ViewMode />}
    </div>
  );
};