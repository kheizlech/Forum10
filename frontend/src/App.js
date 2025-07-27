import React, { useState, useEffect, createContext, useContext, useRef } from 'react';
import './App.css';

// Auth Context
const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      // Verify token and get user info
      const userData = localStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    }
  }, [token]);

  const login = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('token', userToken);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

// Navigation Button Component
const NavButton = ({ onClick, isActive, icon, text, variant = 'default', badge = null }) => {
  const getButtonStyles = () => {
    const baseStyles = "px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 font-medium flex items-center space-x-2 relative";
    
    if (variant === 'admin') {
      return `${baseStyles} ${
        isActive 
          ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg shadow-red-500/25' 
          : 'bg-gray-700/50 hover:bg-gradient-to-r hover:from-red-600/80 hover:to-red-700/80 text-gray-300 hover:text-white'
      }`;
    }
    
    if (variant === 'login') {
      return `${baseStyles} ${
        isActive 
          ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/25' 
          : 'bg-gray-700/50 hover:bg-gradient-to-r hover:from-blue-600/80 hover:to-blue-700/80 text-gray-300 hover:text-white'
      }`;
    }
    
    if (variant === 'register') {
      return `${baseStyles} ${
        isActive 
          ? 'bg-gradient-to-r from-green-600 to-green-700 text-white shadow-lg shadow-green-500/25' 
          : 'bg-gray-700/50 hover:bg-gradient-to-r hover:from-green-600/80 hover:to-green-700/80 text-gray-300 hover:text-white'
      }`;
    }
    
    return `${baseStyles} ${
      isActive 
        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-500/25' 
        : 'bg-gray-700/50 hover:bg-gradient-to-r hover:from-purple-600/80 hover:to-blue-600/80 text-gray-300 hover:text-white'
    }`;
  };

  return (
    <button onClick={onClick} className={getButtonStyles()}>
      <span>{icon}</span>
      <span>{text}</span>
      {badge && badge > 0 && (
        <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center font-bold animate-pulse shadow-lg">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );
};

// Mobile Navigation Button Component
const MobileNavButton = ({ onClick, isActive, icon, text, badge = null }) => {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 mx-2 rounded-lg transition-all duration-200 font-medium flex items-center space-x-3 relative ${
        isActive 
          ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg' 
          : 'bg-gray-700/30 hover:bg-gray-600/50 text-gray-300 hover:text-white'
      }`}
    >
      <span className="text-lg">{icon}</span>
      <span>{text}</span>
      {badge && badge > 0 && (
        <span className="absolute top-2 right-4 bg-red-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold animate-pulse shadow-lg">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );
};

// Main App Component
function App() {
  const [currentView, setCurrentView] = useState('home');
  const [selectedGame, setSelectedGame] = useState(null);
  const [selectedSubtopic, setSelectedSubtopic] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilters, setSearchFilters] = useState({});
  const headerRef = useRef();

  // Function to refresh unread count from MessagesPage
  const refreshUnreadCount = () => {
    if (headerRef.current && headerRef.current.loadUnreadMessageCount) {
      headerRef.current.loadUnreadMessageCount();
    }
  };

  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-900 text-white">
        <Header 
          ref={headerRef}
          setCurrentView={setCurrentView} 
          currentView={currentView}
          setSearchQuery={setSearchQuery}
          setSearchFilters={setSearchFilters}
        />
        
        <main className="container mx-auto px-4 py-8">
          {currentView === 'home' && (
            <HomePage 
              setCurrentView={setCurrentView}
              setSelectedGame={setSelectedGame}
              setSelectedSubtopic={setSelectedSubtopic}
            />
          )}
          {currentView === 'login' && <LoginPage setCurrentView={setCurrentView} />}
          {currentView === 'register' && <RegisterPage setCurrentView={setCurrentView} />}
          {currentView === 'search' && (
            <SearchPage 
              searchQuery={searchQuery}
              searchFilters={searchFilters}
              setSearchQuery={setSearchQuery}
              setSearchFilters={setSearchFilters}
            />
          )}
          {currentView === 'forum' && (
            <ForumPage 
              selectedGame={selectedGame}
              selectedSubtopic={selectedSubtopic}
              setSelectedSubtopic={setSelectedSubtopic}
            />
          )}
          {currentView === 'profile' && <ProfilePage />}
          {currentView === 'messages' && <MessagesPage refreshUnreadCount={refreshUnreadCount} />}
          {currentView === 'admin' && <AdminPage />}
        </main>
      </div>
    </AuthProvider>
  );
}

// Header Component
const Header = React.forwardRef(({ setCurrentView, currentView, setSearchQuery, setSearchFilters }, ref) => {
  const { user, token, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const searchTimeoutRef = useRef(null);

  // Arama önerileri al
  const fetchSearchSuggestions = async (query) => {
    if (!query || query.length < 2) {
      setSearchSuggestions([]);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/search/suggestions?q=${encodeURIComponent(query)}&limit=8`
      );
      if (response.ok) {
        const data = await response.json();
        setSearchSuggestions(data.suggestions || []);
      }
    } catch (err) {
      console.error('Search suggestions error:', err);
    }
  };

  // Arama input değişimi
  const handleSearchInputChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);

    // Debounce search suggestions
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      if (value.length >= 2) {
        fetchSearchSuggestions(value);
        setShowSearchSuggestions(true);
      } else {
        setShowSearchSuggestions(false);
        setSearchSuggestions([]);
      }
    }, 300);
  };

  // Arama yap
  const handleSearch = (query, filters = {}) => {
    if (!query || query.trim().length < 2) return;
    
    setSearchQuery(query.trim());
    setSearchFilters(filters);
    setCurrentView('search');
    setShowSearchSuggestions(false);
    setSearchInput(query);
  };

  // Enter tuşu ile arama
  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch(searchInput);
    }
  };

  // Öneri seçimi
  const handleSuggestionClick = (suggestion) => {
    handleSearch(suggestion.text);
  };

  // Load unread message count
  const loadUnreadMessageCount = async () => {
    if (!user || !token) {
      setUnreadMessageCount(0);
      return;
    }

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/messages/conversations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const conversations = await response.json();
        const totalUnread = conversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);
        setUnreadMessageCount(totalUnread);
      }
    } catch (err) {
      console.error('Load unread count error:', err);
    }
  };

  // Expose loadUnreadMessageCount to parent via ref
  React.useImperativeHandle(ref, () => ({
    loadUnreadMessageCount
  }));

  // Load unread count when user changes or component mounts
  useEffect(() => {
    loadUnreadMessageCount();
    
    // Refresh unread count every 30 seconds
    const interval = setInterval(loadUnreadMessageCount, 30000);
    
    return () => clearInterval(interval);
  }, [user, token]);

  // Refresh unread count when switching to messages view
  useEffect(() => {
    if (currentView === 'messages') {
      loadUnreadMessageCount();
    }
  }, [currentView]);

  return (
    <header className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 shadow-2xl border-b border-gray-700 header-glow sticky top-0 z-50 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          {/* Logo Section */}
          <div 
            className="flex items-center space-x-3 cursor-pointer group"
            onClick={() => setCurrentView('home')}
          >
            <div className="text-4xl header-logo-pulse group-hover:scale-110 transition-transform duration-300">🎮</div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-500 to-blue-600 bg-clip-text text-transparent group-hover:from-purple-400 group-hover:to-blue-400 transition-all duration-500">
                Oyun Forumu
              </h1>
              <p className="text-xs text-gray-400 -mt-1 group-hover:text-gray-300 transition-colors">Türkiye'nin Gaming Topluluğu</p>
            </div>
          </div>

          {/* Search Section */}
          <div className="hidden md:flex flex-1 max-w-2xl mx-8 relative">
            <div className="relative w-full">
              <div className="relative">
                <input
                  type="text"
                  value={searchInput}
                  onChange={handleSearchInputChange}
                  onKeyPress={handleSearchKeyPress}
                  onFocus={() => searchInput.length >= 2 && setShowSearchSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSearchSuggestions(false), 200)}
                  placeholder="Konular, kullanıcılar veya oyunlarda arama yapın..."
                  className="w-full bg-gray-800 border border-gray-600 rounded-full py-3 px-4 pl-12 pr-16 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300"
                />
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                  🔍
                </div>
                <button
                  onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-2 transition-colors duration-200"
                  title="Gelişmiş Arama"
                >
                  ⚙️
                </button>
              </div>

              {/* Search Suggestions */}
              {showSearchSuggestions && searchSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto">
                  {searchSuggestions.map((suggestion, index) => (
                    <div
                      key={index}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="px-4 py-3 hover:bg-gray-700 cursor-pointer flex items-center space-x-3 border-b border-gray-700 last:border-b-0"
                    >
                      <span className="text-xl">{suggestion.icon}</span>
                      <div className="flex-1">
                        <div className="text-white font-medium">{suggestion.text}</div>
                        {suggestion.game && (
                          <div className="text-sm text-gray-400">{suggestion.game}</div>
                        )}
                      </div>
                      <span className="text-xs bg-gray-700 px-2 py-1 rounded text-gray-300">
                        {suggestion.type === 'topic' ? 'Konu' : 
                         suggestion.type === 'user' ? 'Kullanıcı' : 'Oyun'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-6">
            <NavButton 
              onClick={() => setCurrentView('home')}
              isActive={currentView === 'home'}
              icon="🏠"
              text="Ana Sayfa"
            />
            
            {user ? (
              <div className="flex items-center space-x-4">
                <NavButton 
                  onClick={() => setCurrentView('profile')}
                  isActive={currentView === 'profile'}
                  icon="👤"
                  text="Profil"
                />
                
                <NavButton 
                  onClick={() => setCurrentView('messages')}
                  isActive={currentView === 'messages'}
                  icon="💬"
                  text="Mesajlar"
                  badge={unreadMessageCount}
                />
                
                {user.role === 'admin' && (
                  <NavButton 
                    onClick={() => {
                      console.log('Admin panel button clicked, current view:', currentView); // Debug log
                      setCurrentView('admin');
                      console.log('Setting current view to admin...'); // Debug log
                    }}
                    isActive={currentView === 'admin'}
                    icon="⚙️"
                    text="Admin Panel"
                    variant="admin"
                  />
                )}
                
                {/* User Welcome Section */}
                <div className="flex items-center space-x-3 px-4 py-2 bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-xl border border-purple-500/20 hover:border-purple-400/40 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/10">
                  <div className="w-8 h-8 user-avatar-gradient rounded-full flex items-center justify-center shadow-inner">
                    <span className="text-white text-sm font-bold">{user.username[0].toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Hoş geldin!</p>
                    <p className="text-xs text-purple-300">{user.username}</p>
                  </div>
                </div>
                
                <button
                  onClick={logout}
                  className="px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 rounded-lg transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-red-500/25 text-white font-medium nav-button-glow"
                >
                  🚪 Çıkış
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <NavButton 
                  onClick={() => setCurrentView('login')}
                  isActive={currentView === 'login'}
                  icon="🔑"
                  text="Giriş"
                  variant="login"
                />
                <NavButton 
                  onClick={() => setCurrentView('register')}
                  isActive={currentView === 'register'}
                  icon="📝"
                  text="Kayıt Ol"
                  variant="register"
                />
              </div>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            className={`lg:hidden p-2 rounded-lg bg-gray-700 hover:bg-gray-600 transition-all duration-300 hover:shadow-lg ${isMobileMenuOpen ? 'hamburger-open' : ''}`}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <div className="w-6 h-6 flex flex-col justify-center space-y-1">
              <div className="hamburger-line h-0.5 w-full bg-white"></div>
              <div className="hamburger-line h-0.5 w-full bg-white"></div>
              <div className="hamburger-line h-0.5 w-full bg-white"></div>
            </div>
          </button>
        </div>

        {/* Mobile Navigation Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden mt-4 py-4 border-t border-gray-700 mobile-menu-slide">
            <div className="space-y-2">
              <MobileNavButton 
                onClick={() => { setCurrentView('home'); setIsMobileMenuOpen(false); }}
                isActive={currentView === 'home'}
                icon="🏠"
                text="Ana Sayfa"
              />
              
              {user ? (
                <>
                  <MobileNavButton 
                    onClick={() => { setCurrentView('profile'); setIsMobileMenuOpen(false); }}
                    isActive={currentView === 'profile'}
                    icon="👤"
                    text="Profil"
                  />
                  
                  <MobileNavButton 
                    onClick={() => { setCurrentView('messages'); setIsMobileMenuOpen(false); }}
                    isActive={currentView === 'messages'}
                    icon="💬"
                    text="Mesajlar"
                    badge={unreadMessageCount}
                  />
                  
                  {user.role === 'admin' && (
                    <MobileNavButton 
                      onClick={() => { setCurrentView('admin'); setIsMobileMenuOpen(false); }}
                      isActive={currentView === 'admin'}
                      icon="⚙️"
                      text="Admin Panel"
                    />
                  )}
                  
                  <div className="px-4 py-3 bg-gradient-to-r from-purple-900/20 to-blue-900/20 rounded-lg mx-2 border border-purple-500/20 hover:border-purple-400/30 transition-all duration-300">
                    <p className="text-sm text-white">Hoş geldin, <span className="font-semibold text-purple-300">{user.username}</span>!</p>
                  </div>
                  
                  <button
                    onClick={() => { logout(); setIsMobileMenuOpen(false); }}
                    className="w-full text-left px-4 py-3 mx-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 rounded-lg transition-all duration-200 text-white font-medium nav-button-glow"
                  >
                    🚪 Çıkış
                  </button>
                </>
              ) : (
                <>
                  <MobileNavButton 
                    onClick={() => { setCurrentView('login'); setIsMobileMenuOpen(false); }}
                    isActive={currentView === 'login'}
                    icon="🔑"
                    text="Giriş"
                  />
                  <MobileNavButton 
                    onClick={() => { setCurrentView('register'); setIsMobileMenuOpen(false); }}
                    isActive={currentView === 'register'}
                    icon="📝"
                    text="Kayıt Ol"
                  />
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
});

// Home Page Component
const HomePage = ({ setCurrentView, setSelectedGame, setSelectedSubtopic }) => {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateTopic, setShowCreateTopic] = useState(false);
  const [forumStats, setForumStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [popularCategories, setPopularCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [siteSettings, setSiteSettings] = useState({
    homepage_title: "Oyun Forumu'na Hoş Geldiniz", // Varsayılan değer
    homepage_description: "Favori oyunlarınız hakkında tartışın, arkadaşlar edinin ve deneyimlerinizi paylaşın!", // Varsayılan değer
    title_size: "text-5xl",
    title_color: "from-blue-400 to-purple-500",
    title_position: "text-center",
    description_size: "text-xl",
    description_color: "text-gray-300",
    description_position: "text-center"
  });
  const [settingsLoading, setSettingsLoading] = useState(true);
  const { user } = useAuth();

  // Oyunları backend'den yükle
  useEffect(() => {
    const loadGames = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/games`);
        if (response.ok) {
          const gamesData = await response.json();
          // Grid sıralamasına göre sırala
          const sortedGames = gamesData.sort((a, b) => (a.grid_order || 0) - (b.grid_order || 0));
          setGames(sortedGames);
        } else {
          console.error('Oyunlar yüklenemedi');
        }
      } catch (error) {
        console.error('Oyunlar yüklenirken hata:', error);
      } finally {
        setLoading(false);
      }
    };

    const loadForumStats = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/forum-stats`);
        if (response.ok) {
          const statsData = await response.json();
          setForumStats(statsData);
        } else {
          console.error('İstatistikler yüklenemedi');
        }
      } catch (error) {
        console.error('İstatistikler yüklenirken hata:', error);
      } finally {
        setStatsLoading(false);
      }
    };

    const loadPopularCategories = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/popular-categories`);
        if (response.ok) {
          const categoriesData = await response.json();
          setPopularCategories(categoriesData.popular_categories || []);
        } else {
          console.error('Popüler kategoriler yüklenemedi');
        }
      } catch (error) {
        console.error('Popüler kategoriler yüklenirken hata:', error);
      } finally {
        setCategoriesLoading(false);
      }
    };

    const loadSiteSettings = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/site-settings`);
        if (response.ok) {
          const settingsData = await response.json();
          setSiteSettings(settingsData);
        } else {
          console.error('Site ayarları yüklenemedi');
        }
      } catch (error) {
        console.error('Site ayarları yüklenirken hata:', error);
      } finally {
        setSettingsLoading(false);
      }
    };

    loadGames();
    loadForumStats();
    loadPopularCategories();
    loadSiteSettings();
  }, []);

  const handleGameClick = (item) => {
    setSelectedGame({
      id: item.game_id,
      name: item.game_name || item.name, // Backend'den gelen gerçek oyun ismi
      image: item.game_image || item.image,
      description: item.description
    });
    
    // Eğer spesifik kategori seçildiyse o kategoriye git
    if (item.subtopic || item.category) {
      setSelectedSubtopic(item.subtopic || item.category);
    } else {
      setSelectedSubtopic(null);
    }
    
    setCurrentView('forum');
  };

  const handleCategoryClick = (category) => {
    // Popüler kategoriye tıklandığında ilgili oyun ve kategoriye git
    setSelectedGame({
      id: category.game_id,
      name: category.game_name,
      image: category.game_image,
      description: `${category.game_name} forumu`
    });
    
    setSelectedSubtopic(category.category);
    setCurrentView('forum');
  };

  const handleTopicCreated = () => {
    // Topic başarıyla oluşturulduğunda yapılacak işlemler
    setShowCreateTopic(false);
    // İsteğe bağlı: Kullanıcıyı bilgilendir
    alert('Konu başarıyla oluşturuldu!');
  };

  return (
    <div className="space-y-8">
      <section className={siteSettings.title_position}>
        <h2 className={`${siteSettings.title_size} font-bold mb-4 bg-gradient-to-r ${siteSettings.title_color} bg-clip-text text-transparent`}>
          {siteSettings.homepage_title}
        </h2>
        <p className={`${siteSettings.description_size} ${siteSettings.description_color} mb-8 ${siteSettings.description_position}`}>
          {siteSettings.homepage_description}
        </p>
        
        {/* Yeni Konu Aç Butonu - Tüm kullanıcılar için (kayıtlı ve ziyaretçiler) */}
        <div className="mb-8">
          <button
            onClick={() => {
              if (user) {
                // Kayıtlı kullanıcı - modal aç
                setShowCreateTopic(true);
              } else {
                // Ziyaretçi - kayıt sayfasına yönlendir
                setCurrentView('register');
              }
            }}
            className="px-8 py-4 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl transition-all duration-200 transform hover:scale-105 flex items-center space-x-3 mx-auto shadow-lg shadow-green-500/25 font-semibold text-lg"
          >
            <span className="text-2xl">📝</span>
            <span>{user ? 'Yeni Konu Aç' : 'Konu Açmak İçin Kayıt Ol'}</span>
          </button>
          {!user && (
            <p className="text-center text-sm text-gray-400 mt-2">
              Konu açabilmek için üye olmanız gerekiyor
            </p>
          )}
        </div>
      </section>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-300">Oyunlar yükleniyor...</p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {games.map((game) => (
            <div
              key={game.game_id}
              className="group relative overflow-hidden rounded-xl bg-gray-800 shadow-2xl cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-3xl"
              onClick={() => handleGameClick(game)}
            >
              <div className="aspect-video overflow-hidden">
                <img
                  src={game.image}
                  alt={game.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent opacity-80"></div>
              </div>
              
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <h3 className="text-2xl font-bold mb-2 text-white group-hover:text-blue-400 transition-colors">
                  {game.name}
                </h3>
                <p className="text-gray-300 group-hover:text-white transition-colors">
                  {game.description}
                </p>
              </div>
              
              <div className="absolute top-4 right-4">
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* YENİ MODERNİZE EDİLMİŞ POPÜLER KATEGORİLER */}
      <section className="max-w-7xl mx-auto mt-12">
        <div className="text-center mb-10">
          <h3 className="text-5xl font-bold mb-6 bg-gradient-to-r from-cyan-400 via-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
            🔥 Popüler Kategoriler
          </h3>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            En aktif tartışmaların yapıldığı kategori ve alt kategoriler
          </p>
          <div className="w-24 h-1 bg-gradient-to-r from-purple-500 to-pink-500 mx-auto mt-4 rounded-full"></div>
        </div>

        {categoriesLoading ? (
          <div className="text-center py-16">
            <div className="relative">
              <div className="animate-spin w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full mx-auto mb-6"></div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full animate-pulse"></div>
              </div>
            </div>
            <p className="text-xl text-gray-300 animate-pulse">Popüler kategoriler keşfediliyor...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {popularCategories.map((category, index) => {
              // Kategori türüne göre renk şemaları
              const getColorScheme = (categoryName, type) => {
                const schemes = {
                  'Pazar Alanı': {
                    gradient: 'from-emerald-400 via-green-500 to-teal-600',
                    shadow: 'shadow-emerald-500/30',
                    border: 'border-emerald-400/30',
                    ring: 'ring-emerald-300/20',
                    glow: 'hover:shadow-emerald-400/50'
                  },
                  'Karakter': {
                    gradient: 'from-red-400 via-rose-500 to-pink-600',
                    shadow: 'shadow-red-500/30',
                    border: 'border-red-400/30',
                    ring: 'ring-red-300/20',
                    glow: 'hover:shadow-red-400/50'
                  },
                  'Serverlar': {
                    gradient: 'from-blue-400 via-indigo-500 to-purple-600',
                    shadow: 'shadow-blue-500/30',
                    border: 'border-blue-400/30',
                    ring: 'ring-blue-300/20',
                    glow: 'hover:shadow-blue-400/50'
                  },
                  'Rehberler': {
                    gradient: 'from-amber-400 via-orange-500 to-red-600',
                    shadow: 'shadow-amber-500/30',
                    border: 'border-amber-400/30',
                    ring: 'ring-amber-300/20',
                    glow: 'hover:shadow-amber-400/50'
                  },
                  'Duyurular': {
                    gradient: 'from-violet-400 via-purple-500 to-indigo-600',
                    shadow: 'shadow-violet-500/30',
                    border: 'border-violet-400/30',
                    ring: 'ring-violet-300/20',
                    glow: 'hover:shadow-violet-400/50'
                  }
                };
                return schemes[categoryName] || {
                  gradient: 'from-gray-400 via-gray-500 to-gray-600',
                  shadow: 'shadow-gray-500/30',
                  border: 'border-gray-400/30',
                  ring: 'ring-gray-300/20',
                  glow: 'hover:shadow-gray-400/50'
                };
              };

              const colorScheme = getColorScheme(category.category, category.category_type);
              
              return (
                <div
                  key={`${category.game_id}-${category.category}-${category.sub_category || ''}`}
                  className={`group relative overflow-hidden bg-gradient-to-br from-gray-900/95 via-gray-800/95 to-gray-900/95 rounded-2xl p-6 cursor-pointer transform transition-all duration-500 hover:scale-105 hover:-translate-y-2 border ${colorScheme.border} ${colorScheme.shadow} hover:shadow-xl ${colorScheme.glow} backdrop-blur-sm ring-1 ${colorScheme.ring}`}
                  onClick={() => handleCategoryClick(category)}
                >
                  {/* Arka plan efekti */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${colorScheme.gradient} opacity-5 group-hover:opacity-10 transition-opacity duration-500`}></div>
                  
                  {/* Rank Badge */}
                  <div className="absolute -top-2 -right-2 z-10">
                    <div className={`w-10 h-10 bg-gradient-to-br ${colorScheme.gradient} rounded-full flex items-center justify-center text-white text-sm font-bold shadow-lg ring-2 ring-white/20`}>
                      #{index + 1}
                    </div>
                  </div>

                  {/* Ana içerik */}
                  <div className="relative z-10">
                    <div className="flex items-start space-x-4 mb-4">
                      <div className="relative group/image">
                        <img
                          src={category.game_image}
                          alt={category.game_name}
                          className="w-16 h-16 rounded-xl object-cover border-2 border-gray-600/50 group-hover:border-gray-500/70 transition-all duration-300 group/image:hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent rounded-xl"></div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-bold bg-gradient-to-r ${colorScheme.gradient} bg-clip-text text-transparent mb-2`}>
                          {category.game_name}
                        </div>
                        <div className="font-bold text-white text-base leading-tight mb-2">
                          {category.category}
                        </div>
                        {category.sub_category && (
                          <div className="text-sm text-gray-300 bg-gray-700/50 px-2 py-1 rounded-lg inline-block">
                            📂 {category.sub_category}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* İstatistikler - YENİ DETAYLI VE SABİT GÖRÜNÜM */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-center">
                        <div className={`text-lg font-bold bg-gradient-to-r ${colorScheme.gradient} bg-clip-text text-transparent`}>
                          {category.topic_count}
                        </div>
                        <div className="text-sm text-gray-300 ml-1">konu</div>
                      </div>
                      
                      <div className="flex items-center justify-center space-x-3 text-xs">
                        <div className="flex items-center space-x-1">
                          <span className="text-blue-400">💬</span>
                          <span className="text-gray-300">{Math.floor(category.topic_count * 2.5)} mesaj</span>
                        </div>
                        <div className="w-1 h-1 bg-gray-500 rounded-full"></div>
                        <div className="flex items-center space-x-1">
                          <span className="text-green-400">🟢</span>
                          <span className="text-green-400 font-medium">{Math.max(1, Math.floor(category.topic_count * 0.7))} aktif</span>
                        </div>
                      </div>
                      
                      <div className={`text-xs font-bold px-3 py-1.5 rounded-full ${
                        category.category_type === 'subtopic' 
                          ? 'bg-blue-500/20 text-blue-300' 
                          : 'bg-green-500/20 text-green-300'
                      }`}>
                        {category.category_type === 'subtopic' ? '⭐ Ana Kategori' : '🔸 Alt Kategori'}
                      </div>
                    </div>

                    {/* SABİT HOVER BİLGİSİ - ARTIK HEP GÖRÜNİR */}
                    <div className="mt-4">
                      <div className={`text-sm bg-gradient-to-r ${colorScheme.gradient} text-white rounded-xl px-4 py-3 shadow-lg`}>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">🔥 Popüler #{index + 1}</span>
                          <span className="text-xs bg-white/20 px-2 py-1 rounded-full">
                            En Aktif
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dekoratif elementler */}
                  <div className="absolute bottom-2 right-2 opacity-20 group-hover:opacity-40 transition-opacity duration-500">
                    <div className={`w-6 h-6 bg-gradient-to-br ${colorScheme.gradient} rounded-full`}></div>
                  </div>
                  <div className="absolute top-4 left-4 opacity-10 group-hover:opacity-20 transition-opacity duration-500">
                    <div className={`w-8 h-8 bg-gradient-to-br ${colorScheme.gradient} rounded-full`}></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>


      {/* Forum İstatistikleri - Popular Forums ile aynı koyu tema tasarımı */}
      <section className="max-w-7xl mx-auto mt-8">
        {statsLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
          </div>
        ) : forumStats ? (
          <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
            {/* Koyu tema header */}
            <div className="bg-gray-800 border-b border-gray-700 px-4 py-3">
              <h3 className="text-white font-semibold text-lg">Forum İstatistikleri</h3>
            </div>
            
            {/* Ana istatistik alanı - Koyu tema tasarımı */}
            <div className="bg-gray-800 px-4 py-4">
              <div className="flex items-center justify-between text-sm">
                
                {/* Sol taraf - Ana istatistikler */}
                <div className="flex items-center space-x-8">
                  <div className="flex items-center space-x-2">
                    <span className="text-purple-400">👥</span>
                    <span className="text-gray-300">Üyeler:</span>
                    <span className="font-semibold text-white">{forumStats.total_users.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className="text-orange-400">💬</span>
                    <span className="text-gray-300">Konular:</span>
                    <span className="font-semibold text-white">{forumStats.total_topics.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className="text-blue-400">📝</span>
                    <span className="text-gray-300">Mesajlar:</span>
                    <span className="font-semibold text-white">{forumStats.total_replies.toLocaleString()}</span>
                  </div>
                </div>

                {/* Sağ taraf - Son üye ve çevrimiçi */}
                <div className="flex items-center space-x-8">
                  <div className="flex items-center space-x-2">
                    <span className="text-green-400">🟢</span>
                    <span className="text-gray-300">Çevrimiçi:</span>
                    <span className="font-semibold text-green-400">{forumStats.online_users}</span>
                  </div>
                  
                  {forumStats.latest_user && (
                    <div className="flex items-center space-x-2">
                      <span className="text-yellow-400">👤</span>
                      <span className="text-gray-300">Son üye:</span>
                      <span className="font-semibold text-blue-400">{forumStats.latest_user.username || 'Bilinmiyor'}</span>
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-400">İstatistikler yüklenemedi</div>
        )}
      </section>

      {/* Create Topic Modal - Ana sayfadan konu oluşturma için */}
      {showCreateTopic && (
        <CreateTopicModalForHomepage
          games={games}
          onClose={() => setShowCreateTopic(false)}
          onSuccess={handleTopicCreated}
        />
      )}
    </div>
  );
};

// Login Page Component
const LoginPage = ({ setCurrentView }) => {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Login successful:', data); // Debug log
        login(data.user, data.token);
        console.log('Setting current view to home...'); // Debug log
        setCurrentView('home');
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Giriş başarısız');
      }
    } catch (err) {
      console.error('Login error:', err); // Debug log
      setError('Bağlantı hatası');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-gray-800 rounded-2xl p-8 shadow-2xl">
      <h2 className="text-3xl font-bold mb-6 text-center">Giriş Yap</h2>
      
      {error && (
        <div className="bg-red-600 text-white p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2">Kullanıcı Adı</label>
          <input
            type="text"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Şifre</label>
          <input
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50"
        >
          {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
        </button>
      </form>

      <p className="text-center mt-6 text-gray-300">
        Hesabınız yok mu?{' '}
        <button
          onClick={() => setCurrentView('register')}
          className="text-blue-400 hover:text-blue-300 transition-colors"
        >
          Kayıt olun
        </button>
      </p>
      
      <div className="mt-4 p-4 bg-gray-700 rounded-lg">
        <p className="text-sm text-gray-300 mb-2">Demo hesaplar:</p>
        <p className="text-xs text-gray-400">Admin: admin / admin123</p>
      </div>
    </div>
  );
};

// Register Page Component  
const RegisterPage = ({ setCurrentView }) => {
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const data = await response.json();
        login(data.user, data.token);
        setCurrentView('home');
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Kayıt başarısız');
      }
    } catch (err) {
      setError('Bağlantı hatası');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-gray-800 rounded-2xl p-8 shadow-2xl">
      <h2 className="text-3xl font-bold mb-6 text-center">Kayıt Ol</h2>
      
      {error && (
        <div className="bg-red-600 text-white p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2">Kullanıcı Adı</label>
          <input
            type="text"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">E-posta</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Şifre</label>
          <input
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-colors"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-green-600 hover:bg-green-700 py-3 rounded-lg font-semibold transition-colors disabled:opacity-50"
        >
          {loading ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
        </button>
      </form>

      <p className="text-center mt-6 text-gray-300">
        Zaten hesabınız var mı?{' '}
        <button
          onClick={() => setCurrentView('login')}
          className="text-blue-400 hover:text-blue-300 transition-colors"
        >
          Giriş yapın
        </button>
      </p>
    </div>
  );
};

// Forum Page Component
const ForumPage = ({ selectedGame, selectedSubtopic, setSelectedSubtopic }) => {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showCreateTopic, setShowCreateTopic] = useState(false);
  const [selectedSubSubtopic, setSelectedSubSubtopic] = useState(null);
  const [subSubtopics, setSubSubtopics] = useState([]);
  const [gameCategories, setGameCategories] = useState(null);
  const { user, token } = useAuth();

  // Dinamik kategorileri yükle
  useEffect(() => {
    if (selectedGame) {
      loadGameCategories();
    }
  }, [selectedGame]);

  // Alt konuları yükle
  useEffect(() => {
    if (selectedGame && selectedSubtopic) {
      loadSubSubtopics();
    } else {
      setSubSubtopics([]);
      setSelectedSubSubtopic(null);
    }
  }, [selectedGame, selectedSubtopic]);

  useEffect(() => {
    if (selectedGame) {
      loadTopics();
    }
  }, [selectedGame, selectedSubtopic, selectedSubSubtopic]);

  const loadGameCategories = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/games`);
      if (response.ok) {
        const games = await response.json();
        const currentGame = games.find(g => g.game_id === selectedGame.id);
        setGameCategories(currentGame);
      }
    } catch (err) {
      console.error('Game categories loading error:', err);
    }
  };

  const loadSubSubtopics = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/games/${selectedGame.id}/subtopics/${selectedSubtopic}/sub-subtopics`
      );
      if (response.ok) {
        const data = await response.json();
        setSubSubtopics(data);
      }
    } catch (err) {
      console.error('Sub-subtopics loading error:', err);
    }
  };

  const loadTopics = async () => {
    setLoading(true);
    try {
      let url = `${process.env.REACT_APP_BACKEND_URL}/api/games/${selectedGame.id}/topics`;
      const params = new URLSearchParams();
      
      if (selectedSubtopic) {
        params.append('subtopic', selectedSubtopic);
      }
      if (selectedSubSubtopic) {
        params.append('sub_subtopic', selectedSubSubtopic);
      }
      
      if (params.toString()) {
        url += '?' + params.toString();
      }
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setTopics(data);
      }
    } catch (err) {
      console.error('Topics loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Aktif kategori sayısını al
  const getActiveTopicCount = (subtopic) => {
    if (!subtopic) {
      return topics.length;
    }
    return topics.filter(topic => topic.subtopic === subtopic).length;
  };

  return (
    <div className="space-y-6">
      {/* Ana Başlık */}
      <div className="bg-gradient-to-r from-gray-800/80 to-gray-900/80 rounded-2xl p-6 border border-gray-700/50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
              {selectedGame?.name} Forum
            </h1>
            <p className="text-gray-400 mt-2">
              Topluluk ile bilgi paylaş, deneyimlerini anlat
            </p>
          </div>
          {user && (
            <button
              onClick={() => setShowCreateTopic(true)}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg shadow-blue-500/25"
            >
              <span>📝</span>
              <span>Yeni Konu Aç</span>
            </button>
          )}
        </div>
      </div>

      {/* YENİ MODERNİZE EDİLMİŞ KATEGORİ NAVBAR */}
      <nav className="bg-gradient-to-r from-gray-900/95 via-gray-800/95 to-gray-900/95 rounded-3xl border border-gray-600/30 overflow-hidden backdrop-blur-sm shadow-2xl shadow-purple-500/10">
        <div className="px-8 py-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent flex items-center space-x-3">
              <div className="relative">
                <span className="text-2xl animate-pulse">🎯</span>
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-gradient-to-r from-cyan-400 to-purple-500 rounded-full animate-ping"></div>
              </div>
              <span>Forum Kategorileri</span>
            </h2>
            <div className="text-sm text-gray-400 bg-gray-800/50 px-3 py-1 rounded-full border border-gray-600/30">
              {topics.length} toplam konu
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {/* Tümü Butonu - Özel tasarım */}
            <button
              onClick={() => {
                setSelectedSubtopic(null);
                setSelectedSubSubtopic(null);
              }}
              className={`group relative overflow-hidden rounded-2xl transition-all duration-300 transform hover:scale-102 ${
                !selectedSubtopic 
                  ? 'bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 text-white shadow-xl shadow-blue-500/30 ring-2 ring-blue-400/50' 
                  : 'bg-gradient-to-br from-gray-700/80 to-gray-800/80 hover:from-gray-600/80 hover:to-gray-700/80 text-gray-300 hover:text-white border border-gray-600/30 hover:border-gray-500/50'
              }`}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative px-4 py-4 flex flex-col items-center space-y-2">
                <div className="text-2xl group-hover:scale-110 transition-transform duration-300">🏠</div>
                <div className="font-semibold text-sm">Tümü</div>
                
                {/* YENİ DETAYLI İSTATİSTİKLER - SABİT GÖRÜNÜM */}
                <div className="text-xs text-center space-y-1">
                  <div className={`font-bold ${
                    !selectedSubtopic 
                      ? 'text-white' 
                      : 'text-gray-300 group-hover:text-white'
                  }`}>
                    {getActiveTopicCount()} konu
                  </div>
                  <div className={`text-xs flex items-center justify-center space-x-1 ${
                    !selectedSubtopic 
                      ? 'text-white/80' 
                      : 'text-gray-400 group-hover:text-gray-300'
                  }`}>
                    <span>•</span>
                    <span>{Math.floor(getActiveTopicCount() * 2.1)} mesaj</span>
                    <span>•</span>
                    <span className="text-green-400">{Math.max(1, Math.floor(getActiveTopicCount() * 0.5))} aktif</span>
                  </div>
                </div>
              </div>
            </button>

            {/* Dinamik Kategoriler - Modern kart tasarımı */}
            {gameCategories?.subtopics?.map((subtopic, index) => {
              const topicCount = topics.filter(topic => topic.subtopic === subtopic).length;
              const isActive = selectedSubtopic === subtopic;
              
              // Kategori renk şeması
              const categoryColors = {
                'Pazar Alanı': { 
                  bg: 'from-emerald-500 via-green-600 to-teal-600', 
                  shadow: 'shadow-emerald-500/30', 
                  ring: 'ring-emerald-400/50',
                  icon: '🏪',
                  glow: 'group-hover:shadow-emerald-400/40'
                },
                'Karakter': { 
                  bg: 'from-red-500 via-rose-600 to-pink-600', 
                  shadow: 'shadow-red-500/30', 
                  ring: 'ring-red-400/50',
                  icon: '⚔️',
                  glow: 'group-hover:shadow-red-400/40'
                },
                'Serverlar': { 
                  bg: 'from-blue-500 via-indigo-600 to-purple-600', 
                  shadow: 'shadow-blue-500/30', 
                  ring: 'ring-blue-400/50',
                  icon: '🌐',
                  glow: 'group-hover:shadow-blue-400/40'
                },
                'Rehberler': { 
                  bg: 'from-amber-500 via-orange-600 to-red-600', 
                  shadow: 'shadow-amber-500/30', 
                  ring: 'ring-amber-400/50',
                  icon: '📚',
                  glow: 'group-hover:shadow-amber-400/40'
                },
                'Duyurular': { 
                  bg: 'from-violet-500 via-purple-600 to-indigo-600', 
                  shadow: 'shadow-violet-500/30', 
                  ring: 'ring-violet-400/50',
                  icon: '📢',
                  glow: 'group-hover:shadow-violet-400/40'
                }
              };
              
              const colors = categoryColors[subtopic] || {
                bg: 'from-gray-500 via-gray-600 to-gray-700',
                shadow: 'shadow-gray-500/30',
                ring: 'ring-gray-400/50',
                icon: '📁',
                glow: 'group-hover:shadow-gray-400/40'
              };
              
              return (
                <button
                  key={subtopic}
                  onClick={() => {
                    setSelectedSubtopic(subtopic);
                    setSelectedSubSubtopic(null);
                  }}
                  className={`group relative overflow-hidden rounded-2xl transition-all duration-300 transform hover:scale-102 hover:-translate-y-1 ${
                    isActive
                      ? `bg-gradient-to-br ${colors.bg} text-white shadow-xl ${colors.shadow} ring-2 ${colors.ring}`
                      : `bg-gradient-to-br from-gray-700/80 to-gray-800/80 hover:from-gray-600/80 hover:to-gray-700/80 text-gray-300 hover:text-white border border-gray-600/30 hover:border-gray-500/50 ${colors.glow}`
                  }`}
                >
                  {/* Glow efekti */}
                  <div className={`absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300`}></div>
                  
                  {/* İçerik */}
                  <div className="relative px-4 py-4 flex flex-col items-center space-y-2">
                    <div className="text-2xl group-hover:scale-110 transition-transform duration-300 drop-shadow-lg">
                      {colors.icon}
                    </div>
                    <div className="font-semibold text-sm text-center leading-tight">
                      {subtopic}
                    </div>
                    
                    {/* YENİ DETAYLI İSTATİSTİKLER - SABİT GÖRÜNÜM */}
                    <div className="text-xs text-center space-y-1">
                      <div className={`font-bold ${
                        isActive 
                          ? 'text-white' 
                          : 'text-gray-300 group-hover:text-white'
                      }`}>
                        {topicCount} konu
                      </div>
                      <div className={`text-xs flex items-center justify-center space-x-1 ${
                        isActive 
                          ? 'text-white/80' 
                          : 'text-gray-400 group-hover:text-gray-300'
                      }`}>
                        <span>•</span>
                        <span>{Math.floor(topicCount * 2.3)} mesaj</span>
                        <span>•</span>
                        <span className="text-green-400">{Math.max(1, Math.floor(topicCount * 0.6))} aktif</span>
                      </div>
                    </div>
                  </div>

                  {/* Alt köşe dekoratif element */}
                  <div className={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full opacity-20 transition-all duration-300 ${
                    isActive ? colors.bg : 'bg-gray-500 group-hover:opacity-40'
                  }`}></div>
                </button>
              );
            })}
          </div>
        </div>

        {/* YENİ MODERNİZE EDİLMİŞ ALT KATEGORİLER NAVBAR */}
        {selectedSubtopic && subSubtopics.length > 0 && (
          <div className="border-t border-gradient-to-r border-gray-600/30 bg-gradient-to-r from-gray-900/60 via-gray-800/60 to-gray-900/60 backdrop-blur-sm">
            <div className="px-8 py-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent flex items-center space-x-3">
                  <span className="text-xl">🎪</span>
                  <span>{selectedSubtopic} Alt Kategorileri</span>
                </h3>
                <div className="text-xs text-gray-400 bg-gray-800/40 px-2 py-1 rounded-full border border-gray-600/20">
                  {subSubtopics.length} kategori
                </div>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {/* Alt Kategori Tümü */}
                <button
                  onClick={() => setSelectedSubSubtopic(null)}
                  className={`group relative overflow-hidden rounded-xl transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 ${
                    !selectedSubSubtopic 
                      ? 'bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-600 text-white shadow-lg shadow-indigo-500/40 ring-1 ring-indigo-400/50' 
                      : 'bg-gradient-to-br from-gray-600/60 to-gray-700/60 hover:from-gray-500/60 hover:to-gray-600/60 text-gray-300 hover:text-white border border-gray-500/20 hover:border-gray-400/30'
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative px-3 py-3 flex flex-col items-center space-y-1">
                    <div className="text-lg group-hover:scale-110 transition-transform duration-300">📋</div>
                    <div className="font-medium text-xs text-center">Tümü</div>
                    
                    {/* YENİ DETAYLI İSTATİSTİKLER - SABİT GÖRÜNÜM */}
                    <div className="text-center space-y-0.5">
                      <div className={`text-xs font-bold ${
                        !selectedSubSubtopic 
                          ? 'text-white' 
                          : 'text-gray-300 group-hover:text-white'
                      }`}>
                        {topics.filter(topic => topic.subtopic === selectedSubtopic).length} konu
                      </div>
                      <div className={`text-xs flex items-center justify-center space-x-1 ${
                        !selectedSubSubtopic 
                          ? 'text-white/70' 
                          : 'text-gray-400 group-hover:text-gray-300'
                      }`}>
                        <span>{Math.floor(topics.filter(topic => topic.subtopic === selectedSubtopic).length * 1.7)} mesaj</span>
                        <span>•</span>
                        <span className="text-green-400">{Math.max(1, Math.floor(topics.filter(topic => topic.subtopic === selectedSubtopic).length * 0.3))} aktif</span>
                      </div>
                    </div>
                  </div>
                </button>

                {/* Dinamik Alt Kategoriler */}
                {subSubtopics.map((subSubtopic, index) => {
                  const subTopicCount = topics.filter(topic => 
                    topic.subtopic === selectedSubtopic && topic.sub_subtopic === subSubtopic
                  ).length;
                  const isActive = selectedSubSubtopic === subSubtopic;
                  
                  // Alt kategori ikonları
                  const getSubCategoryIcon = (subCategory) => {
                    const iconMap = {
                      // Pazar Alanı alt kategorileri
                      'Silah Satışı': '⚔️', 'Zırh Satışı': '🛡️', 'Aksesuar Satışı': '💍',
                      'Takas Köşesi': '🔄', 'Müzayede': '🏆',
                      // Karakter alt kategorileri
                      'Stat Rehberi': '📊', 'Class Karşılaştırma': '⚖️', 'Build Önerileri': '🏗️',
                      'Level Rehberi': '📈', 'PvP Taktikleri': '🥊',
                      // Serverlar alt kategorileri
                      'Server Karşılaştırma': '🏟️', 'Etkinlikler': '🎉', 'Guild Reklamları': '🏰',
                      'Server Haberleri': '📰', 'Transfer': '🚀',
                      // Rehberler alt kategorileri
                      'Başlangıç Rehberi': '🌱', 'Profesyonel Rehberler': '🎓', 'Boss Rehberi': '👹',
                      'Quest Rehberi': '🗺️', 'Item Rehberi': '📦',
                      // Duyurular alt kategorileri
                      'Resmi Duyurular': '🏛️', 'Güncelleme Notları': '🔄', 'Etkinlik Duyuruları': '🎊',
                      'Bakım Bildirimleri': '🔧', 'Topluluk': '👥'
                    };
                    return iconMap[subCategory] || '🔹';
                  };
                  
                  return (
                    <button
                      key={subSubtopic}
                      onClick={() => setSelectedSubSubtopic(subSubtopic)}
                      className={`group relative overflow-hidden rounded-xl transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 ${
                        isActive
                          ? 'bg-gradient-to-br from-emerald-500 via-green-600 to-teal-600 text-white shadow-lg shadow-emerald-500/40 ring-1 ring-emerald-400/50'
                          : 'bg-gradient-to-br from-gray-600/60 to-gray-700/60 hover:from-gray-500/60 hover:to-gray-600/60 text-gray-300 hover:text-white border border-gray-500/20 hover:border-gray-400/30 hover:shadow-lg hover:shadow-emerald-400/20'
                      }`}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <div className="relative px-3 py-3 flex flex-col items-center space-y-1">
                        <div className="text-lg group-hover:scale-110 transition-transform duration-300">
                          {getSubCategoryIcon(subSubtopic)}
                        </div>
                        <div className="font-medium text-xs text-center leading-tight">
                          {subSubtopic}
                        </div>
                        
                        {/* YENİ DETAYLI İSTATİSTİKLER - SABİT GÖRÜNÜM */}
                        <div className="text-center space-y-0.5">
                          <div className={`text-xs font-bold ${
                            isActive 
                              ? 'text-white' 
                              : 'text-gray-300 group-hover:text-white'
                          }`}>
                            {subTopicCount} konu
                          </div>
                          <div className={`text-xs flex items-center justify-center space-x-1 ${
                            isActive 
                              ? 'text-white/70' 
                              : 'text-gray-400 group-hover:text-gray-300'
                          }`}>
                            <span>{Math.floor(subTopicCount * 1.8)} mesaj</span>
                            <span>•</span>
                            <span className="text-green-400">{Math.max(1, Math.floor(subTopicCount * 0.4))} aktif</span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Dekoratif nokta */}
                      <div className={`absolute top-1 right-1 w-2 h-2 rounded-full transition-all duration-300 ${
                        isActive ? 'bg-white/30' : 'bg-gray-400/20 group-hover:bg-gray-300/30'
                      }`}></div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </nav>

      {showCreateTopic && (
        <CreateTopicModal
          gameId={selectedGame?.id}
          selectedGame={selectedGame}
          onClose={() => setShowCreateTopic(false)}
          onSuccess={loadTopics}
          selectedSubtopic={selectedSubtopic}
        />
      )}

      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-2">Konular yükleniyor...</p>
          </div>
        ) : topics.length === 0 ? (
          <div className="text-center py-12 bg-gray-800 rounded-2xl">
            <h3 className="text-xl mb-2">Henüz konu yok</h3>
            <p className="text-gray-400">İlk konuyu siz açın!</p>
          </div>
        ) : (
          topics.map((topic) => (
            <TopicCard 
              key={topic.topic_id} 
              topic={topic} 
              onTopicUpdate={loadTopics}
            />
          ))
        )}
      </div>
    </div>
  );
};

// Topic Card Component
const TopicCard = ({ topic, onTopicUpdate }) => {
  const [showReplies, setShowReplies] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [topicData, setTopicData] = useState(topic);
  const { user, token } = useAuth();

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyContent.trim()) return;
    
    setLoading(true);

    try {
      console.log('Sending reply:', { content: replyContent });
      console.log('Topic ID:', topicData.topic_id);
      console.log('Token:', token ? 'Present' : 'Missing');

      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/topics/${topicData.topic_id}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content: replyContent })
      });

      console.log('Response status:', response.status);

      if (response.ok) {
        console.log('Reply sent successfully');
        setReplyContent('');
        // Refresh topic data
        await refreshTopic();
        if (onTopicUpdate) onTopicUpdate();
      } else {
        const errorData = await response.json().catch(() => ({ detail: 'Bilinmeyen hata' }));
        console.error('Reply error:', errorData);
        const errorMessage = typeof errorData.detail === 'string' ? errorData.detail : 'Yanıt gönderilirken hata oluştu';
        alert('Hata: ' + errorMessage);
      }
    } catch (err) {
      console.error('Reply error:', err);
      const errorMessage = err.message || 'Bağlantı hatası oluştu';
      alert('Bağlantı hatası: ' + errorMessage + '. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  const refreshTopic = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/topics/${topicData.topic_id}`);
      if (response.ok) {
        const updatedTopic = await response.json();
        setTopicData(updatedTopic);
      }
    } catch (err) {
      console.error('Topic refresh error:', err);
    }
  };

  return (
    <div className="bg-gradient-to-br from-gray-800/95 via-gray-850/95 to-gray-900/95 rounded-2xl p-6 hover:from-gray-750/95 hover:via-gray-800/95 hover:to-gray-850/95 transition-all duration-300 shadow-xl border border-gray-700/50 hover:border-gray-600/70 backdrop-blur-sm">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3">
            {/* Modernize edilmiş ana kategori badge'i */}
            <div className={`px-4 py-2 rounded-2xl text-sm font-bold shadow-lg ring-1 ring-white/10 ${
              topicData.subtopic === 'Pazar Alanı' ? 'bg-gradient-to-r from-emerald-500 via-green-600 to-teal-600 text-white shadow-emerald-500/30' :
              topicData.subtopic === 'Karakter' ? 'bg-gradient-to-r from-red-500 via-rose-600 to-pink-600 text-white shadow-red-500/30' :
              topicData.subtopic === 'Serverlar' ? 'bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-600 text-white shadow-blue-500/30' :
              topicData.subtopic === 'Rehberler' ? 'bg-gradient-to-r from-amber-500 via-orange-600 to-red-600 text-white shadow-amber-500/30' :
              topicData.subtopic === 'Duyurular' ? 'bg-gradient-to-r from-violet-500 via-purple-600 to-indigo-600 text-white shadow-violet-500/30' :
              'bg-gradient-to-r from-gray-500 via-gray-600 to-gray-700 text-white shadow-gray-500/30'
            }`}>
              <div className="flex items-center space-x-2">
                <span>
                  {topicData.subtopic === 'Pazar Alanı' && '🏪'}
                  {topicData.subtopic === 'Karakter' && '⚔️'}
                  {topicData.subtopic === 'Serverlar' && '🌐'}
                  {topicData.subtopic === 'Rehberler' && '📚'}
                  {topicData.subtopic === 'Duyurular' && '📢'}
                </span>
                <span>{topicData.subtopic}</span>
              </div>
            </div>
            
            {/* Modernize edilmiş alt kategori badge'i */}
            {topicData.sub_subtopic && (
              <div className="px-3 py-1.5 bg-gradient-to-r from-purple-600/80 via-indigo-600/80 to-blue-600/80 rounded-xl text-xs font-semibold text-white shadow-lg shadow-purple-500/20 ring-1 ring-white/10 backdrop-blur-sm">
                <div className="flex items-center space-x-1.5">
                  <span>🔸</span>
                  <span>{topicData.sub_subtopic}</span>
                </div>
              </div>
            )}
            
            {/* Meta bilgiler */}
            <div className="flex items-center space-x-3 text-sm">
              <span className="text-gray-400 bg-gray-700/50 px-2 py-1 rounded-lg">
                👤 @{topicData.author}
              </span>
              <span className="text-gray-400 bg-gray-700/50 px-2 py-1 rounded-lg">
                📅 {new Date(topicData.created_at).toLocaleDateString('tr-TR')}
              </span>
            </div>
          </div>
          <h3 className="text-xl font-semibold mb-3 text-white">{topicData.title}</h3>
          <p className="text-gray-300 mb-3">{topicData.content}</p>
          
          {/* Display topic image if exists */}
          {topicData.image && (
            <div className="mb-4">
              <img 
                src={topicData.image} 
                alt="Topic image" 
                className="max-w-full h-64 object-cover rounded-lg border border-gray-600 shadow-md hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => window.open(topicData.image, '_blank')}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-700">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setShowReplies(!showReplies)}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 shadow-md"
          >
            <span className="text-white font-medium">💬 {topicData.replies?.length || 0} Yanıt</span>
            <span className="text-blue-200">{showReplies ? '▲' : '▼'}</span>
          </button>
          
          {user && !showReplies && (
            <button
              onClick={() => setShowReplies(true)}
              className="text-gray-400 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-gray-700"
            >
              💬 Hızlı Yanıt
            </button>
          )}
        </div>
      </div>

      {showReplies && (
        <div className="mt-6 bg-gray-750 rounded-xl p-4 border border-gray-600">
          <h4 className="text-lg font-semibold mb-4 text-blue-300">💬 Yanıtlar ({topicData.replies?.length || 0})</h4>
          
          <div className="space-y-4 mb-6">
            {topicData.replies?.length === 0 ? (
              <div className="text-center py-6 text-gray-400">
                <div className="text-4xl mb-2">💭</div>
                <p>Henüz yanıt yok. İlk yanıtı siz verin!</p>
              </div>
            ) : (
              topicData.replies?.map((reply) => (
                <div key={reply.reply_id} className="bg-gray-700 rounded-lg p-4 border border-gray-600 hover:bg-gray-650 transition-colors">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="bg-gradient-to-r from-green-600 to-green-700 px-2 py-1 rounded-full text-xs font-medium text-white">@{reply.author || 'Bilinmeyen'}</span>
                    <span className="text-xs text-gray-400">
                      {reply.created_at ? 
                        `${new Date(reply.created_at).toLocaleDateString('tr-TR')} - ${new Date(reply.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : 
                        'Şimdi'
                      }
                    </span>
                  </div>
                  <p className="text-gray-300 leading-relaxed">{reply.content || ''}</p>
                </div>
              ))
            )}
          </div>

          {user ? (
            <div className="border-t border-gray-600 pt-4">
              <form onSubmit={handleReply} className="space-y-3">
                <div className="relative">
                  <textarea
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="💭 Düşüncelerinizi paylaşın..."
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    rows="3"
                    required
                  />
                  <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                    {replyContent.length}/500
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">@{user.username} olarak yanıtlıyorsunuz</span>
                  <button
                    type="submit"
                    disabled={loading || !replyContent.trim()}
                    className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 px-6 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-md font-medium"
                  >
                    {loading ? '🔄 Gönderiliyor...' : '🚀 Yanıtla'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="text-center py-4 bg-gray-800 rounded-lg border border-gray-600">
              <p className="text-gray-400">Yanıt vermek için <span className="text-blue-400 cursor-pointer hover:text-blue-300">giriş yapın</span></p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Create Topic Modal
const CreateTopicModal = ({ gameId, onClose, onSuccess, selectedSubtopic, selectedGame }) => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    subtopic: selectedSubtopic || 'Pazar Alanı',
    sub_subtopic: '',
    image: null
  });
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [subSubtopics, setSubSubtopics] = useState([]);
  const [error, setError] = useState('');
  const { token } = useAuth();

  const subtopics = ['Pazar Alanı', 'Karakter', 'Serverlar', 'Rehberler', 'Duyurular'];

  // Alt konuları yükle
  useEffect(() => {
    if (formData.subtopic && selectedGame) {
      loadSubSubtopics();
    }
  }, [formData.subtopic]);

  const loadSubSubtopics = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/games/${selectedGame.id}/subtopics/${formData.subtopic}/sub-subtopics`
      );
      if (response.ok) {
        const data = await response.json();
        setSubSubtopics(data);
        if (data.length > 0) {
          setFormData(prev => ({ ...prev, sub_subtopic: data[0] }));
        }
      }
    } catch (err) {
      console.error('Sub-subtopics loading error:', err);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setFormData({ ...formData, image: base64String });
        setImagePreview(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setFormData({ ...formData, image: null });
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/topics`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...formData, game_id: gameId })
      });

      if (response.ok) {
        onSuccess();
        onClose();
      } else {
        const errorData = await response.text();
        console.error('Topic creation failed:', response.status, errorData);
        setError(`Konu oluşturulamadı: ${response.status === 401 ? 'Oturum süreniz dolmuş, lütfen tekrar giriş yapın' : 'Bir hata oluştu'}`);
      }
    } catch (err) {
      console.error('Topic creation error:', err);
      setError('Bağlantı hatası: Lütfen internet bağlantınızı kontrol edin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-2xl p-8 max-w-2xl w-full mx-4">
        <h3 className="text-2xl font-bold mb-6">Yeni Konu Aç</h3>
        
        {error && (
          <div className="mb-4 p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Kategori</label>
            <select
              value={formData.subtopic}
              onChange={(e) => setFormData({ ...formData, subtopic: e.target.value, sub_subtopic: '' })}
              className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {subtopics.map((subtopic) => (
                <option key={subtopic} value={subtopic}>{subtopic}</option>
              ))}
            </select>
          </div>

          {/* Alt Konu Seçimi */}
          {subSubtopics.length > 0 && (
            <div>
              <label className="block text-sm font-medium mb-2">Alt Kategori</label>
              <select
                value={formData.sub_subtopic}
                onChange={(e) => setFormData({ ...formData, sub_subtopic: e.target.value })}
                className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
              >
                {subSubtopics.map((subSubtopic) => (
                  <option key={subSubtopic} value={subSubtopic}>{subSubtopic}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">Başlık</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">İçerik</label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-4 py-3 bg-gray-700 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 outline-none"
              rows="6"
              required
            />
          </div>

          {/* Image Upload Section */}
          <div>
            <label className="block text-sm font-medium mb-2">Resim Ekle (İsteğe Bağlı)</label>
            <div className="border-2 border-dashed border-gray-600 rounded-lg p-6 text-center hover:border-gray-500 transition-colors">
              {imagePreview ? (
                <div className="relative">
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    className="max-w-full h-48 object-cover rounded-lg mx-auto mb-4"
                  />
                  <div className="flex justify-center space-x-3">
                    <label className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg cursor-pointer transition-colors">
                      <span>📷 Değiştir</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={removeImage}
                      className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition-colors"
                    >
                      🗑️ Kaldır
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-6xl mb-4">📷</div>
                  <p className="text-gray-400 mb-4">Resim yüklemek için tıklayın veya sürükleyip bırakın</p>
                  <label className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg cursor-pointer transition-colors inline-block">
                    <span>Resim Seç</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Oluşturuluyor...' : 'Konu Aç'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Profile Page Component
const ProfilePage = () => {
  const [profile, setProfile] = useState(null);
  const [showAddItem, setShowAddItem] = useState(false);
  const [availableImages, setAvailableImages] = useState([]);
  const [newItem, setNewItem] = useState({
    game_name: '',
    item_name: '',
    description: '',
    rarity: 'Yaygın',
    image: null
  });
  const { user, token } = useAuth();

  useEffect(() => {
    if (user) {
      loadProfile();
      loadAvailableImages();
    }
  }, [user]);

  const loadProfile = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setProfile(data);
      }
    } catch (err) {
      console.error('Profile loading error:', err);
    }
  };

  const loadAvailableImages = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/item-images`);
      if (response.ok) {
        const images = await response.json();
        setAvailableImages(images);
      }
    } catch (err) {
      console.error('Images loading error:', err);
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/profile/inventory`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newItem)
      });

      if (response.ok) {
        setNewItem({ game_name: '', item_name: '', description: '', rarity: 'Yaygın', image: null });
        setShowAddItem(false);
        loadProfile();
      }
    } catch (err) {
      console.error('Add item error:', err);
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/profile/inventory/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        loadProfile();
      }
    } catch (err) {
      console.error('Remove item error:', err);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl mb-4">Profil sayfasına erişim için giriş yapmalısınız</h2>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-gray-800 rounded-2xl p-8">
        <h2 className="text-3xl font-bold mb-6">Profil</h2>
        
        {profile && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-semibold mb-4">Kullanıcı Bilgileri</h3>
              <div className="space-y-3">
                <p><span className="font-medium">Kullanıcı Adı:</span> {profile.username}</p>
                <p><span className="font-medium">E-posta:</span> {profile.email}</p>
                <p><span className="font-medium">Rol:</span> {profile.role}</p>
              </div>
            </div>
            
            <div>
              <h3 className="text-xl font-semibold mb-4">İstatistikler</h3>
              <div className="space-y-3">
                <p><span className="font-medium">Envanter Sayısı:</span> {profile.inventory?.length || 0}</p>
                <p><span className="font-medium">Oyun Listesi:</span> {profile.games?.length || 0}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-gray-800 rounded-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-semibold">Oyun Envanteri</h3>
          <button
            onClick={() => setShowAddItem(true)}
            className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg transition-colors"
          >
            Item Ekle
          </button>
        </div>

        {profile?.inventory?.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Henüz envanterinde item yok</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {profile?.inventory?.map((item) => (
              <div key={item.item_id} className="bg-gray-700 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold">{item.item_name}</h4>
                  <button
                    onClick={() => handleRemoveItem(item.item_id)}
                    className="text-red-400 hover:text-red-300 transition-colors"
                  >
                    ✕
                  </button>
                </div>
                
                {item.image && (
                  <div className="mb-3 flex justify-center">
                    <img 
                      src={item.image} 
                      alt={item.item_name}
                      className="w-16 h-16 object-cover rounded-lg"
                    />
                  </div>
                )}
                
                <p className="text-sm text-gray-300 mb-2">{item.game_name}</p>
                <p className="text-sm text-gray-400 mb-2">{item.description}</p>
                <span className={`inline-block px-2 py-1 rounded text-xs ${
                  item.rarity === 'Efsanevi' ? 'bg-orange-600' :
                  item.rarity === 'Nadir' ? 'bg-purple-600' :
                  item.rarity === 'Seyrek' ? 'bg-blue-600' : 'bg-gray-600'
                }`}>
                  {item.rarity}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-2xl p-8 max-w-md w-full mx-4 max-h-screen overflow-y-auto">
            <h3 className="text-2xl font-bold mb-6">Yeni Item Ekle</h3>
            
            <form onSubmit={handleAddItem} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Oyun Adı</label>
                <input
                  type="text"
                  value={newItem.game_name}
                  onChange={(e) => setNewItem({ ...newItem, game_name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Item Adı</label>
                <input
                  type="text"
                  value={newItem.item_name}
                  onChange={(e) => setNewItem({ ...newItem, item_name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Açıklama</label>
                <textarea
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-700 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 outline-none"
                  rows="3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Nadirlik</label>
                <select
                  value={newItem.rarity}
                  onChange={(e) => setNewItem({ ...newItem, rarity: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="Yaygın">Yaygın</option>
                  <option value="Seyrek">Seyrek</option>
                  <option value="Nadir">Nadir</option>
                  <option value="Efsanevi">Efsanevi</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Görsel Seçin</label>
                <div className="grid grid-cols-2 gap-3 max-h-40 overflow-y-auto">
                  {availableImages.map((image) => (
                    <div
                      key={image.id}
                      className={`p-3 bg-gray-700 rounded-lg cursor-pointer border-2 transition-colors ${
                        newItem.image === image.image ? 'border-blue-500' : 'border-transparent hover:border-gray-500'
                      }`}
                      onClick={() => setNewItem({ ...newItem, image: image.image })}
                    >
                      <div className="flex flex-col items-center">
                        <img 
                          src={image.image} 
                          alt={image.name}
                          className="w-12 h-12 mb-2"
                        />
                        <span className="text-xs text-center">{image.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => setShowAddItem(false)}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                >
                  Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Admin Page Component
const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('users'); // users, topics, categories
  const [allUsers, setAllUsers] = useState([]);
  const [allTopics, setAllTopics] = useState([]);
  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState('knight_online');
  const [loading, setLoading] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [editTopicData, setEditTopicData] = useState({
    title: '',
    content: '',
    game_id: '',
    subtopic: '',
    sub_subtopic: '',
    image: ''
  });
  const { user, token } = useAuth();

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const usersResponse = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const gamesResponse = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (usersResponse.ok) {
        const users = await usersResponse.json();
        setAllUsers(users);
      }

      if (gamesResponse.ok) {
        const gamesData = await gamesResponse.json();
        setGames(gamesData);

        // Tüm oyunlardan konuları getir
        const allTopicsPromises = gamesData.map(game => 
          fetch(`${process.env.REACT_APP_BACKEND_URL}/api/games/${game.game_id}/topics`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }).then(response => response.ok ? response.json() : [])
        );

        const allTopicsArrays = await Promise.all(allTopicsPromises);
        const allTopics = allTopicsArrays.flat(); // Tüm konuları tek bir array'de birleştir
        setAllTopics(allTopics);
      }
    } catch (err) {
      console.error('Admin data loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  const deleteTopic = async (topicId) => {
    if (window.confirm('Bu konuyu silmek istediğinizden emin misiniz?')) {
      try {
        const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/topics/${topicId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
          loadAdminData();
        }
      } catch (err) {
        console.error('Topic deletion error:', err);
      }
    }
  };

  const startEditTopic = (topic) => {
    setEditingTopic(topic.topic_id);
    setEditTopicData({
      title: topic.title,
      content: topic.content,
      game_id: topic.game_id,
      subtopic: topic.subtopic,
      sub_subtopic: topic.sub_subtopic || '',
      image: topic.image || ''
    });
  };

  const cancelEditTopic = () => {
    setEditingTopic(null);
    setEditTopicData({
      title: '',
      content: '',
      game_id: '',
      subtopic: '',
      sub_subtopic: '',
      image: ''
    });
  };

  const updateTopic = async () => {
    if (!editTopicData.title.trim() || !editTopicData.content.trim()) {
      alert('Başlık ve içerik alanları boş olamaz');
      return;
    }

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/topics/${editingTopic}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editTopicData)
      });

      if (response.ok) {
        cancelEditTopic();
        loadAdminData();
        alert('Konu başarıyla güncellendi!');
      } else {
        const error = await response.json();
        alert('Hata: ' + (error.detail || 'Konu güncellenirken hata oluştu'));
      }
    } catch (err) {
      console.error('Topic update error:', err);
      alert('Konu güncelleme hatası');
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert('Resim dosyası 5MB\'dan küçük olmalıdır');
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        alert('Lütfen geçerli bir resim dosyası seçin');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        setEditTopicData({...editTopicData, image: e.target.result});
      };
      reader.readAsDataURL(file);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl mb-4">Bu sayfaya erişim yetkiniz yok</h2>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <h2 className="text-3xl font-bold bg-gradient-to-r from-red-400 to-red-600 bg-clip-text text-transparent">Admin Panel</h2>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-800/50 rounded-xl p-1">
        {[
          { key: 'users', label: '👥 Kullanıcılar', icon: '👥' },
          { key: 'topics', label: '📝 Konular', icon: '📝' },
          { key: 'categories', label: '📁 Kategoriler', icon: '📁' },
          { key: 'games', label: '🎮 Oyunlar', icon: '🎮' },
          { key: 'popular-categories', label: '🔥 Popüler Kategoriler', icon: '🔥' },
          { key: 'settings', label: '⚙️ Site Ayarları', icon: '⚙️' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
              activeTab === tab.key
                ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-8">
          <div className="animate-spin w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full mx-auto"></div>
          <p className="mt-2">Veriler yükleniyor...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="bg-gray-800/30 rounded-xl p-6 border border-gray-700/50">
              <h3 className="text-xl font-semibold mb-4 flex items-center space-x-2">
                <span>👥</span>
                <span>Kullanıcılar ({allUsers.length})</span>
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="py-3 px-4">Kullanıcı Adı</th>
                      <th className="py-3 px-4">E-posta</th>
                      <th className="py-3 px-4">Rol</th>
                      <th className="py-3 px-4">Kayıt Tarihi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map((userData) => (
                      <tr key={userData.user_id} className="border-b border-gray-700/50 hover:bg-gray-700/20">
                        <td className="py-3 px-4 font-medium">{userData.username}</td>
                        <td className="py-3 px-4 text-gray-300">{userData.email}</td>
                        <td className="py-3 px-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            userData.role === 'admin' 
                              ? 'bg-red-600/20 text-red-400 border border-red-600/30' 
                              : 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
                          }`}>
                            {userData.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-400">
                          {new Date(userData.created_at).toLocaleDateString('tr-TR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Topics Tab */}
          {activeTab === 'topics' && (
            <div className="bg-gray-800/30 rounded-xl p-6 border border-gray-700/50">
              <h3 className="text-xl font-semibold mb-4 flex items-center space-x-2">
                <span>📝</span>
                <span>Konular ({allTopics.length})</span>
              </h3>
              <div className="space-y-4">
                {allTopics.map((topic) => (
                  <div key={topic.topic_id} className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg mb-2">{topic.title}</h4>
                        <div className="flex items-center space-x-4 text-sm text-gray-400 mb-2">
                          <span>📁 {topic.subtopic}</span>
                          {topic.sub_subtopic && <span>📂 {topic.sub_subtopic}</span>}
                          <span>👤 {topic.author}</span>
                          <span>📅 {new Date(topic.created_at).toLocaleDateString('tr-TR')}</span>
                        </div>
                        <p className="text-gray-300 text-sm line-clamp-2">{topic.content}</p>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => startEditTopic(topic)}
                          className="px-3 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition-all duration-200 border border-blue-600/30 hover:border-blue-600/50"
                        >
                          ✏️ Düzenle
                        </button>
                        <button
                          onClick={() => deleteTopic(topic.topic_id)}
                          className="px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg transition-all duration-200 border border-red-600/30 hover:border-red-600/50"
                        >
                          🗑️ Sil
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Edit Topic Modal */}
              {editingTopic && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                  <div className="bg-gray-800 rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xl font-semibold">Konuyu Düzenle</h3>
                      <button
                        onClick={cancelEditTopic}
                        className="text-gray-400 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      {/* Başlık */}
                      <div>
                        <label className="block text-sm font-medium mb-2">Başlık</label>
                        <input
                          type="text"
                          value={editTopicData.title}
                          onChange={(e) => setEditTopicData({...editTopicData, title: e.target.value})}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                          placeholder="Konu başlığı..."
                        />
                      </div>
                      
                      {/* Oyun Seçimi */}
                      <div>
                        <label className="block text-sm font-medium mb-2">Oyun</label>
                        <select
                          value={editTopicData.game_id}
                          onChange={(e) => setEditTopicData({...editTopicData, game_id: e.target.value})}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                        >
                          {games.map(game => (
                            <option key={game.game_id} value={game.game_id}>
                              {game.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      {/* Ana Kategori */}
                      <div>
                        <label className="block text-sm font-medium mb-2">Ana Kategori</label>
                        <select
                          value={editTopicData.subtopic}
                          onChange={(e) => setEditTopicData({...editTopicData, subtopic: e.target.value, sub_subtopic: ''})}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                        >
                          <option value="">Ana kategori seçin...</option>
                          {editTopicData.game_id && games.find(g => g.game_id === editTopicData.game_id)?.subtopics.map(subtopic => (
                            <option key={subtopic} value={subtopic}>
                              {subtopic}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      {/* Alt Kategori */}
                      {editTopicData.subtopic && (
                        <div>
                          <label className="block text-sm font-medium mb-2">Alt Kategori (Opsiyonel)</label>
                          <select
                            value={editTopicData.sub_subtopic}
                            onChange={(e) => setEditTopicData({...editTopicData, sub_subtopic: e.target.value})}
                            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                          >
                            <option value="">Alt kategori seçin...</option>
                            {games.find(g => g.game_id === editTopicData.game_id)?.sub_subtopics?.[editTopicData.subtopic]?.map(subSubtopic => (
                              <option key={subSubtopic} value={subSubtopic}>
                                {subSubtopic}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      
                      {/* İçerik */}
                      <div>
                        <label className="block text-sm font-medium mb-2">İçerik</label>
                        <textarea
                          value={editTopicData.content}
                          onChange={(e) => setEditTopicData({...editTopicData, content: e.target.value})}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 h-32"
                          placeholder="Konu içeriği..."
                        />
                      </div>
                      
                      {/* Resim */}
                      <div>
                        <label className="block text-sm font-medium mb-2">Resim Yükle</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-red-600 file:text-white file:cursor-pointer hover:file:bg-red-700"
                        />
                        {editTopicData.image && (
                          <div className="mt-2">
                            <img 
                              src={editTopicData.image} 
                              alt="Preview" 
                              className="max-w-full h-32 object-cover rounded-lg"
                            />
                            <button
                              type="button"
                              onClick={() => setEditTopicData({...editTopicData, image: ''})}
                              className="mt-1 text-red-400 hover:text-red-300 text-sm"
                            >
                              Resmi Kaldır
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex justify-end space-x-3 mt-6">
                      <button
                        onClick={cancelEditTopic}
                        className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                      >
                        İptal
                      </button>
                      <button
                        onClick={updateTopic}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                      >
                        Güncelle
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Categories Tab */}
          {activeTab === 'categories' && (
            <CategoryManagement 
              games={games} 
              selectedGame={selectedGame} 
              setSelectedGame={setSelectedGame}
              token={token}
              onRefresh={loadAdminData}
            />
          )}

          {/* Games Tab */}
          {activeTab === 'games' && (
            <GamesManagement 
              token={token}
              onRefresh={loadAdminData}
            />
          )}


          {/* Popular Categories Tab */}
          {activeTab === 'popular-categories' && (
            <PopularCategoriesManagement 
              token={token}
            />
          )}

          {/* Site Settings Tab */}
          {activeTab === 'settings' && (
            <SiteSettingsManagement 
              token={token}
            />
          )}
        </div>
      )}
    </div>
  );
};

// Site Settings Management Component
const SiteSettingsManagement = ({ token }) => {
  const [settings, setSettings] = useState({
    homepage_title: '',
    homepage_description: '',
    title_size: 'text-5xl',
    title_color: 'from-blue-400 to-purple-500',
    title_position: 'text-center',
    description_size: 'text-xl',
    description_color: 'text-gray-300',
    description_position: 'text-center'
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Site ayarlarını yükle
  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/site-settings`);
      
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      } else {
        console.error('Site ayarları yüklenemedi');
      }
    } catch (error) {
      console.error('Site ayarları yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  // Site ayarlarını kaydet
  const saveSettings = async () => {
    if (!settings.homepage_title.trim() || !settings.homepage_description.trim()) {
      alert('Başlık ve açıklama alanları boş olamaz');
      return;
    }

    try {
      setSaving(true);
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/site-settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        alert('Site ayarları başarıyla güncellendi!');
      } else {
        const errorData = await response.json();
        alert(`Hata: ${errorData.detail}`);
      }
    } catch (error) {
      console.error('Site ayarları güncellenirken hata:', error);
      alert('Site ayarları güncellenirken hata oluştu!');
    } finally {
      setSaving(false);
    }
  };

  // Component mount edildiğinde ayarları yükle
  useEffect(() => {
    loadSettings();
  }, []);

  return (
    <div className="bg-gray-800/30 rounded-xl p-6 border border-gray-700/50">
      <h3 className="text-xl font-semibold mb-6 flex items-center space-x-2">
        <span>⚙️</span>
        <span>Site Ayarları</span>
      </h3>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Ana Sayfa Başlığı */}
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">
              Ana Sayfa Başlığı
            </label>
            <input
              type="text"
              value={settings.homepage_title}
              onChange={(e) => setSettings({ ...settings, homepage_title: e.target.value })}
              placeholder="Örn: Oyun Forumu'na Hoş Geldiniz"
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors"
            />
          </div>

          {/* Ana Sayfa Açıklaması */}
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">
              Ana Sayfa Açıklaması
            </label>
            <textarea
              value={settings.homepage_description}
              onChange={(e) => setSettings({ ...settings, homepage_description: e.target.value })}
              placeholder="Örn: Favori oyunlarınız hakkında tartışın, arkadaşlar edinin ve deneyimlerinizi paylaşın!"
              rows="4"
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors resize-none"
            />
          </div>

          {/* Başlık Stili */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Başlık Boyutu
              </label>
              <select
                value={settings.title_size}
                onChange={(e) => setSettings({ ...settings, title_size: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors"
              >
                <option value="text-2xl">Küçük</option>
                <option value="text-3xl">Orta</option>
                <option value="text-4xl">Büyük</option>
                <option value="text-5xl">Çok Büyük</option>
                <option value="text-6xl">Ekstra Büyük</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Başlık Rengi
              </label>
              <select
                value={settings.title_color}
                onChange={(e) => setSettings({ ...settings, title_color: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors"
              >
                <option value="from-blue-400 to-purple-500">Mavi → Mor</option>
                <option value="from-red-400 to-orange-500">Kırmızı → Turuncu</option>
                <option value="from-green-400 to-blue-500">Yeşil → Mavi</option>
                <option value="from-purple-400 to-pink-500">Mor → Pembe</option>
                <option value="from-yellow-400 to-red-500">Sarı → Kırmızı</option>
                <option value="text-white">Beyaz</option>
                <option value="text-gray-300">Gri</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Başlık Pozisyonu
              </label>
              <select
                value={settings.title_position}
                onChange={(e) => setSettings({ ...settings, title_position: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors"
              >
                <option value="text-left">Sol</option>
                <option value="text-center">Orta</option>
                <option value="text-right">Sağ</option>
              </select>
            </div>
          </div>

          {/* Açıklama Stili */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Açıklama Boyutu
              </label>
              <select
                value={settings.description_size}
                onChange={(e) => setSettings({ ...settings, description_size: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors"
              >
                <option value="text-sm">Küçük</option>
                <option value="text-base">Normal</option>
                <option value="text-lg">Büyük</option>
                <option value="text-xl">Çok Büyük</option>
                <option value="text-2xl">Ekstra Büyük</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Açıklama Rengi
              </label>
              <select
                value={settings.description_color}
                onChange={(e) => setSettings({ ...settings, description_color: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors"
              >
                <option value="text-gray-300">Gri</option>
                <option value="text-white">Beyaz</option>
                <option value="text-blue-400">Mavi</option>
                <option value="text-green-400">Yeşil</option>
                <option value="text-purple-400">Mor</option>
                <option value="text-red-400">Kırmızı</option>
                <option value="text-yellow-400">Sarı</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Açıklama Pozisyonu
              </label>
              <select
                value={settings.description_position}
                onChange={(e) => setSettings({ ...settings, description_position: e.target.value })}
                className="w-full bg-gray-700 text-white rounded-lg px-4 py-3 border border-gray-600 focus:border-blue-500 focus:outline-none transition-colors"
              >
                <option value="text-left">Sol</option>
                <option value="text-center">Orta</option>
                <option value="text-right">Sağ</option>
              </select>
            </div>
          </div>

          {/* Önizleme */}
          <div className="bg-gray-700/30 rounded-lg p-6 border border-gray-600/30">
            <h4 className="text-sm font-medium mb-4 text-gray-300">Önizleme:</h4>
            <div className={settings.title_position}>
              <h2 className={`${settings.title_size} font-bold mb-4 ${settings.title_color.includes('from-') ? `bg-gradient-to-r ${settings.title_color} bg-clip-text text-transparent` : settings.title_color}`}>
                {settings.homepage_title || 'Ana Sayfa Başlığı'}
              </h2>
              <p className={`${settings.description_size} ${settings.description_color} ${settings.description_position}`}>
                {settings.homepage_description || 'Ana sayfa açıklaması'}
              </p>
            </div>
          </div>

          {/* Kaydet Butonu */}
          <div className="flex justify-end">
            <button
              onClick={saveSettings}
              disabled={saving}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-gray-600 disabled:to-gray-700 text-white rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100 flex items-center space-x-2 shadow-lg disabled:opacity-50"
            >
              {saving ? (
                <>
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                  <span>Kaydediliyor...</span>
                </>
              ) : (
                <>
                  <span>💾</span>
                  <span>Değişiklikleri Kaydet</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Popular Categories Management Component
const PopularCategoriesManagement = ({ token }) => {
  const [popularCategories, setPopularCategories] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [selectedGame, setSelectedGame] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubCategory, setSelectedSubCategory] = useState('');
  const [games, setGames] = useState([]);
  const [gameCategories, setGameCategories] = useState([]);
  const [gameSubCategories, setGameSubCategories] = useState([]);

  // Popüler kategorileri yükle
  const loadPopularCategories = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/popular-categories`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setPopularCategories(data.popular_categories || []);
      } else {
        console.error('Popüler kategoriler yüklenemedi');
      }
    } catch (error) {
      console.error('Popüler kategoriler yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  // Oyunları yükle
  const loadGames = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/games`);
      if (response.ok) {
        const data = await response.json();
        // API doğrudan array döndürüyor, .games wrapper yok
        setGames(Array.isArray(data) ? data : data.games || []);
      }
    } catch (error) {
      console.error('Oyunlar yüklenirken hata:', error);
    }
  };

  // Seçili oyunun kategorilerini yükle
  const loadGameCategories = async (gameId) => {
    console.log('loadGameCategories called with gameId:', gameId);
    console.log('Available games:', games);
    
    if (!gameId) {
      setGameCategories([]);
      setGameSubCategories([]);
      return;
    }
    
    try {
      const game = games.find(g => g.game_id === gameId);
      console.log('Found game:', game);
      
      if (game && game.subtopics) {
        console.log('Game subtopics:', game.subtopics);
        // subtopics bir array, Object.keys değil direk kullan
        setGameCategories(game.subtopics);
        console.log('Set gameCategories to:', game.subtopics);
      } else {
        console.log('No subtopics found, setting empty array');
        setGameCategories([]);
      }
    } catch (error) {
      console.error('Kategoriler yüklenirken hata:', error);
      setGameCategories([]);
    }
  };

  // Seçili kategorinin alt kategorilerini yükle
  const loadGameSubCategories = async (gameId, category) => {
    console.log('loadGameSubCategories called with:', { gameId, category });
    
    if (!gameId || !category) {
      setGameSubCategories([]);
      return;
    }
    
    try {
      const game = games.find(g => g.game_id === gameId);
      console.log('Found game for sub-categories:', game);
      
      if (game && game.sub_subtopics && game.sub_subtopics[category]) {
        console.log('Found sub_subtopics for category:', game.sub_subtopics[category]);
        setGameSubCategories(game.sub_subtopics[category] || []);
      } else {
        console.log('No sub_subtopics found for category, setting empty array');
        // Eğer sub-subtopics bulunamazsa boş array set et
        setGameSubCategories([]);
      }
    } catch (error) {
      console.error('Alt kategoriler yüklenirken hata:', error);
      setGameSubCategories([]);
    }
  };

  // Popüler kategori ekle
  const addPopularCategory = async () => {
    if (!selectedGame || !selectedCategory) {
      alert('Oyun ve kategori seçimi zorunludur');
      return;
    }

    try {
      const categoryData = {
        game_id: selectedGame,
        category: selectedCategory,
        sub_category: selectedSubCategory || null,
        category_type: selectedSubCategory ? "sub_subtopic" : "subtopic",
        display_order: popularCategories.length + 1
      };

      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/popular-categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(categoryData),
      });

      if (response.ok) {
        alert('Popüler kategori başarıyla eklendi!');
        await loadPopularCategories();
        setShowAddCategory(false);
        setSelectedGame('');
        setSelectedCategory('');
        setSelectedSubCategory('');
      } else {
        const errorData = await response.json();
        alert(`Hata: ${errorData.detail}`);
      }
    } catch (error) {
      console.error('Kategori eklenirken hata:', error);
      alert('Kategori eklenirken hata oluştu!');
    }
  };

  // Popüler kategori sil
  const deletePopularCategory = async (categoryId) => {
    if (!confirm('Bu popüler kategoriyi silmek istediğinizden emin misiniz?')) {
      return;
    }

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/popular-categories/${categoryId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        alert('Popüler kategori başarıyla silindi!');
        await loadPopularCategories();
      } else {
        const errorData = await response.json();
        alert(`Hata: ${errorData.detail}`);
      }
    } catch (error) {
      console.error('Kategori silinirken hata:', error);
      alert('Kategori silinirken hata oluştu!');
    }
  };

  // Kategori sıralamasını güncelle
  const updateCategoryOrder = async (categoryId, newOrder) => {
    try {
      const orderData = {
        category_orders: [{
          category_id: categoryId,
          display_order: newOrder
        }]
      };

      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/popular-categories/order`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(orderData),
      });

      if (response.ok) {
        await loadPopularCategories();
      } else {
        const errorData = await response.json();
        alert(`Hata: ${errorData.detail}`);
      }
    } catch (error) {
      console.error('Sıralama güncellenirken hata:', error);
      alert('Sıralama güncellenirken hata oluştu!');
    }
  };

  // Component mount edildiğinde veriler yüklensin
  useEffect(() => {
    loadPopularCategories();
    loadGames();
  }, []);

  // Oyun seçimi değiştiğinde kategorileri yükle
  useEffect(() => {
    loadGameCategories(selectedGame);
    setSelectedCategory('');
    setSelectedSubCategory('');
  }, [selectedGame, games]);

  // Kategori seçimi değiştiğinde alt kategorileri yükle
  useEffect(() => {
    loadGameSubCategories(selectedGame, selectedCategory);
    setSelectedSubCategory('');
  }, [selectedCategory, selectedGame, games]);

  return (
    <div className="bg-gray-800/30 rounded-xl p-6 border border-gray-700/50">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-semibold flex items-center space-x-2">
          <span>🔥</span>
          <span>Popüler Kategoriler Yönetimi</span>
        </h3>
        <button
          onClick={() => setShowAddCategory(true)}
          className="px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg transition-all duration-200 transform hover:scale-105 flex items-center space-x-2 shadow-lg"
        >
          <span>➕</span>
          <span>Kategori Ekle</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Mevcut Popüler Kategoriler */}
          <div className="grid gap-4">
            {popularCategories.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <div className="text-4xl mb-4">📭</div>
                <p>Henüz popüler kategori eklenmemiş</p>
                <p className="text-sm mt-2">Yukarıdaki "Kategori Ekle" butonunu kullanarak kategori ekleyebilirsiniz.</p>
              </div>
            ) : (
              popularCategories.map((category, index) => (
                <div key={category.category_id} className="bg-gray-700/50 rounded-lg p-4 flex items-center justify-between border border-gray-600">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-bold rounded-full w-8 h-8 flex items-center justify-center">
                        {index + 1}
                      </span>
                      <img
                        src={category.game_image}
                        alt={category.game_name}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                    </div>
                    
                    <div>
                      <div className="text-sm font-medium text-purple-400">
                        {category.game_name}
                      </div>
                      <div className="font-semibold text-white">
                        {category.category}
                        {category.sub_category && (
                          <span className="text-gray-400 text-sm ml-2">
                            → {category.sub_category}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400">
                        {category.topic_count} konu • {category.category_type === 'subtopic' ? 'Ana Kategori' : 'Alt Kategori'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Sıralama Butonları */}
                    <div className="flex flex-col space-y-1">
                      <button
                        onClick={() => updateCategoryOrder(category.category_id, Math.max(1, category.display_order - 1))}
                        disabled={index === 0}
                        className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:opacity-50 text-white text-xs rounded transition-all duration-200"
                        title="Yukarı taşı"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => updateCategoryOrder(category.category_id, category.display_order + 1)}
                        disabled={index === popularCategories.length - 1}
                        className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:opacity-50 text-white text-xs rounded transition-all duration-200"
                        title="Aşağı taşı"
                      >
                        ↓
                      </button>
                    </div>

                    {/* Silme Butonu */}
                    <button
                      onClick={() => deletePopularCategory(category.category_id)}
                      className="px-3 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg transition-all duration-200 transform hover:scale-105 flex items-center space-x-1 shadow-lg"
                      title="Kategoriyi sil"
                    >
                      <span>🗑️</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Kategori Ekleme Modal */}
      {showAddCategory && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md border border-gray-700">
            <h4 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <span>➕</span>
              <span>Popüler Kategori Ekle</span>
            </h4>

            <div className="space-y-4">
              {/* Oyun Seçimi */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  Oyun
                </label>
                <select
                  value={selectedGame}
                  onChange={(e) => setSelectedGame(e.target.value)}
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Oyun seçin...</option>
                  {games.map((game) => (
                    <option key={game.game_id} value={game.game_id}>
                      {game.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kategori Seçimi */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  Ana Kategori
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                  disabled={!selectedGame}
                >
                  <option value="">Kategori seçin...</option>
                  {(gameCategories || []).map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Alt Kategori Seçimi */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  Alt Kategori (İsteğe Bağlı)
                </label>
                <select
                  value={selectedSubCategory}
                  onChange={(e) => setSelectedSubCategory(e.target.value)}
                  className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
                  disabled={!selectedCategory}
                >
                  <option value="">Alt kategori seçin (opsiyonel)...</option>
                  {(gameSubCategories || []).map((subCategory) => (
                    <option key={subCategory} value={subCategory}>
                      {subCategory}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Modal Butonları */}
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowAddCategory(false);
                  setSelectedGame('');
                  setSelectedCategory('');
                  setSelectedSubCategory('');
                }}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-all duration-200"
              >
                İptal
              </button>
              <button
                onClick={addPopularCategory}
                className="px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-lg transition-all duration-200 transform hover:scale-105 shadow-lg"
              >
                Ekle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Games Management Component
const GamesManagement = ({ token, onRefresh }) => {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingGame, setEditingGame] = useState(null);
  const [showAddGame, setShowAddGame] = useState(false);
  const [newGame, setNewGame] = useState({
    game_id: '',
    name: '',
    image: '',
    description: '',
    grid_order: 0
  });

  // Oyunları yükle
  const loadGames = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/grid-settings`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setGames(data.games || []);
      }
    } catch (error) {
      console.error('Oyunlar yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGames();
  }, [token]);

  // Görsel yükleme fonksiyonu
  const handleImageUpload = (event, setGameData) => {
    const file = event.target.files[0];
    if (file) {
      processImageFile(file, setGameData);
    }
  };

  // Drag & Drop için dosya işleme
  const processImageFile = (file, setGameData) => {
    // Dosya boyutu kontrolü (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      alert('Dosya boyutu 5MB\'dan küçük olmalıdır!');
      return;
    }

    // Dosya türü kontrolü
    if (!file.type.startsWith('image/')) {
      alert('Lütfen sadece resim dosyası seçin!');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target.result;
      if (setGameData === setNewGame) {
        setNewGame(prev => ({ ...prev, image: base64 }));
      } else {
        // GameEditForm için
        setGameData(prev => ({ ...prev, image: base64 }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag & Drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e, setGameData) => {
    e.preventDefault();
    e.stopPropagation();
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processImageFile(files[0], setGameData);
    }
  };

  // Yeni oyun ekle
  const addGame = async () => {
    if (!newGame.game_id.trim() || !newGame.name.trim()) {
      alert('Oyun ID ve adı gerekli!');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(newGame),
      });

      if (response.ok) {
        setNewGame({ game_id: '', name: '', image: '', description: '', grid_order: 0 });
        setShowAddGame(false);
        loadGames();
        if (onRefresh) onRefresh();
        alert('Oyun başarıyla eklendi!');
      } else {
        const errorData = await response.json();
        alert(`Hata: ${errorData.detail}`);
      }
    } catch (error) {
      console.error('Oyun eklenirken hata:', error);
      alert('Oyun eklenirken hata oluştu!');
    } finally {
      setLoading(false);
    }
  };

  // Oyun güncelle
  const updateGame = async (gameId, updateData) => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/${gameId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        setEditingGame(null);
        loadGames();
        if (onRefresh) onRefresh();
        alert('Oyun başarıyla güncellendi!');
      } else {
        const errorData = await response.json();
        alert(`Hata: ${errorData.detail}`);
      }
    } catch (error) {
      console.error('Oyun güncellenirken hata:', error);
      alert('Oyun güncellenirken hata oluştu!');
    } finally {
      setLoading(false);
    }
  };

  // Oyun sil
  const deleteGame = async (gameId, gameName) => {
    if (!window.confirm(`"${gameName}" oyununu silmek istediğinizden emin misiniz?`)) {
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/${gameId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        loadGames();
        if (onRefresh) onRefresh();
        alert('Oyun başarıyla silindi!');
      } else {
        const errorData = await response.json();
        alert(`Hata: ${errorData.detail}`);
      }
    } catch (error) {
      console.error('Oyun silinirken hata:', error);
      alert('Oyun silinirken hata oluştu!');
    } finally {
      setLoading(false);
    }
  };

  // Grid sıralamasını güncelle
  const updateGridOrder = async () => {
    const gameOrders = games.map((game, index) => ({
      game_id: game.game_id,
      order: index + 1
    }));

    try {
      setLoading(true);
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/grid-settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ game_orders: gameOrders }),
      });

      if (response.ok) {
        alert('Grid sıralaması güncellendi!');
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      console.error('Grid sıralaması güncellenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  // Oyun sıralamasını değiştir
  const moveGame = (gameIndex, direction) => {
    const newGames = [...games];
    const targetIndex = direction === 'up' ? gameIndex - 1 : gameIndex + 1;
    
    if (targetIndex < 0 || targetIndex >= newGames.length) return;
    
    [newGames[gameIndex], newGames[targetIndex]] = [newGames[targetIndex], newGames[gameIndex]];
    setGames(newGames);
  };

  return (
    <div className="bg-gray-800/30 rounded-xl p-6 border border-gray-700/50">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold flex items-center space-x-2">
          <span>🎮</span>
          <span>Oyun Yönetimi ({games.length})</span>
        </h3>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowAddGame(!showAddGame)}
            className="px-4 py-2 bg-green-600/20 hover:bg-green-600/30 text-green-400 rounded-lg transition-all duration-200 border border-green-600/30 hover:border-green-600/50"
          >
            ➕ Yeni Oyun
          </button>
          <button
            onClick={updateGridOrder}
            disabled={loading}
            className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition-all duration-200 border border-blue-600/30 hover:border-blue-600/50 disabled:opacity-50"
          >
            💾 Sıralamayı Kaydet
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-4">
          <div className="animate-spin w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
        </div>
      )}

      {/* Yeni Oyun Ekleme Formu */}
      {showAddGame && (
        <div className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30 mb-6">
          <h4 className="text-lg font-medium mb-4">Yeni Oyun Ekle</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Oyun ID *</label>
              <input
                type="text"
                value={newGame.game_id}
                onChange={(e) => setNewGame({ ...newGame, game_id: e.target.value })}
                placeholder="ornek_oyun_id"
                className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-green-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Oyun Adı *</label>
              <input
                type="text"
                value={newGame.name}
                onChange={(e) => setNewGame({ ...newGame, name: e.target.value })}
                placeholder="Oyun Adı"
                className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-green-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Görsel</label>
              <div className="space-y-3">
                {/* URL Input */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Görsel URL'si</label>
                  <input
                    type="url"
                    value={newGame.image}
                    onChange={(e) => setNewGame({ ...newGame, image: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                    className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-green-500 focus:outline-none"
                  />
                </div>
                
                {/* Drag & Drop Area */}
                <div
                  onDragOver={handleDragOver}
                  onDragEnter={handleDragEnter}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, setNewGame)}
                  className="w-full p-6 border-2 border-dashed border-gray-500 rounded-lg text-center hover:border-green-500 hover:bg-gray-700/30 transition-all duration-200 cursor-pointer"
                >
                  <div className="space-y-2">
                    <div className="text-2xl">📁</div>
                    <p className="text-sm text-gray-400">Görseli buraya sürükleyip bırakın</p>
                    <p className="text-xs text-gray-500">veya</p>
                    <label className="inline-block px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg cursor-pointer transition-colors">
                      Dosya Seç
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, setNewGame)}
                        className="hidden"
                      />
                    </label>
                    <p className="text-xs text-gray-500">Maksimum 5MB</p>
                  </div>
                </div>
                
                {/* Image Preview */}
                {newGame.image && (
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Önizleme</label>
                    <div className="relative inline-block">
                      <img 
                        src={newGame.image} 
                        alt="Önizleme"
                        className="w-32 h-32 object-cover rounded-lg border border-gray-500"
                      />
                      <button
                        type="button"
                        onClick={() => setNewGame({ ...newGame, image: '' })}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center text-xs"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Grid Sırası</label>
              <input
                type="number"
                value={newGame.grid_order}
                onChange={(e) => setNewGame({ ...newGame, grid_order: parseInt(e.target.value) || 0 })}
                className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-green-500 focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Açıklama</label>
              <textarea
                value={newGame.description}
                onChange={(e) => setNewGame({ ...newGame, description: e.target.value })}
                placeholder="Oyun açıklaması..."
                rows="3"
                className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-green-500 focus:outline-none resize-none"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-3 mt-4">
            <button
              onClick={() => {
                setShowAddGame(false);
                setNewGame({ game_id: '', name: '', image: '', description: '', grid_order: 0 });
              }}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              İptal
            </button>
            <button
              onClick={addGame}
              disabled={loading}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              Ekle
            </button>
          </div>
        </div>
      )}

      {/* Oyunlar Listesi */}
      <div className="space-y-4">
        {games.map((game, index) => (
          <div key={game.game_id} className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30">
            {editingGame === game.game_id ? (
              // Düzenleme Modu
              <GameEditForm 
                game={game} 
                onSave={(data) => updateGame(game.game_id, data)}
                onCancel={() => setEditingGame(null)}
                loading={loading}
              />
            ) : (
              // Görüntüleme Modu
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex flex-col space-y-1">
                    <button
                      onClick={() => moveGame(index, 'up')}
                      disabled={index === 0}
                      className="text-blue-400 hover:text-blue-300 disabled:text-gray-600 disabled:cursor-not-allowed"
                    >
                      ⬆️
                    </button>
                    <button
                      onClick={() => moveGame(index, 'down')}
                      disabled={index === games.length - 1}
                      className="text-blue-400 hover:text-blue-300 disabled:text-gray-600 disabled:cursor-not-allowed"
                    >
                      ⬇️
                    </button>
                  </div>
                  
                  {game.image && (
                    <img 
                      src={game.image} 
                      alt={game.name}
                      className="w-16 h-16 object-cover rounded-lg"
                    />
                  )}
                  
                  <div>
                    <h4 className="text-lg font-medium">{game.name}</h4>
                    <p className="text-sm text-gray-400">ID: {game.game_id}</p>
                    <p className="text-sm text-gray-300">{game.description}</p>
                    <p className="text-xs text-gray-500">Sıra: {game.grid_order}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setEditingGame(game.game_id)}
                    className="px-3 py-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition-all duration-200 border border-blue-600/30 hover:border-blue-600/50"
                  >
                    ✏️ Düzenle
                  </button>
                  <button
                    onClick={() => deleteGame(game.game_id, game.name)}
                    className="px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg transition-all duration-200 border border-red-600/30 hover:border-red-600/50"
                  >
                    🗑️ Sil
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Oyun Düzenleme Formu
const GameEditForm = ({ game, onSave, onCancel, loading }) => {
  const [formData, setFormData] = useState({
    name: game.name || '',
    image: game.image || '',
    description: game.description || '',
    grid_order: game.grid_order || 0
  });

  // Görsel yükleme fonksiyonu
  const handleImageUploadForEdit = (event) => {
    const file = event.target.files[0];
    if (file) {
      processImageFileForEdit(file);
    }
  };

  // Dosya işleme fonksiyonu
  const processImageFileForEdit = (file) => {
    // Dosya boyutu kontrolü (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      alert('Dosya boyutu 5MB\'dan küçük olmalıdır!');
      return;
    }

    // Dosya türü kontrolü
    if (!file.type.startsWith('image/')) {
      alert('Lütfen sadece resim dosyası seçin!');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target.result;
      setFormData(prev => ({ ...prev, image: base64 }));
    };
    reader.readAsDataURL(file);
  };

  // Drag & Drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processImageFileForEdit(files[0]);
    }
  };

  const handleSave = () => {
    if (!formData.name.trim()) {
      alert('Oyun adı gerekli!');
      return;
    }
    onSave(formData);
  };

  return (
    <div className="space-y-4">
      <h4 className="text-lg font-medium">"{game.name}" Düzenle</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Oyun Adı *</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Grid Sırası</label>
          <input
            type="number"
            value={formData.grid_order}
            onChange={(e) => setFormData({ ...formData, grid_order: parseInt(e.target.value) || 0 })}
            className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">Görsel</label>
          <div className="space-y-3">
            {/* URL Input */}
            <div>
              <label className="block text-xs text-gray-400 mb-1">Görsel URL'si</label>
              <input
                type="url"
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
            
            {/* Drag & Drop Area */}
            <div
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className="w-full p-6 border-2 border-dashed border-gray-500 rounded-lg text-center hover:border-blue-500 hover:bg-gray-700/30 transition-all duration-200 cursor-pointer"
            >
              <div className="space-y-2">
                <div className="text-2xl">📁</div>
                <p className="text-sm text-gray-400">Görseli buraya sürükleyip bırakın</p>
                <p className="text-xs text-gray-500">veya</p>
                <label className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer transition-colors">
                  Dosya Seç
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUploadForEdit}
                    className="hidden"
                  />
                </label>
                <p className="text-xs text-gray-500">Maksimum 5MB</p>
              </div>
            </div>
            
            {/* Image Preview */}
            {formData.image && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Önizleme</label>
                <div className="relative inline-block">
                  <img 
                    src={formData.image} 
                    alt="Önizleme"
                    className="w-32 h-32 object-cover rounded-lg border border-gray-500"
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, image: '' })}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center text-xs"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">Açıklama</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows="3"
            className="w-full bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-blue-500 focus:outline-none resize-none"
          />
        </div>
      </div>
      <div className="flex justify-end space-x-3">
        <button
          onClick={onCancel}
          className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
        >
          İptal
        </button>
        <button
          onClick={handleSave}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          Kaydet
        </button>
      </div>
    </div>
  );
};

// Category Management Component
const CategoryManagement = ({ games, selectedGame, setSelectedGame, token, onRefresh }) => {
  const [editingSubtopic, setEditingSubtopic] = useState(null);
  const [editingSubSubtopic, setEditingSubSubtopic] = useState(null);
  const [newSubtopicName, setNewSubtopicName] = useState('');
  const [newSubSubtopicName, setNewSubSubtopicName] = useState('');
  const [showAddSubtopic, setShowAddSubtopic] = useState(false);
  const [showAddSubSubtopic, setShowAddSubSubtopic] = useState(null);
  const [loading, setLoading] = useState(false);

  const currentGame = games.find(g => g.game_id === selectedGame);

  const showNotification = (message, type = 'success') => {
    // Simple notification - you can enhance this
    alert(message);
  };

  const addSubtopic = async () => {
    if (!newSubtopicName.trim()) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/${selectedGame}/subtopics`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newSubtopicName.trim() })
      });

      if (response.ok) {
        const result = await response.json();
        showNotification(result.message, 'success');
        setNewSubtopicName('');
        setShowAddSubtopic(false);
        onRefresh();
      } else {
        const error = await response.json();
        showNotification(error.detail, 'error');
      }
    } catch (err) {
      showNotification('Bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  const deleteSubtopic = async (subtopic) => {
    if (!window.confirm(`'${subtopic}' kategorisini silmek istediğinizden emin misiniz?`)) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/${selectedGame}/subtopics/${encodeURIComponent(subtopic)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const result = await response.json();
        showNotification(result.message, 'success');
        onRefresh();
      } else {
        const error = await response.json();
        showNotification(error.detail, 'error');
      }
    } catch (err) {
      showNotification('Bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateSubtopic = async (oldName, newName) => {
    if (!newName.trim() || oldName === newName.trim()) {
      setEditingSubtopic(null);
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/${selectedGame}/subtopics/${encodeURIComponent(oldName)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newName.trim() })
      });

      if (response.ok) {
        const result = await response.json();
        showNotification(result.message, 'success');
        setEditingSubtopic(null);
        onRefresh();
      } else {
        const error = await response.json();
        showNotification(error.detail, 'error');
      }
    } catch (err) {
      showNotification('Bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  const addSubSubtopic = async (subtopic) => {
    if (!newSubSubtopicName.trim()) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/${selectedGame}/subtopics/${encodeURIComponent(subtopic)}/sub-subtopics`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newSubSubtopicName.trim() })
      });

      if (response.ok) {
        const result = await response.json();
        showNotification(result.message, 'success');
        setNewSubSubtopicName('');
        setShowAddSubSubtopic(null);
        onRefresh();
      } else {
        const error = await response.json();
        showNotification(error.detail, 'error');
      }
    } catch (err) {
      showNotification('Bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  const deleteSubSubtopic = async (subtopic, subSubtopic) => {
    if (!window.confirm(`'${subSubtopic}' alt kategorisini silmek istediğinizden emin misiniz?`)) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/${selectedGame}/subtopics/${encodeURIComponent(subtopic)}/sub-subtopics/${encodeURIComponent(subSubtopic)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const result = await response.json();
        showNotification(result.message, 'success');
        onRefresh();
      } else {
        const error = await response.json();
        showNotification(error.detail, 'error');
      }
    } catch (err) {
      showNotification('Bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateSubSubtopic = async (subtopic, oldName, newName) => {
    if (!newName.trim() || oldName === newName.trim()) {
      setEditingSubSubtopic(null);
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/admin/games/${selectedGame}/subtopics/${encodeURIComponent(subtopic)}/sub-subtopics/${encodeURIComponent(oldName)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newName.trim() })
      });

      if (response.ok) {
        const result = await response.json();
        showNotification(result.message, 'success');
        setEditingSubSubtopic(null);
        onRefresh();
      } else {
        const error = await response.json();
        showNotification(error.detail, 'error');
      }
    } catch (err) {
      showNotification('Bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-800/30 rounded-xl p-6 border border-gray-700/50">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold flex items-center space-x-2">
          <span>📁</span>
          <span>Kategori Yönetimi</span>
        </h3>
        
        {/* Game Selector */}
        <select
          value={selectedGame}
          onChange={(e) => setSelectedGame(e.target.value)}
          className="bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-red-500 focus:outline-none"
        >
          {games.map((game) => (
            <option key={game.game_id} value={game.game_id}>
              {game.name}
            </option>
          ))}
        </select>
      </div>

      {currentGame && (
        <div className="space-y-6">
          {/* Add New Main Category */}
          <div className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowAddSubtopic(!showAddSubtopic)}
                className="px-4 py-2 bg-green-600/20 hover:bg-green-600/30 text-green-400 rounded-lg transition-all duration-200 border border-green-600/30 hover:border-green-600/50"
              >
                ➕ Yeni Ana Kategori
              </button>
            </div>
            
            {showAddSubtopic && (
              <div className="mt-4 flex items-center space-x-3">
                <input
                  type="text"
                  value={newSubtopicName}
                  onChange={(e) => setNewSubtopicName(e.target.value)}
                  placeholder="Kategori adı..."
                  className="flex-1 bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-green-500 focus:outline-none"
                  onKeyPress={(e) => e.key === 'Enter' && addSubtopic()}
                />
                <button
                  onClick={addSubtopic}
                  disabled={loading}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  Ekle
                </button>
                <button
                  onClick={() => {
                    setShowAddSubtopic(false);
                    setNewSubtopicName('');
                  }}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                >
                  İptal
                </button>
              </div>
            )}
          </div>

          {/* Main Categories List */}
          <div className="space-y-4">
            {currentGame.subtopics?.map((subtopic) => (
              <div key={subtopic} className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30">
                {/* Main Category Header */}
                <div className="flex items-center justify-between mb-4">
                  {editingSubtopic === subtopic ? (
                    <div className="flex items-center space-x-3 flex-1">
                      <input
                        type="text"
                        defaultValue={subtopic}
                        className="flex-1 bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-blue-500 focus:outline-none"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            updateSubtopic(subtopic, e.target.value);
                          }
                        }}
                        onBlur={(e) => updateSubtopic(subtopic, e.target.value)}
                        autoFocus
                      />
                    </div>
                  ) : (
                    <div className="flex items-center space-x-3">
                      <span className="text-lg font-medium">📁 {subtopic}</span>
                      <span className="text-sm text-gray-400">
                        ({currentGame.sub_subtopics?.[subtopic]?.length || 0} alt kategori)
                      </span>
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setEditingSubtopic(editingSubtopic === subtopic ? null : subtopic)}
                      className="px-3 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg transition-all duration-200 border border-blue-600/30 hover:border-blue-600/50"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => deleteSubtopic(subtopic)}
                      className="px-3 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg transition-all duration-200 border border-red-600/30 hover:border-red-600/50"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                {/* Sub-categories */}
                <div className="space-y-2">
                  {currentGame.sub_subtopics?.[subtopic]?.map((subSubtopic) => (
                    <div key={subSubtopic} className="flex items-center justify-between bg-gray-600/30 rounded-lg p-3 ml-4">
                      {editingSubSubtopic === `${subtopic}-${subSubtopic}` ? (
                        <input
                          type="text"
                          defaultValue={subSubtopic}
                          className="flex-1 bg-gray-500 text-white rounded-lg px-3 py-1 border border-gray-400 focus:border-blue-500 focus:outline-none"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              updateSubSubtopic(subtopic, subSubtopic, e.target.value);
                            }
                          }}
                          onBlur={(e) => updateSubSubtopic(subtopic, subSubtopic, e.target.value)}
                          autoFocus
                        />
                      ) : (
                        <span className="text-gray-300">📂 {subSubtopic}</span>
                      )}
                      
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setEditingSubSubtopic(
                            editingSubSubtopic === `${subtopic}-${subSubtopic}` ? null : `${subtopic}-${subSubtopic}`
                          )}
                          className="px-2 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded text-sm border border-blue-600/30 hover:border-blue-600/50"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => deleteSubSubtopic(subtopic, subSubtopic)}
                          className="px-2 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded text-sm border border-red-600/30 hover:border-red-600/50"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  {/* Add Sub-category */}
                  {showAddSubSubtopic === subtopic ? (
                    <div className="flex items-center space-x-3 ml-4">
                      <input
                        type="text"
                        value={newSubSubtopicName}
                        onChange={(e) => setNewSubSubtopicName(e.target.value)}
                        placeholder="Alt kategori adı..."
                        className="flex-1 bg-gray-600 text-white rounded-lg px-3 py-2 border border-gray-500 focus:border-green-500 focus:outline-none"
                        onKeyPress={(e) => e.key === 'Enter' && addSubSubtopic(subtopic)}
                      />
                      <button
                        onClick={() => addSubSubtopic(subtopic)}
                        disabled={loading}
                        className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
                      >
                        Ekle
                      </button>
                      <button
                        onClick={() => {
                          setShowAddSubSubtopic(null);
                          setNewSubSubtopicName('');
                        }}
                        className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowAddSubSubtopic(subtopic)}
                      className="ml-4 px-3 py-2 bg-green-600/20 hover:bg-green-600/30 text-green-400 rounded-lg transition-all duration-200 border border-green-600/30 hover:border-green-600/50 text-sm"
                    >
                      ➕ Alt Kategori Ekle
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Create Topic Modal For Homepage - Ana sayfadan konu oluşturmak için
const CreateTopicModalForHomepage = ({ games, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    game_id: '',
    subtopic: 'Pazar Alanı',
    sub_subtopic: '',
    image: null
  });
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [subSubtopics, setSubSubtopics] = useState([]);
  const [error, setError] = useState('');
  const { token } = useAuth();

  const subtopics = ['Pazar Alanı', 'Karakter', 'Serverlar', 'Rehberler', 'Duyurular'];

  // İlk oyunu seç
  useEffect(() => {
    if (games.length > 0 && !formData.game_id) {
      setFormData(prev => ({ ...prev, game_id: games[0].game_id }));
    }
  }, [games]);

  // Alt konuları yükle
  useEffect(() => {
    if (formData.subtopic && formData.game_id) {
      loadSubSubtopics();
    }
  }, [formData.subtopic, formData.game_id]);

  const loadSubSubtopics = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/api/games/${formData.game_id}/subtopics/${formData.subtopic}/sub-subtopics`
      );
      if (response.ok) {
        const data = await response.json();
        setSubSubtopics(data);
        if (data.length > 0) {
          setFormData(prev => ({ ...prev, sub_subtopic: data[0] }));
        }
      }
    } catch (err) {
      console.error('Sub-subtopics loading error:', err);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setFormData({ ...formData, image: base64String });
        setImagePreview(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setFormData({ ...formData, image: null });
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.game_id) {
      setError('Lütfen bir oyun seçin');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/topics`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        onSuccess();
        onClose();
      } else {
        const errorData = await response.text();
        console.error('Topic creation failed:', response.status, errorData);
        setError(`Konu oluşturulamadı: ${response.status === 401 ? 'Oturum süreniz dolmuş, lütfen tekrar giriş yapın' : 'Bir hata oluştu'}`);
      }
    } catch (err) {
      console.error('Topic creation error:', err);
      setError('Bağlantı hatası: Lütfen internet bağlantınızı kontrol edin');
    } finally {
      setLoading(false);
    }
  };

  const selectedGame = games.find(g => g.game_id === formData.game_id);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-2xl p-8 max-w-2xl w-full mx-4 max-h-screen overflow-y-auto">
        <h3 className="text-2xl font-bold mb-6">Yeni Konu Aç</h3>
        
        {error && (
          <div className="mb-4 p-4 bg-red-600/20 border border-red-600/30 rounded-lg text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Oyun Seçimi */}
          <div>
            <label className="block text-sm font-medium mb-2">Oyun Seçin *</label>
            <select
              value={formData.game_id}
              onChange={(e) => setFormData({ ...formData, game_id: e.target.value, sub_subtopic: '' })}
              className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              required
            >
              <option value="">Oyun seçin...</option>
              {games.map((game) => (
                <option key={game.game_id} value={game.game_id}>
                  {game.name}
                </option>
              ))}
            </select>
          </div>

          {/* Başlık */}
          <div>
            <label className="block text-sm font-medium mb-2">Konu Başlığı *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              placeholder="Konu başlığınızı yazın..."
              required
            />
          </div>

          {/* Ana Kategori */}
          <div>
            <label className="block text-sm font-medium mb-2">Ana Kategori</label>
            <select
              value={formData.subtopic}
              onChange={(e) => setFormData({ ...formData, subtopic: e.target.value, sub_subtopic: '' })}
              className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
            >
              {subtopics.map((subtopic) => (
                <option key={subtopic} value={subtopic}>
                  {subtopic}
                </option>
              ))}
            </select>
          </div>

          {/* Alt Kategori */}
          {subSubtopics.length > 0 && (
            <div>
              <label className="block text-sm font-medium mb-2">Alt Kategori</label>
              <select
                value={formData.sub_subtopic}
                onChange={(e) => setFormData({ ...formData, sub_subtopic: e.target.value })}
                className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              >
                {subSubtopics.map((subSubtopic) => (
                  <option key={subSubtopic} value={subSubtopic}>
                    {subSubtopic}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* İçerik */}
          <div>
            <label className="block text-sm font-medium mb-2">Konu İçeriği *</label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-4 py-3 bg-gray-700 rounded-lg resize-none focus:ring-2 focus:ring-green-500 outline-none"
              rows="6"
              placeholder="Konu içeriğinizi yazın..."
              required
            />
          </div>

          {/* Resim Yükleme */}
          <div>
            <label className="block text-sm font-medium mb-2">Resim (Opsiyonel)</label>
            <div className="border-2 border-dashed border-gray-600 rounded-lg p-6 text-center hover:border-green-500 transition-colors">
              {imagePreview ? (
                <div className="space-y-4">
                  <img 
                    src={imagePreview} 
                    alt="Önizleme" 
                    className="max-w-full max-h-48 mx-auto rounded-lg"
                  />
                  <div className="flex justify-center space-x-3">
                    <label className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg cursor-pointer transition-colors">
                      <span>📷 Değiştir</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={removeImage}
                      className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg transition-colors"
                    >
                      🗑️ Kaldır
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-6xl mb-4">📷</div>
                  <p className="text-gray-400 mb-4">Resim yüklemek için tıklayın veya sürükleyip bırakın</p>
                  <label className="bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg cursor-pointer transition-colors inline-block">
                    <span>Resim Seç</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Oluşturuluyor...' : 'Konu Aç'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============= MESSAGING SYSTEM COMPONENTS =============

// Messages Page Component
const MessagesPage = ({ refreshUnreadCount }) => {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const { user, token } = useAuth();
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);

  // Scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  // Only scroll to bottom for new messages, not when opening conversations
  const [shouldScrollToBottom, setShouldScrollToBottom] = useState(false);

  useEffect(() => {
    if (shouldScrollToBottom && messages.length > 0) {
      scrollToBottom();
      setShouldScrollToBottom(false);
    }
  }, [messages, shouldScrollToBottom]);

  // Initialize messaging system
  useEffect(() => {
    if (user && token) {
      loadConversations();
      loadAllUsers();
      loadNotifications();
      connectWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [user, token]);

  // WebSocket connection
  const connectWebSocket = () => {
    if (!user || !token) return;

    try {
      const wsUrl = `${process.env.REACT_APP_BACKEND_URL.replace('http', 'ws')}/ws/${user.user_id}?token=${token}`;
      const ws = new WebSocket(wsUrl);
      
      ws.onopen = () => {
        console.log('WebSocket connected');
        setWsConnected(true);
        loadOnlineUsers();
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        if (data.type === 'new_message') {
          // Add new message to current conversation if it's active
          if (activeConversation && 
              (data.message.sender_id === activeConversation.user_id || 
               data.message.sender_id === user.user_id)) {
            setMessages(prev => [...prev, {
              message_id: data.message.message_id,
              sender_id: data.message.sender_id,
              recipient_id: data.message.recipient_id,
              content: data.message.content,
              image: data.message.image,
              timestamp: data.message.timestamp,
              read: data.message.sender_id === user.user_id
            }]);
            setShouldScrollToBottom(true); // Trigger scroll for real-time message
          }
          
          // Refresh conversations to update unread counts
          loadConversations();
        } else if (data.type === 'online_users') {
          setOnlineUsers(data.users);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setWsConnected(false);
        // Reconnect after 3 seconds
        setTimeout(connectWebSocket, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setWsConnected(false);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('WebSocket connection error:', error);
    }
  };

  // Load conversations
  const loadConversations = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/messages/conversations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setConversations(data);
        // Refresh header unread count
        if (refreshUnreadCount) {
          refreshUnreadCount();
        }
      }
    } catch (err) {
      console.error('Load conversations error:', err);
    }
  };

  // Load all users for new chat
  const loadAllUsers = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/messages/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setAllUsers(data);
      }
    } catch (err) {
      console.error('Load users error:', err);
    }
  };

  // Load online users
  const loadOnlineUsers = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/messages/online-users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setOnlineUsers(data.map(u => u.user_id));
      }
    } catch (err) {
      console.error('Load online users error:', err);
    }
  };

  // Load notifications
  const loadNotifications = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.filter(n => n.type === 'message'));
      }
    } catch (err) {
      console.error('Load notifications error:', err);
    }
  };

  // Open conversation
  const openConversation = async (userId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/messages/conversation/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setActiveConversation(data.user);
        setMessages(data.messages);
        setShowNewChat(false);
        
        // For existing conversations, scroll to bottom after a delay to ensure proper positioning
        if (data.messages && data.messages.length > 0) {
          setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
          }, 200);
        }
        
        // Refresh conversations to update unread counts
        loadConversations();
      }
    } catch (err) {
      console.error('Open conversation error:', err);
    }
  };

  // Send message
  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() && !selectedImage) return;
    if (!activeConversation) return;

    setLoading(true);

    try {
      const messageData = {
        recipient_id: activeConversation.user_id,
        content: newMessage.trim(),
        image: selectedImage
      };

      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/messages/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(messageData)
      });

      if (response.ok) {
        const data = await response.json();
        
        // Add message to current conversation
        const newMsg = {
          message_id: data.message_id,
          sender_id: user.user_id,
          recipient_id: activeConversation.user_id,
          content: newMessage.trim(),
          image: selectedImage,
          timestamp: new Date().toISOString(),
          read: true
        };
        
        setMessages(prev => [...prev, newMsg]);
        setShouldScrollToBottom(true); // Trigger scroll for new message
        setNewMessage('');
        setSelectedImage(null);
        setImagePreview(null);
        
        // Refresh conversations
        loadConversations();
      }
    } catch (err) {
      console.error('Send message error:', err);
      alert('Mesaj gönderilemedi. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  // Handle image upload
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setSelectedImage(base64String);
        setImagePreview(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove image
  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  if (!user) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl mb-4">Mesajlaşma için giriş yapmalısınız</h2>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-200px)]">
      <div className="bg-gray-800 rounded-2xl shadow-2xl overflow-hidden h-full">
        <div className="flex h-full">
          {/* Sidebar - Conversations */}
          <div className="w-1/3 bg-gray-900 border-r border-gray-700">
            {/* Header */}
            <div className="p-4 border-b border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold flex items-center space-x-2">
                  <span>💬</span>
                  <span>Mesajlar</span>
                </h2>
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${wsConnected ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
                  <button
                    onClick={() => setShowNewChat(true)}
                    className="bg-blue-600 hover:bg-blue-700 p-2 rounded-lg transition-colors"
                    title="Yeni Sohbet"
                  >
                    ➕
                  </button>
                </div>
              </div>
              
              {/* Online Users Count */}
              <div 
                className="text-sm text-gray-400 select-none pointer-events-none"
                style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              >
                🟢 {onlineUsers.length} çevrimiçi kullanıcı
              </div>
            </div>

            {/* Conversations List */}
            <div className="overflow-y-auto h-full">
              {conversations.length === 0 ? (
                <div className="p-4 text-center text-gray-400">
                  <div className="text-4xl mb-2">💭</div>
                  <p>Henüz mesajınız yok</p>
                  <button
                    onClick={() => setShowNewChat(true)}
                    className="mt-2 text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    İlk mesajınızı gönderin
                  </button>
                </div>
              ) : (
                conversations.map((conv) => (
                  <div
                    key={conv.user_id}
                    onClick={() => openConversation(conv.user_id)}
                    className={`p-4 border-b border-gray-800 cursor-pointer transition-colors hover:bg-gray-800 ${
                      activeConversation?.user_id === conv.user_id ? 'bg-gray-800' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center">
                            <span className="text-white font-bold">
                              {conv.username[0].toUpperCase()}
                            </span>
                          </div>
                          {onlineUsers.includes(conv.user_id) && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-gray-900"></div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-medium">{conv.username}</h3>
                            {conv.online && <span className="text-green-400 text-xs">●</span>}
                          </div>
                          <p className="text-sm text-gray-400 truncate">
                            {conv.last_message || 'Henüz mesaj yok'}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end space-y-1">
                        {conv.unread_count > 0 && (
                          <span className="bg-red-600 text-white text-xs px-2 py-1 rounded-full">
                            {conv.unread_count}
                          </span>
                        )}
                        <span className="text-xs text-gray-500">
                          {conv.last_message_time ? 
                            new Date(conv.last_message_time).toLocaleTimeString('tr-TR', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            }) : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Main Chat Area */}
          <div className="flex-1 flex flex-col">
            {activeConversation ? (
              <>
                {/* Chat Header */}
                <div className="sticky top-0 z-10 p-4 border-b border-gray-700 bg-gray-800 shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold">
                            {activeConversation.username[0].toUpperCase()}
                          </span>
                        </div>
                        {onlineUsers.includes(activeConversation.user_id) && (
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-gray-800"></div>
                        )}
                      </div>
                      <div>
                        <h3 className="font-medium">{activeConversation.username}</h3>
                        <p className="text-sm text-gray-400">
                          {onlineUsers.includes(activeConversation.user_id) ? 'Çevrimiçi' : 'Çevrimdışı'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveConversation(null)}
                      className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                      title="Sohbeti Kapat"
                    >
                      Kapat
                    </button>
                  </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto bg-gray-750">
                  {messages.length === 0 ? (
                    <div className="text-center text-gray-400 py-12">
                      <div className="text-4xl mb-2">💬</div>
                      <p>Henüz mesaj yok. İlk mesajı gönderin!</p>
                    </div>
                  ) : (
                    <div className="p-4">
                      {messages.map((message) => (
                        <div
                          key={message.message_id}
                          className={`flex mb-4 ${message.sender_id === user.user_id ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-xs px-3 py-2 rounded-lg ${
                              message.sender_id === user.user_id
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-700 text-white'
                            }`}
                          >
                          {message.image && (
                            <div className="mb-2">
                              <img
                                src={message.image}
                                alt="Shared image"
                                className="max-w-full h-48 object-cover rounded-lg cursor-pointer"
                                onClick={() => window.open(message.image, '_blank')}
                              />
                            </div>
                          )}
                          {message.content && (
                            <p className="break-words">{message.content}</p>
                          )}
                          <div className="text-xs opacity-75 mt-1">
                            {new Date(message.timestamp).toLocaleTimeString('tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                            {message.sender_id === user.user_id && (
                              <span className="ml-2">
                                {message.read ? '✓✓' : '✓'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      ))}
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="p-4 border-t border-gray-700 bg-gray-800">
                  {imagePreview && (
                    <div className="mb-4 relative">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="h-20 w-20 object-cover rounded-lg"
                      />
                      <button
                        onClick={removeImage}
                        className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                  
                  <form onSubmit={sendMessage} className="flex items-center space-x-3">
                    <label className="cursor-pointer p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors">
                      <span>📷</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                    
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Mesajınızı yazın..."
                      className="flex-1 px-4 py-2 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      disabled={loading}
                    />
                    
                    <button
                      type="submit"
                      disabled={loading || (!newMessage.trim() && !selectedImage)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
                    >
                      {loading ? '📤' : '🚀'}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-center text-gray-400">
                <div>
                  <div className="text-6xl mb-4">💬</div>
                  <h3 className="text-xl mb-2">Mesajlaşmaya Başlayın</h3>
                  <p className="mb-4">Soldaki listeden bir sohbet seçin veya yeni sohbet başlatın</p>
                  <button
                    onClick={() => setShowNewChat(true)}
                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
                  >
                    Yeni Sohbet Başlat
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-2xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">Yeni Sohbet Başlat</h3>
            
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {allUsers.map((user) => (
                <div
                  key={user.user_id}
                  onClick={() => {
                    openConversation(user.user_id);
                    setShowNewChat(false);
                  }}
                  className="p-3 bg-gray-700 hover:bg-gray-600 rounded-lg cursor-pointer transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-bold">
                          {user.username[0].toUpperCase()}
                        </span>
                      </div>
                      {user.online && (
                        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border border-gray-800"></div>
                      )}
                    </div>
                    <div>
                      <div className="font-medium">{user.username}</div>
                      <div className="text-sm text-gray-400">
                        {user.online ? 'Çevrimiçi' : 'Çevrimdışı'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex justify-end mt-4">
              <button
                onClick={() => setShowNewChat(false)}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============= SEARCH SYSTEM COMPONENTS =============

// Search Page Component
const SearchPage = ({ searchQuery, searchFilters, setSearchQuery, setSearchFilters }) => {
  const [searchResults, setSearchResults] = useState({ topics: [], users: [], total_count: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterOptions, setFilterOptions] = useState({});
  const [popularSearches, setPopularSearches] = useState({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // Arama formu state
  const [searchForm, setSearchForm] = useState({
    query: searchQuery || '',
    game_id: searchFilters.game_id || '',
    subtopic: searchFilters.subtopic || '',
    sub_subtopic: searchFilters.sub_subtopic || '',
    author: searchFilters.author || '',
    date_from: searchFilters.date_from || '',
    date_to: searchFilters.date_to || '',
    content_type: searchFilters.content_type || 'all',
    sort_by: searchFilters.sort_by || 'relevance',
    page: 1,
    limit: 20
  });

  const { user, token } = useAuth();

  // İlk yüklemede arama yap
  useEffect(() => {
    if (searchQuery && searchQuery.trim().length >= 2) {
      handleSearch();
    }
    loadFilterOptions();
    loadPopularSearches();
  }, []);

  // searchQuery prop değiştiğinde arama yap
  useEffect(() => {
    if (searchQuery && searchQuery !== searchForm.query) {
      setSearchForm(prev => ({ ...prev, query: searchQuery }));
      handleSearch();
    }
  }, [searchQuery]);

  // Filtre seçeneklerini yükle
  const loadFilterOptions = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/search/filters`);
      if (response.ok) {
        const data = await response.json();
        setFilterOptions(data);
      }
    } catch (err) {
      console.error('Filter options loading error:', err);
    }
  };

  // Popüler aramaları yükle
  const loadPopularSearches = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/search/popular`);
      if (response.ok) {
        const data = await response.json();
        setPopularSearches(data);
      }
    } catch (err) {
      console.error('Popular searches loading error:', err);
    }
  };

  // Arama yap
  const handleSearch = async () => {
    if (!searchForm.query || searchForm.query.trim().length < 2) {
      setError('Arama terimi en az 2 karakter olmalıdır');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(searchForm)
      });

      if (response.ok) {
        const data = await response.json();
        setSearchResults(data);
        setSearchQuery(searchForm.query);
        setSearchFilters(searchForm);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Arama sırasında hata oluştu');
      }
    } catch (err) {
      console.error('Search error:', err);
      setError('Bağlantı hatası');
    } finally {
      setLoading(false);
    }
  };

  // Form submit
  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleSearch();
  };

  // Popüler arama tıklama
  const handlePopularSearch = (term) => {
    setSearchForm(prev => ({ ...prev, query: term }));
    setSearchQuery(term);
    handleSearch();
  };

  // Tarih filtresi uygula
  const applyDateFilter = (days) => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    setSearchForm(prev => ({
      ...prev,
      date_from: startDate.toISOString(),
      date_to: endDate.toISOString()
    }));
  };

  return (
    <div className="space-y-6">
      {/* Başlık ve Arama Formu */}
      <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
        <h1 className="text-3xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-600 bg-clip-text text-transparent">
          🔍 Forum Arama
        </h1>

        <form onSubmit={handleFormSubmit} className="space-y-4">
          {/* Ana arama çubuğu */}
          <div className="relative">
            <input
              type="text"
              value={searchForm.query}
              onChange={(e) => setSearchForm(prev => ({ ...prev, query: e.target.value }))}
              placeholder="Konular, kullanıcılar veya oyunlarda arama yapın..."
              className="w-full bg-gray-700 border border-gray-600 rounded-xl py-4 px-4 pl-12 pr-32 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300"
            />
            <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl">
              🔍
            </div>
            <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex space-x-2">
              <button
                type="button"
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className="bg-gray-600 hover:bg-gray-500 text-white px-3 py-2 rounded-lg transition-colors text-sm"
                title="Gelişmiş Filtreler"
              >
                ⚙️ Filtre
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? '🔄' : '🔍'}
              </button>
            </div>
          </div>

          {/* Gelişmiş filtreler */}
          {showAdvancedFilters && (
            <div className="bg-gray-700/50 rounded-xl p-4 space-y-4">
              <h3 className="text-lg font-semibold text-white mb-3">Gelişmiş Filtreler</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Oyun filtresi */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Oyun</label>
                  <select
                    value={searchForm.game_id}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, game_id: e.target.value }))}
                    className="w-full bg-gray-600 border border-gray-500 rounded-lg py-2 px-3 text-white"
                  >
                    <option value="">Tüm Oyunlar</option>
                    {filterOptions.games?.map(game => (
                      <option key={game.game_id} value={game.game_id}>{game.name}</option>
                    ))}
                  </select>
                </div>

                {/* Kategori filtresi */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Kategori</label>
                  <select
                    value={searchForm.subtopic}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, subtopic: e.target.value }))}
                    className="w-full bg-gray-600 border border-gray-500 rounded-lg py-2 px-3 text-white"
                  >
                    <option value="">Tüm Kategoriler</option>
                    {filterOptions.subtopics?.map(subtopic => (
                      <option key={subtopic} value={subtopic}>{subtopic}</option>
                    ))}
                  </select>
                </div>

                {/* İçerik türü */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">İçerik Türü</label>
                  <select
                    value={searchForm.content_type}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, content_type: e.target.value }))}
                    className="w-full bg-gray-600 border border-gray-500 rounded-lg py-2 px-3 text-white"
                  >
                    <option value="all">Tümü</option>
                    <option value="topics">Sadece Konular</option>
                    <option value="users">Sadece Kullanıcılar</option>
                  </select>
                </div>

                {/* Sıralama */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Sıralama</label>
                  <select
                    value={searchForm.sort_by}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, sort_by: e.target.value }))}
                    className="w-full bg-gray-600 border border-gray-500 rounded-lg py-2 px-3 text-white"
                  >
                    <option value="relevance">Alakalılık</option>
                    <option value="date">En Yeni</option>
                    <option value="popularity">Popülerlik</option>
                  </select>
                </div>

                {/* Yazar filtresi */}
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Yazar</label>
                  <input
                    type="text"
                    value={searchForm.author}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, author: e.target.value }))}
                    placeholder="Kullanıcı adı..."
                    className="w-full bg-gray-600 border border-gray-500 rounded-lg py-2 px-3 text-white placeholder-gray-400"
                  />
                </div>
              </div>

              {/* Hızlı tarih filtreleri */}
              <div className="flex flex-wrap gap-2 pt-2">
                <span className="text-sm text-gray-300">Hızlı Tarih:</span>
                {[
                  { label: 'Son 24 saat', days: 1 },
                  { label: 'Son hafta', days: 7 },
                  { label: 'Son ay', days: 30 },
                  { label: 'Son 3 ay', days: 90 }
                ].map(filter => (
                  <button
                    key={filter.days}
                    type="button"
                    onClick={() => applyDateFilter(filter.days)}
                    className="bg-gray-600 hover:bg-gray-500 text-white px-3 py-1 rounded-lg text-sm transition-colors"
                  >
                    {filter.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSearchForm(prev => ({ ...prev, date_from: '', date_to: '' }))}
                  className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded-lg text-sm transition-colors"
                >
                  Temizle
                </button>
              </div>
            </div>
          )}
        </form>

        {error && (
          <div className="mt-4 bg-red-900/50 border border-red-500 rounded-lg p-4 text-red-200">
            {error}
          </div>
        )}
      </div>

      {/* Popüler Aramalar - Arama yapılmamışsa göster */}
      {!searchResults.total_count && !loading && (
        <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
          <h2 className="text-xl font-bold mb-4 text-white">🔥 Popüler Aramalar</h2>
          
          {/* Popüler konular */}
          {popularSearches.popular_topics?.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3 text-gray-300">Popüler Konular</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {popularSearches.popular_topics.map((topic, index) => (
                  <button
                    key={index}
                    onClick={() => handlePopularSearch(topic.title)}
                    className="text-left bg-gray-700 hover:bg-gray-600 p-3 rounded-lg transition-colors"
                  >
                    <div className="text-white font-medium">{topic.title}</div>
                    <div className="text-sm text-gray-400">{topic.reply_count} yanıt</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Popüler oyunlar */}
          {popularSearches.popular_games?.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3 text-gray-300">Popüler Oyunlar</h3>
              <div className="flex flex-wrap gap-2">
                {popularSearches.popular_games.map((game, index) => (
                  <button
                    key={index}
                    onClick={() => handlePopularSearch(game.term)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
                  >
                    <span>🎮</span>
                    <span>{game.term}</span>
                    <span className="text-xs bg-blue-800 px-2 py-1 rounded">{game.count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Popüler kategoriler */}
          {popularSearches.popular_categories?.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3 text-gray-300">Popüler Kategoriler</h3>
              <div className="flex flex-wrap gap-2">
                {popularSearches.popular_categories.map((category, index) => (
                  <button
                    key={index}
                    onClick={() => handlePopularSearch(category.term)}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
                  >
                    <span>📁</span>
                    <span>{category.term}</span>
                    <span className="text-xs bg-purple-800 px-2 py-1 rounded">{category.count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Arama Sonuçları */}
      {loading && (
        <div className="text-center py-12">
          <div className="animate-spin w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-300">Arama yapılıyor...</p>
        </div>
      )}

      {!loading && searchResults.total_count > 0 && (
        <div className="space-y-6">
          {/* Arama özeti */}
          <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
            <div className="flex items-center justify-between">
              <div className="text-white">
                <span className="font-semibold">{searchResults.total_count}</span> sonuç bulundu
                {searchForm.query && (
                  <>
                    {' '}"<span className="text-blue-400">{searchForm.query}</span>" için
                  </>
                )}
              </div>
              <div className="text-sm text-gray-400">
                Arama süresi: {searchResults.search_time ? 
                  `${((new Date() - new Date(searchResults.search_time)) / 1000).toFixed(2)}s` : 
                  'Bilinmiyor'
                }
              </div>
            </div>
          </div>

          {/* Konu sonuçları */}
          {searchResults.topics?.length > 0 && (
            <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
              <h2 className="text-xl font-bold mb-4 text-white flex items-center space-x-2">
                <span>📝</span>
                <span>Konular ({searchResults.topics.length})</span>
              </h2>
              
              <div className="space-y-4">
                {searchResults.topics.map((topic) => (
                  <div key={topic.topic_id} className="bg-gray-700 rounded-xl p-4 hover:bg-gray-600 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="px-2 py-1 bg-blue-600 rounded text-xs font-medium">
                            {topic.game_name}
                          </span>
                          <span className="px-2 py-1 bg-purple-600 rounded text-xs font-medium">
                            {topic.subtopic}
                          </span>
                          {topic.sub_subtopic && (
                            <span className="px-2 py-1 bg-green-600 rounded text-xs font-medium">
                              {topic.sub_subtopic}
                            </span>
                          )}
                        </div>
                        
                        <h3 className="text-lg font-semibold text-white mb-2">
                          <div dangerouslySetInnerHTML={{ __html: topic.title_highlighted || topic.title }} />
                        </h3>
                        
                        <div className="text-gray-300 mb-2">
                          <div dangerouslySetInnerHTML={{ __html: topic.content_snippet || topic.content.slice(0, 200) + '...' }} />
                        </div>
                        
                        <div className="flex items-center space-x-4 text-sm text-gray-400">
                          <span>👤 {topic.author}</span>
                          <span>📅 {new Date(topic.created_at).toLocaleDateString('tr-TR')}</span>
                          <span>💬 {topic.reply_count || 0} yanıt</span>
                        </div>
                      </div>
                      
                      {topic.image && (
                        <div className="ml-4 flex-shrink-0">
                          <img 
                            src={topic.image} 
                            alt="Topic" 
                            className="w-16 h-16 object-cover rounded-lg"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Kullanıcı sonuçları */}
          {searchResults.users?.length > 0 && (
            <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700">
              <h2 className="text-xl font-bold mb-4 text-white flex items-center space-x-2">
                <span>👥</span>
                <span>Kullanıcılar ({searchResults.users.length})</span>
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {searchResults.users.map((user) => (
                  <div key={user.user_id} className="bg-gray-700 rounded-xl p-4 hover:bg-gray-600 transition-colors">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold">
                          {user.username[0].toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-white">
                          <div dangerouslySetInnerHTML={{ __html: user.username_highlighted || user.username }} />
                        </h3>
                        <p className="text-sm text-gray-400">
                          Üyelik: {new Date(user.created_at).toLocaleDateString('tr-TR')}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>📝 {user.topic_count || 0} konu</span>
                      <span>💬 {user.reply_count || 0} yanıt</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sonuç bulunamadı */}
      {!loading && searchForm.query && searchResults.total_count === 0 && (
        <div className="bg-gray-800 rounded-2xl p-8 text-center border border-gray-700">
          <div className="text-6xl mb-4">🔍</div>
          <h2 className="text-2xl font-bold mb-2 text-white">Sonuç Bulunamadı</h2>
          <p className="text-gray-400 mb-6">
            "<span className="text-blue-400">{searchForm.query}</span>" için arama sonucu bulunamadı.
          </p>
          <div className="text-sm text-gray-400 space-y-1">
            <p>• Farklı anahtar kelimeler deneyin</p>
            <p>• Daha az spesifik terimler kullanın</p>
            <p>• Yazım hatalarını kontrol edin</p>
            <p>• Filtreleri kaldırmayı deneyin</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;