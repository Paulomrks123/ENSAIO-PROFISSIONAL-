

import React, { useState, useEffect } from 'react';
import { Uploader } from './components/Uploader';
import { Loader } from './components/Loader';
import LookCard from './components/LookCard';
import { getWeatherFromCoordinates, generateLookDescriptions } from './services/geminiService';
import { Look, WeatherInfo, PhotoType, BackgroundTheme, BrazilianTheme, FilterStyle, filterOptions, GenerationMode } from './types';

type Theme = 'light' | 'dark';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStatus, setLoadingStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [userFile, setUserFile] = useState<File | null>(null);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [lookDescriptions, setLookDescriptions] = useState<Look[]>([]);
  const [selectedStyles, setSelectedStyles] = useState<FilterStyle[]>(['All']);
  const [activeResultsFilter, setActiveResultsFilter] = useState<FilterStyle>('All');
  const [photoType, setPhotoType] = useState<PhotoType>('individual');
  const [generationMode, setGenerationMode] = useState<GenerationMode>('everything');
  const [artisticPoses, setArtisticPoses] = useState<boolean>(false);
  const [theme, setTheme] = useState<Theme>('light');
  const [backgroundTheme, setBackgroundTheme] = useState<BackgroundTheme>('location');
  const [brazilianTheme, setBrazilianTheme] = useState<BrazilianTheme | undefined>(undefined);

  useEffect(() => {
    const root = window.document.documentElement;
    const initialTheme = localStorage.getItem('theme') || 
        (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    
    setTheme(initialTheme as Theme);
    
    if (initialTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    const root = window.document.documentElement;
    setTheme(prevTheme => {
        const newTheme = prevTheme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', newTheme);
        root.classList.toggle('dark', newTheme === 'dark');
        return newTheme;
    });
  };

  const fetchLocationAndWeather = async () => {
    setLoadingStatus('Buscando localização e clima...');
    if (!navigator.geolocation) {
      setError("A geolocalização não é suportada pelo seu navegador.");
      return null;
    }
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
      });
      const { latitude, longitude } = position.coords;
      const weatherData = await getWeatherFromCoordinates(latitude, longitude);
      setWeather(weatherData);
      return weatherData;
    } catch (err: any) {
      console.error("Error getting location or weather:", err);
      setError("Não foi possível obter sua localização. Usando uma localização padrão.");
      const defaultWeather = { city: 'São Paulo', temperature: 22, description: 'Ensolarado' };
      setWeather(defaultWeather);
      return defaultWeather;
    }
  };

  const processLookGeneration = async (files: File[]) => {
    if (isLoading || files.length === 0) return;
    
    const file = files[0]; // For now, we only use the first file, even for couples.

    setIsLoading(true);
    setError(null);
    setUserFile(file);
    setLookDescriptions([]);
    setActiveResultsFilter('All');

    try {
      const weatherData = await fetchLocationAndWeather();
      if (!weatherData) {
          setIsLoading(false);
          return;
      }

      setLoadingStatus('Gerando 10 ideias de looks, cada um com 4 ângulos...');
      const descriptions = await generateLookDescriptions(
          file, 
          weatherData, 
          photoType, 
          artisticPoses, 
          backgroundTheme, 
          brazilianTheme,
          selectedStyles.includes('All') ? undefined : selectedStyles,
          generationMode
      );
      setLookDescriptions(descriptions);
      setLoadingStatus('Finalizando...');

    } catch (err: any) {
      console.error("An error occurred during generation:", err);
      setError(`Ocorreu um erro: ${err.message || 'Por favor, tente novamente.'}`);
    } finally {
      setIsLoading(false);
      setLoadingStatus('');
    }
  };
  
  const filteredLooks = lookDescriptions.filter(look => 
    activeResultsFilter === 'All' || look.style === activeResultsFilter
  );

  const handleStyleSelection = (style: FilterStyle) => {
    setSelectedStyles(prev => {
        if (style === 'All') return ['All'];
        
        const withoutAll = prev.filter(s => s !== 'All');
        
        if (withoutAll.includes(style)) {
            const next = withoutAll.filter(s => s !== style);
            return next.length === 0 ? ['All'] : next;
        }
        
        if (withoutAll.length >= 2) return withoutAll; // Limit to 2
        
        return [...withoutAll, style];
    });
  };

  const renderContent = () => {
     if (!lookDescriptions.length) {
        return (
            <Uploader 
              onGenerate={processLookGeneration} 
              isLoading={isLoading}
              selectedPhotoType={photoType}
              onPhotoTypeChange={setPhotoType}
              selectedStyles={selectedStyles}
              onStyleChange={handleStyleSelection}
              generationMode={generationMode}
              onGenerationModeChange={setGenerationMode}
              artisticPoses={artisticPoses}
              onArtisticPosesChange={setArtisticPoses}
              selectedBackgroundTheme={backgroundTheme}
              onBackgroundThemeChange={setBackgroundTheme}
              selectedBrazilianTheme={brazilianTheme}
              onBrazilianThemeChange={setBrazilianTheme}
            />
        );
     }
     
     return (
        <div>
            <div className="text-center mb-6">
            <button
                onClick={() => { setLookDescriptions([]); setUserFile(null); setSelectedStyles(['All']); setActiveResultsFilter('All'); setError(null); }}
                className="px-6 py-2 bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300 font-semibold rounded-full hover:bg-pink-200 dark:hover:bg-pink-900 transition-colors"
            >
                Começar de Novo
            </button>
            {weather && (
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-4">
                Looks gerados para {weather.city} a {weather.temperature}°C ({weather.description})
                </p>
            )}
            </div>
            
            <div className="flex justify-center items-center space-x-2 sm:space-x-4 mb-8 flex-wrap">
            {filterOptions.map((filter) => (
                <button
                    key={filter.id}
                    onClick={() => setActiveResultsFilter(filter.id)}
                    className={`px-4 py-2 text-sm font-semibold rounded-full border transition-colors duration-200 m-1 ${
                        activeResultsFilter === filter.id
                        ? 'bg-pink-500 text-white border-pink-500 shadow-sm'
                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-600 hover:border-pink-400 dark:hover:border-pink-500 hover:text-pink-600 dark:hover:text-pink-400'
                    }`}
                >
                    {filter.label}
                </button>
            ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
            {userFile && filteredLooks.map((look) => (
                <LookCard 
                    key={look.id} 
                    look={look} 
                    userImageFile={userFile}
                />
            ))}
            </div>

            {filteredLooks.length === 0 && (
            <div className="text-center py-12">
                <p className="text-gray-600 dark:text-gray-300 font-semibold text-lg">Nenhum look encontrado</p>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Tente selecionar um estilo diferente.</p>
            </div>
            )}
        </div>
     )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 font-sans text-gray-800 dark:text-gray-200 transition-colors duration-300">
      {isLoading && <Loader status={loadingStatus} />}
      <header className="relative text-center py-8 md:py-12 bg-white dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-pink-500">
          LookMatch AI
        </h1>
        <p className="mt-2 text-base md:text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Seu estilista virtual. Gere looks com IA a partir da sua foto.
        </p>
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
            <button
            onClick={toggleTheme}
            className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-pink-500"
            aria-label={`Mudar para tema ${theme === 'light' ? 'escuro' : 'claro'}`}
            >
            {theme === 'light' ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
            ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            )}
            </button>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        {error && (
            <div className="max-w-2xl mx-auto bg-red-100 border-l-4 border-red-500 text-red-700 dark:bg-red-900/50 dark:border-red-700 dark:text-red-300 p-4 mb-6 rounded-md" role="alert">
                <p className="font-bold">Erro</p>
                <p>{error}</p>
            </div>
        )}
        
        {renderContent()}
      </main>

      <footer className="text-center p-6 mt-12 bg-white dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400">
              Desenvolvido com Google Gemini. Explore o futuro da moda.
          </p>
      </footer>
    </div>
  );
};

export default App;