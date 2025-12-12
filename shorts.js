import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import { Play, ArrowBigUp, MessageCircle, Menu, X, Plus, Trash2, ExternalLink, Loader2, Filter, Video, RefreshCw, Repeat, ArrowDownCircle, Compass, Sparkles, Layers, Maximize, Minimize } from 'lucide-react';

// --- CONFIGURATION ---
const apiKey = ""; // Injected by runtime environment

// --- CONSTANTS ---

const INITIAL_SUBREDDITS = [
    'ActuallyHugeCumshots', 'ajapplegatensfw', 'Alannapowx', 'AlyxStar', 'AngelYoungs', 'AngieFaith_NSFW', 'AnnabelReddXXX',
    'AnnaClaireCloudsxx', 'AriettaAdamsXXX', 'ass', 'AssMasterpiece', 'asstastic',
    'BabesLoveDicks', 'Bailey_Brooke', 'BBClust', 'BDWC', 'bigasses', 'BigButts', 'BigButtsHub', 'blacked', 'blacktowhite', 'BlackWorldOrder', 'BlondePAWG', 'BlowjobGirls',
    'BlowjobMasters', 'Blowjobs', 'blowjobsandwich', 'booty', 'booty_queens', 'bouncefuck', 'Breeding_her', 'BreedingMaterial',
    'BreedMeDaddy', 'BubbleButts', 'busty', 'BustyBabesSex', 'butt',
    'CassieLenoirX', 'CentaurGirls', 'ClappingDemCheeks', 'Comatozze_2', 'curvy',
    'DaniDaniels', 'DaisyStone', 'Doggystyle_NSFW',
    'EllaKnox', 'EllieNovaX', 'Emily_Lynne', 'EmmaMagnoliaFans',
    'FAWGs', 'frombehindview', 
    'GiaOhMyXXX' , 'GiaPaige2', 'GirlsShapedLikeMewtwo', 'GirlsWithBangsFuck', 'GodPussy', 'GOONED', 'homegrowntits', 'hotcambabes', 
    'HarleyJade', 'HugeTitsndAss',
    'InterracialBbcSluts', 'interracialwild',
    'JadaStevens', 'JessieRogers', 'Jigglefucked', 'JulesJordan', 'JynxMaze',
    'kaliroses', 'karleegrey', 'KelseyKane', 'Kendra_Sunderland',
    'lanarhoades', 'LaneyGrey', 'LenaPaul', 'LesbianFantasy', 'Lesbian_gifs', 'lesbianOral', 'lesbians',
    'LilyPhillipsNSFW', 'LipsThatGrip', 'love4ass', 'lucylotus', 
    'MadisonMorganNSFW', 'MandyMuse', 'MassagePorn', 'MassageSexPorn', 'MiaMalkova', 'MiaMelanoPornX', 'milf', 'milfcumsluts', 'MILFs', 'MilfBody', 'MilfPawg', 'monsterdicks', 'MyPervyFamilyDaily', 
    'OiledAss', 'OnlyFansAsstastic',
    'paag', 'pawg', 'PawgRiding', 'PAWGtastic', 'PerfectTits', 'Phatasswhitegirls', 'phatassvideo', 'pronepawgs', 'Pussy_From_Behind', 
    'QueenofSpades', 'quiver', 
    'Riley_Reign_X', 
    'Sextrophies', 'SheFucksHim', 'showergirls', 'simps', 'SlimThick', 'smalltitsbigass', 'SpitRoasted', 'Stacked', 'StreamGirls', 'SummerHart',
    'thatBounce', 'thick', 'thiccerthanyouthought', 'ThickThighs', 'thickredheads', 'ThickSloppyCreamy', 'thickwhitegirls',
    'tits', 'TittyDrop', 'TooBig', 'TouchMyWifeVids', 'TruePAWG', 'twerking',
    'valentinanappi', 'VioletMyers', 'viviantaylorNSFW',
    'WhiteGirl_Sucking_BBC', 'whooties', 'WillowRyderX'
];

// Updated Discovery Pool
const INITIAL_DISCOVERY = [
  'Voluptuous', 'RealGirls', 'GoneWildCurvy', 'BiggerThanYouThought', 'Amateur', 
  'HighResNSFW', 'nsfw_gifs', 'girlsinyogapants', 'gonewild', 'chubby'
];

// Subreddits to explicitly exclude from all feeds
const BLACKLISTED_SUBREDDITS = [
  'FitNakedGirls'
];

const SORT_OPTIONS = [
  { id: 'best', label: 'Best', params: 'hot.json?limit=500' },
  { id: 'hot', label: 'Hot', params: 'hot.json?limit=500' },
  { id: 'top-week', label: 'Top Week', params: 'top.json?t=week&limit=500' },
  { id: 'top-month', label: 'Top Month', params: 'top.json?t=month&limit=500' },
  { id: 'top-year', label: 'Top Year', params: 'top.json?t=year&limit=500' },
  { id: 'top-all', label: 'Top All Time', params: 'top.json?t=all&limit=500' },
];

// --- HELPERS ---

// Use Gemini to find related subreddits dynamically
const fetchDynamicDiscovery = async (baseSubs) => {
  try {
    const seeds = baseSubs.sort(() => 0.5 - Math.random()).slice(0, 5);
    const safeSeeds = seeds.filter(s => !BLACKLISTED_SUBREDDITS.includes(s));
    
    const prompt = `Analyze these subreddits: ${safeSeeds.join(', ')}. 
    Return a JSON array of 10 DIFFERENT but similar NSFW subreddits that feature similar content (curvy women, amateur, gifs, pawg). 
    Do not include anime, hentai, or petite categories.
    Output ONLY the JSON array of strings. No markdown.`;
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });
    
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (text) {
        const cleaned = text.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        
        if (Array.isArray(parsed)) {
             const knownSubs = new Set(baseSubs.map(s => s.toLowerCase()));
             const blacklisted = new Set(BLACKLISTED_SUBREDDITS.map(s => s.toLowerCase()));
             
             return parsed.filter(sub => 
                 !knownSubs.has(sub.toLowerCase()) && 
                 !blacklisted.has(sub.toLowerCase())
             );
        }
    }
    return INITIAL_DISCOVERY;
  } catch (e) {
    return INITIAL_DISCOVERY;
  }
};

const fetchRedditContent = async (subreddit, sortParams, videoOnly, isDiscovered, seenIds) => {
  if (BLACKLISTED_SUBREDDITS.some(b => b.toLowerCase() === subreddit.toLowerCase())) {
      return null;
  }

  try {
    const response = await fetch(`https://www.reddit.com/r/${subreddit}/${sortParams}`);
    if (!response.ok) throw new Error("Reddit fetch failed");
    
    const data = await response.json();
    const posts = data?.data?.children;
    if (!posts || posts.length === 0) return null;

    const validPosts = posts.filter((p) => {
        const d = p.data;
        if (seenIds.has(d.name)) return false;

        const url = d.url_overridden_by_dest || d.url;
        if (!url) return false;
        const isVideo = d.is_video || url.match(/\.(mp4|gifv|webm)$/i) || d.domain === 'v.redd.it' || d.domain === 'redgifs.com';
        if (videoOnly && !isVideo) return false;
        const isImage = url.match(/\.(jpg|jpeg|png|gif)$/i);
        return isImage || isVideo;
    });

    if (validPosts.length > 0) {
        const post = validPosts[Math.floor(Math.random() * validPosts.length)].data;
        let mediaUrl = post.url_overridden_by_dest || post.url;
        let isVideo = false;

        if (post.is_video && post.media?.reddit_video?.fallback_url) {
            mediaUrl = post.media.reddit_video.fallback_url;
            isVideo = true;
        } else if (mediaUrl.endsWith('.gifv')) {
            mediaUrl = mediaUrl.replace('.gifv', '.mp4');
            isVideo = true;
        } else if (post.domain.includes('redgifs') || post.domain.includes('gfycat')) {
            if(post.preview?.reddit_video_preview?.fallback_url) {
                mediaUrl = post.preview.reddit_video_preview.fallback_url;
                isVideo = true;
            } else if (post.preview?.images?.[0]?.source?.url) {
                mediaUrl = post.preview.images[0].source.url.replace(/&amp;/g, '&');
                isVideo = false;
            }
        } else if (mediaUrl.endsWith('.mp4')) {
            isVideo = true;
        }

        if (videoOnly && !isVideo) return null;

        return {
            id: post.name,
            url: mediaUrl,
            title: post.title,
            subreddit: post.subreddit,
            author: post.author,
            score: post.score,
            comments: post.num_comments,
            isVideo: isVideo,
            permalink: `https://reddit.com${post.permalink}`,
            isDiscovered: isDiscovered
        };
    }
    return null;
  } catch (error) {
    return null;
  }
};

// --- VIDEO COMPONENT (MEMOIZED) ---

const VideoCard = memo(({ 
    item, 
    isActive, 
    isVisible,
    isAutoNext, 
    onNext, 
    isLast,
    index
}) => {
    const videoRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isInteracting, setIsInteracting] = useState(false);

    // Keyboard Controls for this specific card when active
    useEffect(() => {
        if (!isActive) return;

        const handleKeyDown = (e) => {
            if (e.key === 'ArrowLeft') {
                if (videoRef.current) videoRef.current.currentTime -= 5;
            } else if (e.key === 'ArrowRight') {
                if (videoRef.current) videoRef.current.currentTime += 5;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isActive]);

    // Image Timer Logic
    useEffect(() => {
        if (isActive && !item.isVideo && isAutoNext) {
            const timer = setTimeout(() => {
                onNext();
            }, 3000); // 3 Seconds
            return () => clearTimeout(timer);
        }
    }, [isActive, item.isVideo, isAutoNext, onNext]);

    // Autoplay Logic
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        if (isActive) {
            if (video.ended) video.currentTime = 0;
            video.muted = true;
            
            const playPromise = video.play();
            if (playPromise !== undefined) {
                playPromise
                    .then(() => setIsPlaying(true))
                    .catch(() => setIsPlaying(false));
            }
        } else {
            video.pause();
            setIsPlaying(false);
            video.currentTime = 0;
        }
    }, [isActive]); 

    const togglePlay = (e) => {
        e.stopPropagation();
        const video = videoRef.current;
        if (video) {
            if (isPlaying) {
                video.pause();
                setIsPlaying(false);
            } else {
                video.play();
                setIsPlaying(true);
            }
        }
    };

    const handleTimeUpdate = () => {
        if (videoRef.current && !isInteracting) {
            const current = videoRef.current.currentTime;
            const total = videoRef.current.duration;
            if (total > 0) setProgress((current / total) * 100);
        }
    };

    const handleSeek = (e) => {
        const val = parseFloat(e.target.value);
        setProgress(val);
        if (videoRef.current && videoRef.current.duration) {
            videoRef.current.currentTime = (val / 100) * videoRef.current.duration;
        }
    };

    const handleEnded = () => {
        if (isAutoNext && !isLast) {
            onNext();
        } else {
            if (videoRef.current) {
                videoRef.current.currentTime = 0;
                videoRef.current.play();
            }
        }
    };

    return (
        <div id={`card-${index}`} className="relative w-full h-full bg-zinc-900 flex items-center justify-center shrink-0 snap-start border-b border-white/5">
            {isVisible ? (
                <>
                    <div className="absolute inset-0" onClick={togglePlay}>
                        {item.isVideo ? (
                            <video 
                                ref={videoRef}
                                src={item.url} 
                                className="w-full h-full object-contain bg-black" 
                                playsInline
                                webkit-playsinline="true"
                                muted 
                                onTimeUpdate={handleTimeUpdate}
                                onEnded={handleEnded}
                                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                            />
                        ) : (
                            <img 
                                src={item.url} 
                                alt={item.title} 
                                className="w-full h-full object-contain bg-black" 
                            />
                        )}
                    </div>

                    {!isPlaying && item.isVideo && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none z-20">
                            <div className="bg-black/40 p-4 rounded-full backdrop-blur-sm pointer-events-auto" onClick={togglePlay}>
                                <Play size={48} className="text-white fill-white" />
                            </div>
                        </div>
                    )}
                    
                    <div className="absolute top-20 right-4 z-30 pointer-events-none">
                        {item.isDiscovered && (
                            <div className="bg-purple-600/90 text-white px-3 py-1.5 rounded-full text-[10px] font-bold flex items-center gap-1.5 backdrop-blur-md border border-white/10 shadow-lg animate-pulse">
                                <Compass size={12} fill="currentColor" /> Discovered
                            </div>
                        )}
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 p-4 pb-safe z-30 flex flex-col gap-3 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none">
                        
                        {item.isVideo && (
                            <div className="w-full flex items-center gap-2 pointer-events-auto group">
                                <input 
                                    type="range" 
                                    min="0" 
                                    max="100" 
                                    value={progress} 
                                    onChange={handleSeek}
                                    onMouseDown={() => setIsInteracting(true)}
                                    onMouseUp={() => setIsInteracting(false)}
                                    onTouchStart={() => setIsInteracting(true)}
                                    onTouchEnd={() => setIsInteracting(false)}
                                    className="w-full h-1 bg-white/30 rounded-lg appearance-none cursor-pointer accent-red-500 hover:h-2 transition-all"
                                />
                            </div>
                        )}

                        {!item.isVideo && isAutoNext && isActive && (
                             <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden">
                                 <div className="h-full bg-red-500 animate-progress-3s w-full origin-left" />
                             </div>
                        )}

                        <div className="pointer-events-none">
                            <div className="flex items-center gap-2 mb-1">
                                <div className="bg-orange-600 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white">r/</div>
                                <div className="flex flex-col">
                                    <span className="font-bold text-sm text-white drop-shadow-md flex items-center gap-1">{item.subreddit}</span>
                                    <span className="text-[10px] text-zinc-300 drop-shadow-md">u/{item.author}</span>
                                </div>
                            </div>
                            <h3 className="font-medium text-base text-white line-clamp-2 drop-shadow-md mb-2 text-balance">
                                {item.title}
                            </h3>
                        </div>
                        
                        <div className="flex items-center justify-between text-zinc-200 pointer-events-auto">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-1.5 text-sm font-medium">
                                    <ArrowBigUp size={20} />
                                    <span className="drop-shadow-md">{item.score > 1000 ? (item.score/1000).toFixed(1) + 'k' : item.score}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-sm font-medium">
                                    <MessageCircle size={20} />
                                    <span className="drop-shadow-md">{item.comments}</span>
                                </div>
                            </div>

                            <button 
                                onClick={(e) => { e.stopPropagation(); window.open(item.permalink, '_blank'); }}
                                className="p-2 bg-white/10 backdrop-blur-md rounded-full hover:bg-white/20 transition-colors"
                            >
                                <ExternalLink size={20} />
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="flex flex-col items-center justify-center text-zinc-600">
                     {/* Placeholder for offscreen items to save memory */}
                     <div className="w-12 h-12 rounded-full border-2 border-zinc-700 flex items-center justify-center mb-2">
                         <Loader2 className="animate-spin" />
                     </div>
                </div>
            )}
        </div>
    );
});

// --- MAIN COMPONENT ---

export default function Shorts() {
  const [feed, setFeed] = useState([]);
  const [seenIds, setSeenIds] = useState(new Set());
  
  const [subreddits, setSubreddits] = useState(
    INITIAL_SUBREDDITS.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
  );
  const [discoverySubs, setDiscoverySubs] = useState(INITIAL_DISCOVERY);
  const [enableDiscovery, setEnableDiscovery] = useState(false);
  const [viewDiscoveryOnly, setViewDiscoveryOnly] = useState(false);
  const [isRefreshingDiscovery, setIsRefreshingDiscovery] = useState(false);
  
  const [currentSortId, setCurrentSortId] = useState('best');
  const [videoOnly, setVideoOnly] = useState(true);
  const [selectedSubreddit, setSelectedSubreddit] = useState(null);
  
  const [isAutoNext, setIsAutoNext] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [newSubInput, setNewSubInput] = useState('');
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  
  const containerRef = useRef(null);
  const isFetching = useRef(false);

  const currentSortParams = SORT_OPTIONS.find(s => s.id === currentSortId)?.params || 'hot.json?limit=100';

  // Global Keyboard Navigation (Up/Down)
  useEffect(() => {
      const handleKeyDown = (e) => {
          if (e.key === 'ArrowUp') {
              e.preventDefault();
              handleScrollTo(Math.max(0, activeIndex - 1));
          } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              handleScrollTo(Math.min(feed.length - 1, activeIndex + 1));
          }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, feed.length]);

  const handleRefreshDiscovery = async () => {
      setIsRefreshingDiscovery(true);
      const newSubs = await fetchDynamicDiscovery(INITIAL_SUBREDDITS);
      setDiscoverySubs(newSubs);
      setIsRefreshingDiscovery(false);
  };

  const toggleDiscoveryOnly = () => {
      const newState = !viewDiscoveryOnly;
      setViewDiscoveryOnly(newState);
      if (newState) {
          setSelectedSubreddit(null);
          setEnableDiscovery(true); 
      }
      setFeed([]); 
      setSeenIds(new Set()); 
      setIsMenuOpen(false);
  };

  const toggleFullscreen = () => {
      if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(e => console.log(e));
          setIsFullscreen(true);
      } else {
          document.exitFullscreen().catch(e => console.log(e));
          setIsFullscreen(false);
      }
  };

  const addSubreddit = (e) => {
    if (e) e.preventDefault();
    if (!newSubInput.trim()) return;
    const cleanName = newSubInput.trim().replace('r/', '');
    
    if (BLACKLISTED_SUBREDDITS.some(b => b.toLowerCase() === cleanName.toLowerCase())) {
        alert("This subreddit is not available.");
        return;
    }

    if (!subreddits.includes(cleanName)) {
      setSubreddits(prev => [...prev, cleanName].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })));
    }
    setNewSubInput('');
  };

  const removeSubreddit = (sub, e) => {
    e.stopPropagation();
    setSubreddits(prev => prev.filter(s => s !== sub));
    if (selectedSubreddit === sub) {
      setSelectedSubreddit(null);
      setFeed([]);
      setSeenIds(new Set());
    }
  };

  const handleSortChange = (sortId) => {
      setCurrentSortId(sortId);
      setFeed([]); 
      setSeenIds(new Set());
      setIsMenuOpen(false);
  };

  const toggleVideoOnly = () => {
    setVideoOnly(prev => !prev);
    setFeed([]);
    setSeenIds(new Set());
  };

  const selectSubreddit = (sub) => {
    setSelectedSubreddit(sub);
    if (sub) setViewDiscoveryOnly(false); 
    setFeed([]);
    setSeenIds(new Set());
    setIsMenuOpen(false);
  };

  const loadNextItems = useCallback(async (count = 3) => {
    if (isFetching.current) return;
    isFetching.current = true;
    setIsLoadingMore(true);

    const newItems = [];
    let attempts = 0;
    const maxAttempts = 30; 
    const tempSeenIds = new Set(seenIds);

    while (newItems.length < count && attempts < maxAttempts) {
        let targetSub;
        let isDiscovered = false;

        if (viewDiscoveryOnly) {
             targetSub = discoverySubs[Math.floor(Math.random() * discoverySubs.length)];
             isDiscovered = true;
        } else if (selectedSubreddit) {
            targetSub = selectedSubreddit;
        } else {
            if (enableDiscovery && discoverySubs.length > 0 && Math.random() < 0.4) {
                targetSub = discoverySubs[Math.floor(Math.random() * discoverySubs.length)];
                isDiscovered = true;
            } else {
                targetSub = subreddits[Math.floor(Math.random() * subreddits.length)];
            }
        }

        const item = await fetchRedditContent(targetSub, currentSortParams, videoOnly, isDiscovered, tempSeenIds);
        
        if (item) {
            if (!feed.some(f => f.id === item.id) && !newItems.some(n => n.id === item.id)) {
                newItems.push(item);
                tempSeenIds.add(item.id); 
            }
        }
        attempts++;
    }
    
    if (newItems.length > 0) {
        setFeed(prev => [...prev, ...newItems]);
        setSeenIds(prev => {
            const next = new Set(prev);
            newItems.forEach(i => next.add(i.id));
            return next;
        });
    }
    
    isFetching.current = false;
    setIsLoadingMore(false);
  }, [subreddits, discoverySubs, enableDiscovery, viewDiscoveryOnly, currentSortParams, videoOnly, selectedSubreddit, feed, seenIds]);

  useEffect(() => {
    if (feed.length === 0) {
        loadNextItems(4);
    }
  }, [loadNextItems, feed.length]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
        const index = Math.round(container.scrollTop / container.clientHeight);
        if (index !== activeIndex) {
            setActiveIndex(index);
        }
        if (index >= feed.length - 3 && !isFetching.current) {
             loadNextItems(3);
        }
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, [feed.length, activeIndex, loadNextItems]);

  const handleScrollTo = (index) => {
      if (containerRef.current && index >= 0 && index < feed.length) {
          const nextTop = index * containerRef.current.clientHeight;
          containerRef.current.scrollTo({ top: nextTop, behavior: 'smooth' });
      } else if (index >= feed.length) {
          loadNextItems(1);
      }
  };

  const handleScrollNext = () => {
      handleScrollTo(activeIndex + 1);
  };

  return (
    <div className="fixed inset-0 h-[100dvh] w-full bg-black font-sans text-white overflow-hidden">
      
      {/* HEADER */}
      <div className="absolute top-0 left-0 right-0 z-50 p-4 pt-safe flex justify-between items-start pointer-events-none">
          <div className="bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 pointer-events-auto flex items-center gap-2 shadow-lg max-w-[60%]">
            <h1 className="font-bold text-sm tracking-tight flex items-center gap-1 truncate">
               {viewDiscoveryOnly ? (
                   <><Compass size={14} className="text-purple-400" /> Discovery</>
               ) : (
                   selectedSubreddit ? `r/${selectedSubreddit}` : 'Mix'
               )}
            </h1>
            <div className="h-3 w-px bg-white/20 mx-1"></div>
            <div className="flex items-center gap-1">
               <span className="text-[10px] font-medium text-zinc-300 bg-white/10 px-1.5 py-0.5 rounded uppercase tracking-wider whitespace-nowrap">
                  {SORT_OPTIONS.find(s => s.id === currentSortId)?.label}
               </span>
               {videoOnly && <Video size={12} className="text-blue-400" />}
            </div>
          </div>

          <div className="flex gap-2 pointer-events-auto">
              <button 
                onClick={() => setIsAutoNext(!isAutoNext)}
                className={`bg-black/40 backdrop-blur-md p-2 rounded-full border border-white/10 hover:bg-white/20 transition-colors shadow-lg ${isAutoNext ? 'text-blue-400' : 'text-zinc-400'}`}
                title={isAutoNext ? "Auto Next: ON" : "Auto Replay: ON"}
              >
                 {isAutoNext ? <ArrowDownCircle size={24} /> : <Repeat size={24} />}
              </button>
              
              <button 
                onClick={toggleFullscreen}
                className="hidden md:flex bg-black/40 backdrop-blur-md p-2 rounded-full border border-white/10 hover:bg-white/20 transition-colors shadow-lg"
                title="Toggle Fullscreen"
              >
                 {isFullscreen ? <Minimize size={24} /> : <Maximize size={24} />}
              </button>

              <button 
                onClick={() => setIsMenuOpen(true)}
                className="bg-black/40 backdrop-blur-md p-2 rounded-full border border-white/10 hover:bg-white/20 transition-colors shadow-lg"
              >
                 <Menu size={24} />
              </button>
          </div>
      </div>

      {/* MENU */}
      {isMenuOpen && (
        <div className="absolute inset-0 z-[60] bg-black/95 backdrop-blur-xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between p-4 pt-safe border-b border-white/10">
                <h2 className="text-xl font-bold">Settings</h2>
                <button onClick={() => setIsMenuOpen(false)} className="p-2 hover:bg-white/10 rounded-full"><X size={24} /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <div className="p-4 border-b border-white/10 space-y-4">
                    
                    {/* Discovery Controls */}
                    <div className="bg-white/5 p-4 rounded-xl border border-white/5 space-y-4">
                        <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2"><Compass size={12} /> Discovery Engine</h3>
                        
                        {/* Discovery Pool List */}
                        {enableDiscovery && (
                            <div className="flex flex-wrap gap-2 mb-2">
                                {discoverySubs.map(sub => (
                                    <span key={sub} className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-1 rounded-md border border-purple-500/20">
                                        {sub}
                                    </span>
                                ))}
                            </div>
                        )}

                        <div className="flex items-center justify-between">
                            <div className="flex flex-col">
                                <span className="font-medium text-sm">Enable Discovery</span>
                                <span className="text-[10px] text-zinc-500">Mix in suggestions</span>
                            </div>
                            <button onClick={() => setEnableDiscovery(!enableDiscovery)} className={`w-10 h-5 rounded-full relative transition-colors ${enableDiscovery ? 'bg-purple-600' : 'bg-zinc-700'}`}>
                                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-transform ${enableDiscovery ? 'left-6' : 'left-1'}`} />
                            </button>
                        </div>
                        {enableDiscovery && (
                            <div className="flex gap-2">
                                <button 
                                    onClick={handleRefreshDiscovery} 
                                    disabled={isRefreshingDiscovery}
                                    className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                                >
                                    {isRefreshingDiscovery ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />} 
                                    Refresh Pool
                                </button>
                                <button 
                                    onClick={toggleDiscoveryOnly}
                                    className={`flex-1 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${viewDiscoveryOnly ? 'bg-purple-600 text-white' : 'bg-white/10 hover:bg-white/20'}`}
                                >
                                    <Layers size={12} />
                                    {viewDiscoveryOnly ? 'Showing Only Discovery' : 'Filter: Discovery Only'}
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-between bg-white/5 p-3 rounded-xl border border-white/5">
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full ${videoOnly ? 'bg-blue-600 text-white' : 'bg-white/10 text-zinc-400'}`}>
                                <Video size={20} />
                            </div>
                            <div className="flex flex-col">
                                <span className="font-medium text-sm">Video Only</span>
                                <span className="text-[10px] text-zinc-500">Hide static images</span>
                            </div>
                        </div>
                        <button onClick={toggleVideoOnly} className={`w-12 h-6 rounded-full transition-colors relative ${videoOnly ? 'bg-blue-600' : 'bg-zinc-700'}`}>
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${videoOnly ? 'left-7' : 'left-1'}`} />
                        </button>
                    </div>

                    <div>
                        <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2"><Filter size={12} /> Sort By</h3>
                        <div className="grid grid-cols-3 gap-2">
                            {SORT_OPTIONS.map(opt => (
                                <button key={opt.id} onClick={() => handleSortChange(opt.id)} className={`px-2 py-2 rounded-lg text-[11px] font-medium transition-all text-center ${currentSortId === opt.id ? 'bg-blue-600 text-white shadow-lg' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}>
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="p-4">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">Sources ({subreddits.length})</h3>
                    <form onSubmit={addSubreddit} className="flex gap-2 mb-4">
                        <div className="relative flex-1">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">r/</span>
                            <input type="text" value={newSubInput} onChange={e => setNewSubInput(e.target.value)} placeholder="Add subreddit..." className="w-full bg-white/10 border border-white/10 rounded-xl py-3 pl-8 pr-4 focus:outline-none focus:border-blue-500 transition-colors text-sm" />
                        </div>
                        <button type="submit" disabled={!newSubInput} className="bg-blue-600 disabled:opacity-50 p-3 rounded-xl font-bold"><Plus size={20} /></button>
                    </form>
                    <div className="grid grid-cols-1 gap-2">
                         <button onClick={() => selectSubreddit(null)} className={`flex items-center gap-3 p-3 rounded-xl border transition-colors text-left ${selectedSubreddit === null ? 'bg-blue-600/20 border-blue-500 text-blue-200' : 'bg-white/5 border-white/5 text-zinc-300 hover:bg-white/10'}`}>
                            <RefreshCw size={18} /> <span className="font-medium text-sm">Mix / All</span>
                        </button>
                        {subreddits.map(sub => (
                            <div key={sub} onClick={() => selectSubreddit(sub)} className={`flex items-center justify-between p-3 rounded-xl border transition-colors cursor-pointer ${selectedSubreddit === sub ? 'bg-blue-600/20 border-blue-500' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}>
                                <span className={`font-medium text-sm ${selectedSubreddit === sub ? 'text-blue-200' : 'text-zinc-300'}`}>r/{sub}</span>
                                <button onClick={(e) => removeSubreddit(sub, e)} className="text-zinc-600 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* FEED CONTAINER */}
      <div 
          ref={containerRef}
          className="h-full w-full overflow-y-scroll snap-y snap-mandatory scroll-smooth custom-scrollbar"
      >
         {feed.map((item, index) => (
             <VideoCard 
                key={item.id}
                index={index}
                item={item}
                isActive={index === activeIndex}
                isVisible={Math.abs(index - activeIndex) <= 2} // Simple virtualization
                isAutoNext={isAutoNext}
                onToggleMute={() => {}} // No-op
                onNext={handleScrollNext}
                isLast={index === feed.length - 1}
                isMuted={true} // Always muted
             />
         ))}

         {feed.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center gap-4 text-zinc-500">
                <Loader2 size={32} className="animate-spin text-blue-500" />
                <p className="text-sm animate-pulse">Loading feed...</p>
            </div>
         )}
         
         {isLoadingMore && feed.length > 0 && (
             <div className="h-24 w-full flex items-center justify-center snap-start bg-black shrink-0">
                  <Loader2 size={24} className="animate-spin text-zinc-500" />
             </div>
         )}
      </div>
      
      <style>{`
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 20px); }
        .pt-safe { padding-top: env(safe-area-inset-top, 20px); }
        .custom-scrollbar::-webkit-scrollbar { display: none; }
        .custom-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }
        .animate-fade-out { animation: fadeOut 1s ease-out 1s forwards; }
        @keyframes progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .animate-progress-3s { animation: progress 3s linear forwards; }
      `}</style>
    </div>
  );
}