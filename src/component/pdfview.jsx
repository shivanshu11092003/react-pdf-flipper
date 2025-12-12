import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, BookOpen, Upload, ZoomIn, ZoomOut, FileText, Loader, X, Maximize2, Minimize2, Book, FileUp } from 'lucide-react';

export default function PDFFlipBook() {
  const [currentSpread, setCurrentSpread] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipProgress, setFlipProgress] = useState(0);
  const [flipDirection, setFlipDirection] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pages, setPages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pdfLoaded, setPdfLoaded] = useState(false);
  const [fileName, setFileName] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState('double');
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [touchStart, setTouchStart] = useState(null);
  
  const fileInputRef = useRef(null);
  const containerRef = useRef(null);

  const isMobile = dimensions.width < 768;
  const isTablet = dimensions.width >= 768 && dimensions.width < 1024;

  useEffect(() => {
    if (isMobile) setViewMode('single');
    else if (!isMobile && viewMode === 'single' && !pdfLoaded) setViewMode('double');
  }, [isMobile]);

  useEffect(() => {
    const updateDimensions = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await containerRef.current?.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const getPageDimensions = useCallback(() => {
    const headerHeight = isMobile ? 60 : 70;
    const controlsHeight = isMobile ? 70 : 90;
    const padding = isMobile ? 16 : 40;
    
    const availableHeight = dimensions.height - headerHeight - controlsHeight - padding * 2;
    const availableWidth = dimensions.width - padding * 2;
    
    const aspectRatio = 0.707;
    let pageWidth, pageHeight;
    
    if (viewMode === 'single') {
      pageHeight = Math.min(availableHeight * 0.95, 700);
      pageWidth = pageHeight * aspectRatio;
      if (pageWidth > availableWidth * 0.95) {
        pageWidth = availableWidth * 0.95;
        pageHeight = pageWidth / aspectRatio;
      }
    } else {
      pageHeight = Math.min(availableHeight * 0.92, 600);
      pageWidth = pageHeight * aspectRatio;
      const totalWidth = pageWidth * 2 + 14;
      if (totalWidth > availableWidth * 0.95) {
        pageWidth = (availableWidth * 0.95 - 14) / 2;
        pageHeight = pageWidth / aspectRatio;
      }
    }
    
    return { width: Math.max(150, Math.floor(pageWidth)), height: Math.max(200, Math.floor(pageHeight)) };
  }, [dimensions, viewMode, isMobile]);

  const pageDimensions = getPageDimensions();

  const demoPages = [
    { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', title: 'Welcome', subtitle: 'PDF Flipbook', content: 'Upload a PDF or flip through demo pages' },
    { bg: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', title: 'Chapter 1', subtitle: 'Getting Started', content: 'Tap or click to upload your PDF document' },
    { bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', title: 'Chapter 2', subtitle: 'Navigation', content: 'Swipe, use arrows, or keyboard to flip pages' },
    { bg: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', title: 'Chapter 3', subtitle: 'Responsive', content: 'Adapts perfectly to any screen size' },
    { bg: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', title: 'Chapter 4', subtitle: 'Mobile Ready', content: 'Touch-optimized for smartphones and tablets' },
    { bg: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)', title: 'Chapter 5', subtitle: 'Features', content: 'Zoom, fullscreen, single/double page view' },
    { bg: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)', title: 'Chapter 6', subtitle: 'Performance', content: 'Smooth 60fps animations on all devices' },
    { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', title: 'The End', subtitle: 'Get Started!', content: 'Upload your PDF now' },
  ];

  const activePages = pdfLoaded ? pages : demoPages;
  const pagesPerSpread = viewMode === 'single' ? 1 : 2;
  const totalSpreads = Math.ceil(activePages.length / pagesPerSpread);

  // Load PDF.js
  useEffect(() => {
    if (!window.pdfjsLib) {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.async = true;
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      };
      document.body.appendChild(script);
    }
  }, []);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setIsLoading(true);
      setFileName(file.name);
      const url = URL.createObjectURL(file);
      await loadPDF(url);
    }
  };

  const loadPDF = async (url) => {
    if (!window.pdfjsLib) {
      setTimeout(() => loadPDF(url), 100);
      return;
    }
    try {
      const pdf = await window.pdfjsLib.getDocument(url).promise;
      const pagePromises = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        pagePromises.push(renderPage(pdf, i));
      }
      const renderedPages = await Promise.all(pagePromises);
      setPages(renderedPages);
      setPdfLoaded(true);
      setCurrentSpread(0);
    } catch (error) {
      console.error('PDF load error:', error);
      alert('Error loading PDF. Please try another file.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderPage = async (pdf, pageNum) => {
    const page = await pdf.getPage(pageNum);
    const scale = Math.min(2.5, 1600 / page.getViewport({ scale: 1 }).width);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    await page.render({ canvasContext: context, viewport }).promise;
    return { type: 'pdf', image: canvas.toDataURL('image/jpeg', 0.92), pageNum };
  };

  const flipNext = useCallback(() => {
    if (currentSpread < totalSpreads - 1 && !isFlipping) {
      setIsFlipping(true);
      setFlipDirection('next');
      setFlipProgress(0);
      let progress = 0;
      const animate = () => {
        progress += 0.035;
        setFlipProgress(Math.min(progress, 1));
        if (progress < 1) requestAnimationFrame(animate);
        else {
          setCurrentSpread(prev => prev + 1);
          setIsFlipping(false);
          setFlipDirection(null);
          setFlipProgress(0);
        }
      };
      requestAnimationFrame(animate);
    }
  }, [currentSpread, totalSpreads, isFlipping]);

  const flipPrev = useCallback(() => {
    if (currentSpread > 0 && !isFlipping) {
      setIsFlipping(true);
      setFlipDirection('prev');
      setFlipProgress(0);
      let progress = 0;
      const animate = () => {
        progress += 0.035;
        setFlipProgress(Math.min(progress, 1));
        if (progress < 1) requestAnimationFrame(animate);
        else {
          setCurrentSpread(prev => prev - 1);
          setIsFlipping(false);
          setFlipDirection(null);
          setFlipProgress(0);
        }
      };
      requestAnimationFrame(animate);
    }
  }, [currentSpread, isFlipping]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') flipNext();
      if (e.key === 'ArrowLeft') flipPrev();
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flipNext, flipPrev]);

  const handleTouchStart = (e) => {
    if (!isFlipping) setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    if (touchStart === null || isFlipping) return;
    const diff = touchStart - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) flipNext();
      else flipPrev();
    }
    setTouchStart(null);
  };

  const handleMouseDown = (e) => {
    if (!isFlipping && !isMobile) {
      setIsDragging(true);
      setDragStartX(e.clientX);
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging && !isFlipping) {
      const diff = dragStartX - e.clientX;
      if (Math.abs(diff) > 80) {
        setIsDragging(false);
        if (diff > 0) flipNext();
        else flipPrev();
      }
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  const getFlipAngle = () => (1 - Math.pow(1 - flipProgress, 3)) * 180;

  const leftPageIndex = viewMode === 'single' ? currentSpread : currentSpread * 2;
  const rightPageIndex = currentSpread * 2 + 1;

  const getFlippingPages = () => {
    if (viewMode === 'single') {
      return flipDirection === 'next'
        ? { front: activePages[currentSpread], back: activePages[currentSpread + 1] }
        : { front: activePages[currentSpread - 1], back: activePages[currentSpread] };
    }
    return flipDirection === 'next'
      ? { front: activePages[rightPageIndex], back: activePages[rightPageIndex + 1] || activePages[rightPageIndex] }
      : { front: activePages[leftPageIndex - 1] || activePages[leftPageIndex], back: activePages[leftPageIndex] };
  };

  const resetPdf = () => {
    setPdfLoaded(false);
    setPages([]);
    setFileName('');
    setCurrentSpread(0);
    setZoom(1);
  };

  const PageContent = ({ page, pageNum, isLeft, width, height }) => {
    if (!page) return <div style={{ width, height, background: '#fdfcf8' }} />;
    
    const fontSize = Math.max(12, Math.min(24, width / 14));
    
    if (page.type === 'pdf') {
      return (
        <div style={{ width, height, background: '#fff', position: 'relative', overflow: 'hidden' }}>
          <img src={page.image} alt={`Page ${page.pageNum}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} draggable={false} />
          <div style={{
            position: 'absolute', bottom: 6, [isLeft ? 'left' : 'right']: 10,
            fontSize: Math.max(10, fontSize * 0.5), color: '#888',
            background: 'rgba(255,255,255,0.9)', padding: '2px 6px', borderRadius: 3
          }}>{page.pageNum}</div>
        </div>
      );
    }
    
    return (
      <div style={{
        width, height, background: page.bg,
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        padding: '8%', position: 'relative', color: '#fff', textShadow: '0 2px 8px rgba(0,0,0,0.3)'
      }}>
        <h2 style={{ fontSize: fontSize * 1.4, fontWeight: 700, marginBottom: '0.3em', textAlign: 'center' }}>{page.title}</h2>
        <h3 style={{ fontSize: fontSize * 0.9, fontWeight: 400, opacity: 0.9, marginBottom: '1em', textAlign: 'center' }}>{page.subtitle}</h3>
        <p style={{ fontSize: fontSize * 0.75, textAlign: 'center', maxWidth: '90%', lineHeight: 1.5, opacity: 0.85 }}>{page.content}</p>
        <div style={{ position: 'absolute', bottom: '4%', [isLeft ? 'left' : 'right']: '5%', fontSize: fontSize * 0.6, opacity: 0.6 }}>{pageNum}</div>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: '100vw', height: '100vh', overflow: 'hidden',
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
        display: 'flex', flexDirection: 'column',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        userSelect: 'none', touchAction: 'pan-y'
      }}
    >
      <header style={{
        height: isMobile ? 56 : 64, padding: isMobile ? '0 12px' : '0 24px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: 'rgba(0,0,0,0.2)', backdropFilter: 'blur(10px)', flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 12 }}>
          <BookOpen size={isMobile ? 24 : 28} color="#e94560" />
          <h1 style={{ fontSize: isMobile ? '1rem' : '1.25rem', color: '#f1f1f1', margin: 0, fontWeight: 700 }}>
            {isMobile ? 'Flipbook' : 'PDF Flipbook'}
          </h1>
          {pdfLoaded && !isMobile && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6, marginLeft: 12,
              background: 'rgba(255,255,255,0.1)', padding: '4px 10px', borderRadius: 6
            }}>
              <FileText size={14} color="#e94560" />
              <span style={{ color: '#ccc', fontSize: '0.8rem', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {fileName}
              </span>
              <button onClick={resetPdf} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex' }}>
                <X size={14} color="#999" />
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: isMobile ? 6 : 10, alignItems: 'center' }}>
          {pdfLoaded && (
            <>
              <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} style={iconBtnStyle(isMobile)}>
                <ZoomOut size={isMobile ? 16 : 18} color="#f1f1f1" />
              </button>
              <span style={{ color: '#f1f1f1', fontSize: isMobile ? '0.7rem' : '0.8rem', minWidth: 38, textAlign: 'center' }}>
                {Math.round(zoom * 100)}%
              </span>
              <button onClick={() => setZoom(z => Math.min(2, z + 0.1))} style={iconBtnStyle(isMobile)}>
                <ZoomIn size={isMobile ? 16 : 18} color="#f1f1f1" />
              </button>
              {!isMobile && (
                <button onClick={() => setViewMode(v => v === 'single' ? 'double' : 'single')} style={iconBtnStyle(isMobile)} title="Toggle view mode">
                  <Book size={18} color="#f1f1f1" />
                </button>
              )}
            </>
          )}
          
          {!isMobile && (
            <button onClick={toggleFullscreen} style={iconBtnStyle(isMobile)} title="Fullscreen">
              {isFullscreen ? <Minimize2 size={18} color="#f1f1f1" /> : <Maximize2 size={18} color="#f1f1f1" />}
            </button>
          )}
          
          <button onClick={() => fileInputRef.current?.click()} style={uploadBtnStyle(isMobile)}>
            {isMobile ? <FileUp size={16} /> : <><Upload size={16} /> Upload</>}
          </button>
          <input ref={fileInputRef} type="file" accept="application/pdf" onChange={handleFileUpload} style={{ display: 'none' }} />
        </div>
      </header>

      {isLoading && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16
        }}>
          <div style={{ animation: 'spin 1s linear infinite' }}>
            <Loader size={40} color="#e94560" />
          </div>
          <span style={{ color: '#f1f1f1', fontSize: '1.1rem' }}>Loading PDF...</span>
        </div>
      )}

      <main
        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: isMobile ? 8 : 20, overflow: 'hidden' }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div style={{ perspective: isMobile ? 1500 : 2500, perspectiveOrigin: '50% 50%' }}>
          <div style={{
            display: 'flex', position: 'relative', transformStyle: 'preserve-3d',
            transform: `rotateX(${isMobile ? 2 : 5}deg) scale(${zoom})`, transition: 'transform 0.2s ease',
            cursor: isDragging ? 'grabbing' : 'grab'
          }}>
            {viewMode === 'single' ? (
              <div style={{
                width: pageDimensions.width, height: pageDimensions.height,
                position: 'relative', transformStyle: 'preserve-3d',
                borderRadius: 6, overflow: 'hidden',
                boxShadow: '0 15px 40px rgba(0,0,0,0.5)', background: '#fdfcf8'
              }}>
                <PageContent page={activePages[currentSpread]} pageNum={currentSpread + 1} isLeft={true} width={pageDimensions.width} height={pageDimensions.height} />
                
                {isFlipping && (
                  <div style={{
                    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                    transformStyle: 'preserve-3d',
                    transformOrigin: flipDirection === 'next' ? 'left center' : 'right center',
                    transform: `rotateY(${flipDirection === 'next' ? -getFlipAngle() : getFlipAngle()}deg)`,
                    zIndex: 100
                  }}>
                    <div style={{ position: 'absolute', width: '100%', height: '100%', backfaceVisibility: 'hidden', background: '#fdfcf8', borderRadius: 6, overflow: 'hidden',
                      boxShadow: `0 10px ${20 + flipProgress * 20}px rgba(0,0,0,${0.3 + flipProgress * 0.2})` }}>
                      <PageContent page={getFlippingPages().front} pageNum={flipDirection === 'next' ? currentSpread + 1 : currentSpread} isLeft={true} width={pageDimensions.width} height={pageDimensions.height} />
                      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${flipDirection === 'next' ? 'to left' : 'to right'}, rgba(0,0,0,${flipProgress * 0.3}), transparent 50%)` }} />
                    </div>
                    <div style={{ position: 'absolute', width: '100%', height: '100%', backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', background: '#fdfcf8', borderRadius: 6, overflow: 'hidden',
                      boxShadow: `0 10px ${20 + flipProgress * 20}px rgba(0,0,0,${0.3 + flipProgress * 0.2})` }}>
                      <PageContent page={getFlippingPages().back} pageNum={flipDirection === 'next' ? currentSpread + 2 : currentSpread - 1} isLeft={false} width={pageDimensions.width} height={pageDimensions.height} />
                      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${flipDirection === 'next' ? 'to right' : 'to left'}, rgba(0,0,0,${(1-flipProgress) * 0.3}), transparent 50%)` }} />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div style={{
                  width: pageDimensions.width, height: pageDimensions.height,
                  borderRadius: '6px 0 0 6px', overflow: 'hidden',
                  boxShadow: '-8px 10px 30px rgba(0,0,0,0.4)', background: '#fdfcf8'
                }}>
                  <PageContent page={activePages[leftPageIndex]} pageNum={leftPageIndex + 1} isLeft={true} width={pageDimensions.width} height={pageDimensions.height} />
                  <div style={{ position: 'absolute', top: 0, right: 0, width: 20, height: '100%', background: 'linear-gradient(to right, transparent, rgba(0,0,0,0.12))', pointerEvents: 'none' }} />
                </div>

                <div style={{
                  width: isMobile ? 8 : 14, height: pageDimensions.height,
                  background: 'linear-gradient(to right, #252525, #1a1a1a, #252525)',
                  boxShadow: 'inset 0 0 8px rgba(0,0,0,0.8)', position: 'relative', zIndex: 50
                }}>
                  <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: 1, height: '100%', background: 'rgba(255,255,255,0.08)' }} />
                </div>

                <div style={{
                  width: pageDimensions.width, height: pageDimensions.height,
                  borderRadius: '0 6px 6px 0', overflow: 'hidden',
                  boxShadow: '8px 10px 30px rgba(0,0,0,0.4)', background: '#fdfcf8'
                }}>
                  {rightPageIndex < activePages.length && (
                    <PageContent page={activePages[rightPageIndex]} pageNum={rightPageIndex + 1} isLeft={false} width={pageDimensions.width} height={pageDimensions.height} />
                  )}
                  <div style={{ position: 'absolute', top: 0, left: 0, width: 20, height: '100%', background: 'linear-gradient(to left, transparent, rgba(0,0,0,0.12))', pointerEvents: 'none' }} />
                </div>

                {isFlipping && flipDirection === 'next' && (
                  <div style={{
                    position: 'absolute', top: 0, left: pageDimensions.width + (isMobile ? 8 : 14),
                    width: pageDimensions.width, height: pageDimensions.height,
                    transformStyle: 'preserve-3d', transformOrigin: 'left center',
                    transform: `rotateY(-${getFlipAngle()}deg)`, zIndex: 100
                  }}>
                    <div style={{ position: 'absolute', width: '100%', height: '100%', backfaceVisibility: 'hidden', borderRadius: '0 6px 6px 0', overflow: 'hidden',
                      boxShadow: `${-15 + flipProgress * 30}px 10px ${15 + flipProgress * 15}px rgba(0,0,0,${0.25 + flipProgress * 0.25})` }}>
                      <PageContent page={getFlippingPages().front} pageNum={rightPageIndex + 1} isLeft={false} width={pageDimensions.width} height={pageDimensions.height} />
                      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to left, rgba(0,0,0,${flipProgress * 0.35}), transparent 60%)` }} />
                    </div>
                    <div style={{ position: 'absolute', width: '100%', height: '100%', backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', borderRadius: '6px 0 0 6px', overflow: 'hidden',
                      boxShadow: `${15 - flipProgress * 30}px 10px ${15 + flipProgress * 15}px rgba(0,0,0,${0.25 + flipProgress * 0.25})` }}>
                      <PageContent page={getFlippingPages().back} pageNum={rightPageIndex + 2} isLeft={true} width={pageDimensions.width} height={pageDimensions.height} />
                      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to right, rgba(0,0,0,${(1-flipProgress) * 0.35}), transparent 60%)` }} />
                    </div>
                  </div>
                )}

                {isFlipping && flipDirection === 'prev' && (
                  <div style={{
                    position: 'absolute', top: 0, left: 0,
                    width: pageDimensions.width, height: pageDimensions.height,
                    transformStyle: 'preserve-3d', transformOrigin: 'right center',
                    transform: `rotateY(${getFlipAngle()}deg)`, zIndex: 100
                  }}>
                    <div style={{ position: 'absolute', width: '100%', height: '100%', backfaceVisibility: 'hidden', borderRadius: '6px 0 0 6px', overflow: 'hidden',
                      boxShadow: `${15 - flipProgress * 30}px 10px ${15 + flipProgress * 15}px rgba(0,0,0,${0.25 + flipProgress * 0.25})` }}>
                      <PageContent page={getFlippingPages().back} pageNum={leftPageIndex} isLeft={true} width={pageDimensions.width} height={pageDimensions.height} />
                      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to right, rgba(0,0,0,${flipProgress * 0.35}), transparent 60%)` }} />
                    </div>
                    <div style={{ position: 'absolute', width: '100%', height: '100%', backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', borderRadius: '0 6px 6px 0', overflow: 'hidden',
                      boxShadow: `${-15 + flipProgress * 30}px 10px ${15 + flipProgress * 15}px rgba(0,0,0,${0.25 + flipProgress * 0.25})` }}>
                      <PageContent page={getFlippingPages().front} pageNum={leftPageIndex - 1} isLeft={false} width={pageDimensions.width} height={pageDimensions.height} />
                      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(to left, rgba(0,0,0,${(1-flipProgress) * 0.35}), transparent 60%)` }} />
                    </div>
                  </div>
                )}
              </>
            )}

            <div style={{
              position: 'absolute', bottom: -20, left: '50%', transform: 'translateX(-50%)',
              width: '90%', height: 20,
              background: 'radial-gradient(ellipse, rgba(0,0,0,0.4) 0%, transparent 70%)',
              filter: 'blur(8px)', zIndex: -1
            }} />
          </div>
        </div>
      </main>

      <footer style={{
        height: isMobile ? 64 : 80, padding: isMobile ? '8px 12px' : '12px 24px',
        display: 'flex', justifyContent: 'center', alignItems: 'center', gap: isMobile ? 16 : 32,
        background: 'rgba(0,0,0,0.2)', backdropFilter: 'blur(10px)', flexShrink: 0
      }}>
        <button onClick={flipPrev} disabled={currentSpread === 0 || isFlipping} style={navBtnStyle(currentSpread === 0 || isFlipping, isMobile)}>
          <ChevronLeft size={isMobile ? 20 : 24} />
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: isMobile ? 80 : 120 }}>
          <span style={{ color: '#f1f1f1', fontSize: isMobile ? '0.85rem' : '1rem', fontWeight: 600 }}>
            {viewMode === 'single' 
              ? `${currentSpread + 1} / ${activePages.length}`
              : `${leftPageIndex + 1}-${Math.min(rightPageIndex + 1, activePages.length)} / ${activePages.length}`
            }
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            {Array.from({ length: Math.min(totalSpreads, isMobile ? 5 : 8) }).map((_, i) => {
              const idx = totalSpreads <= (isMobile ? 5 : 8) ? i : Math.round(i * (totalSpreads - 1) / ((isMobile ? 5 : 8) - 1));
              return (
                <div key={i} onClick={() => !isFlipping && setCurrentSpread(idx)} style={{
                  width: isMobile ? 6 : 8, height: isMobile ? 6 : 8, borderRadius: '50%',
                  background: idx === currentSpread ? '#e94560' : 'rgba(255,255,255,0.3)',
                  cursor: 'pointer', transition: 'all 0.2s'
                }} />
              );
            })}
          </div>
        </div>

        <button onClick={flipNext} disabled={currentSpread >= totalSpreads - 1 || isFlipping} style={navBtnStyle(currentSpread >= totalSpreads - 1 || isFlipping, isMobile)}>
          <ChevronRight size={isMobile ? 20 : 24} />
        </button>
      </footer>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root { width: 100%; height: 100%; overflow: hidden; }
      `}</style>
    </div>
  );
}

const iconBtnStyle = (mobile) => ({
  padding: mobile ? 6 : 8, background: 'rgba(255,255,255,0.1)',
  border: '1px solid rgba(255,255,255,0.15)', borderRadius: 6,
  cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.2s'
});

const uploadBtnStyle = (mobile) => ({
  padding: mobile ? '6px 12px' : '8px 16px', background: '#e94560', color: 'white',
  border: 'none', borderRadius: 8, cursor: 'pointer',
  display: 'flex', alignItems: 'center', gap: 6,
  fontSize: mobile ? '0.8rem' : '0.9rem', fontWeight: 600,
  boxShadow: '0 4px 12px rgba(233,69,96,0.3)', transition: 'all 0.2s'
});

const navBtnStyle = (disabled, mobile) => ({
  width: mobile ? 44 : 52, height: mobile ? 44 : 52, borderRadius: '50%',
  border: 'none', background: disabled ? 'rgba(255,255,255,0.1)' : '#e94560',
  color: 'white', cursor: disabled ? 'not-allowed' : 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  opacity: disabled ? 0.4 : 1, transition: 'all 0.2s',
  boxShadow: disabled ? 'none' : '0 4px 15px rgba(233,69,96,0.4)'
});