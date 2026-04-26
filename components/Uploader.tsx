

import React, { useState, useRef } from 'react';
import { Icon } from './Icon';
import { PhotoType, BackgroundTheme, BrazilianTheme, brazilianThemes, FilterStyle, filterOptions, GenerationMode } from '../types';

interface UploaderProps {
  onGenerate: (files: File[]) => void;
  isLoading: boolean;
  selectedPhotoType: PhotoType;
  onPhotoTypeChange: (type: PhotoType) => void;
  selectedStyles: FilterStyle[];
  onStyleChange: (style: FilterStyle) => void;
  generationMode: GenerationMode;
  onGenerationModeChange: (mode: GenerationMode) => void;
  artisticPoses: boolean;
  onArtisticPosesChange: (enabled: boolean) => void;
  disabled?: boolean;
  selectedBackgroundTheme: BackgroundTheme;
  onBackgroundThemeChange: (theme: BackgroundTheme) => void;
  selectedBrazilianTheme: BrazilianTheme | undefined;
  onBrazilianThemeChange: (theme: BrazilianTheme | undefined) => void;
}

const photoTypes: { id: PhotoType; label: string; icon: 'user' | 'users' | 'child'; text: string }[] = [
    { id: 'individual', label: 'Individual', icon: 'user', text: 'Envie uma foto de corpo inteiro' },
    { id: 'couple', label: 'Casal', icon: 'users', text: 'Envie uma foto de cada pessoa' },
    { id: 'child', label: 'Criança', icon: 'child', text: 'Envie uma foto da criança' },
    { id: 'family', label: 'Família', icon: 'users', text: 'Envie uma foto da família' },
];

const generationModes: { id: GenerationMode; label: string; description: string; icon: 'palette' | 'image' }[] = [
    { id: 'everything', label: 'Mudar Tudo', description: 'Novo cenário e nova roupa', icon: 'palette' },
    { id: 'scenario_only', label: 'Só Cenário', description: 'Novo cenário, mantendo sua roupa', icon: 'image' },
];

const backgroundThemes: { id: BackgroundTheme; label: string; icon: 'location' | 'globe' }[] = [
    { id: 'location', label: 'Minha Localização', icon: 'location' },
    { id: 'brazilian', label: 'Pontos Turísticos', icon: 'globe' },
];

export const Uploader: React.FC<UploaderProps> = ({ 
    onGenerate, 
    isLoading, 
    selectedPhotoType,
    onPhotoTypeChange,
    selectedStyles,
    onStyleChange,
    generationMode,
    onGenerationModeChange,
    artisticPoses,
    onArtisticPosesChange,
    disabled = false,
    selectedBackgroundTheme,
    onBackgroundThemeChange,
    selectedBrazilianTheme,
    onBrazilianThemeChange,
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imagePreview2, setImagePreview2] = useState<string | null>(null);
  const [selectedFile2, setSelectedFile2] = useState<File | null>(null);
  const [error2, setError2] = useState<string | null>(null);
  const fileInputRef2 = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        setError('A foto 1 é muito grande (máx 4MB).');
        return;
      }
      setError(null);
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => { setImagePreview(reader.result as string); };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange2 = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        setError2('A foto 2 é muito grande (máx 4MB).');
        return;
      }
      setError2(null);
      setSelectedFile2(file);
      const reader = new FileReader();
      reader.onloadend = () => { setImagePreview2(reader.result as string); };
      reader.readAsDataURL(file);
    }
  };

  const handleBrazilianThemeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
      const selectedValue = event.target.value;
      if (selectedValue) {
        const [state, city] = selectedValue.split('|');
        onBrazilianThemeChange({ state, city });
      } else {
        onBrazilianThemeChange(undefined);
      }
  };

  const isGenerateButtonDisabled = isLoading || disabled || 
    (selectedBackgroundTheme === 'brazilian' && !selectedBrazilianTheme) ||
    (selectedPhotoType === 'couple' ? (!selectedFile || !selectedFile2) : !selectedFile);

  const handleGenerateClick = () => {
    if (selectedPhotoType === 'couple' && selectedFile && selectedFile2) {
      onGenerate([selectedFile, selectedFile2]);
    } else if (selectedFile) {
      onGenerate([selectedFile]);
    }
  };
  
  const triggerFileSelect = (inputIndex: 1 | 2 = 1) => {
    if (disabled || isLoading) return;
    if (inputIndex === 1) fileInputRef.current?.click();
    else fileInputRef2.current?.click();
  }

  const currentPhotoType = photoTypes.find(pt => pt.id === selectedPhotoType) || photoTypes[0];

  const renderUploaderBox = (index: 1 | 2) => {
    const isFirst = index === 1;
    const preview = isFirst ? imagePreview : imagePreview2;
    const changeHandler = isFirst ? handleFileChange : handleFileChange2;
    const inputRef = isFirst ? fileInputRef : fileInputRef2;
    const text = selectedPhotoType === 'couple' ? `Pessoa ${index}` : currentPhotoType.text;

    return (
      <div 
        onClick={() => triggerFileSelect(index)}
        className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl transition-colors duration-300 h-96 ${preview ? 'border-pink-300' : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50'} ${!disabled && !isLoading ? 'cursor-pointer hover:border-pink-400 dark:hover:border-pink-500' : ''}`}
      >
        <input
          type="file"
          ref={inputRef}
          onChange={changeHandler}
          accept="image/jpeg, image/png, image/webp"
          className="hidden"
          disabled={isLoading || disabled}
        />
        {preview ? (
          <img src={preview} alt={`Preview ${index}`} className="w-full h-full rounded-lg object-contain" />
        ) : (
          <div className="text-center">
            <Icon icon="upload" className="w-12 h-12 mx-auto text-gray-400 dark:text-gray-500" />
            <p className="mt-2 text-lg font-semibold text-gray-700 dark:text-gray-300">{text}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Clique para procurar ou arraste e solte</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`w-full max-w-2xl mx-auto my-8 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 transition-opacity ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      {selectedPhotoType === 'couple' ? (
        <div>
            <p className="text-center text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4">{currentPhotoType.text}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {renderUploaderBox(1)}
                {renderUploaderBox(2)}
            </div>
            {(error || error2) && (
                <div className="text-center mt-2">
                    {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}
                    {error2 && <p className="text-red-500 dark:text-red-400 text-sm">{error2}</p>}
                </div>
            )}
        </div>
      ) : (
        <div>
            {renderUploaderBox(1)}
            {error && <p className="text-red-500 dark:text-red-400 text-sm mt-2 text-center">{error}</p>}
        </div>
      )}
      
      <div className="mt-6">
        <p className="text-sm font-semibold text-gray-600 dark:text-gray-400 text-center mb-3">Para quem são os looks?</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {photoTypes.map(pt => (
                 <button
                    key={pt.id}
                    onClick={() => onPhotoTypeChange(pt.id)}
                    disabled={isLoading || disabled}
                    className={`flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-200 disabled:opacity-50 ${
                    selectedPhotoType === pt.id ? 'border-pink-500 bg-pink-50 dark:bg-pink-900/30 shadow-sm' : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 hover:border-pink-400 dark:hover:border-pink-500'
                    }`}
                >
                    <Icon icon={pt.icon} className={`w-6 h-6 mb-1 ${selectedPhotoType === pt.id ? 'text-pink-600 dark:text-pink-400' : 'text-gray-500 dark:text-gray-400'}`} />
                    <span className={`font-semibold text-sm ${selectedPhotoType === pt.id ? 'text-pink-700 dark:text-pink-300' : 'text-gray-700 dark:text-gray-300'}`}>{pt.label}</span>
                </button>
            ))}
        </div>
      </div>

      <div className="mt-6">
        <p className="text-sm font-semibold text-gray-600 dark:text-gray-400 text-center mb-1">Qual estilo você prefere?</p>
        <p className="text-[10px] text-gray-500 text-center mb-3">Selecione até 2 estilos para combinar</p>
        <div className="flex flex-wrap justify-center gap-2">
            {filterOptions.map(style => (
                 <button
                    key={style.id}
                    onClick={() => onStyleChange(style.id)}
                    disabled={isLoading || disabled}
                    className={`px-4 py-2 rounded-full border-2 text-sm font-semibold transition-all duration-200 disabled:opacity-50 ${
                    selectedStyles.includes(style.id) ? 'border-pink-500 bg-pink-500 text-white shadow-sm' : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:border-pink-400 dark:hover:border-pink-500'
                    }`}
                >
                    {style.label}
                </button>
            ))}
        </div>
      </div>
      
      <div className="mt-6">
        <p className="text-sm font-semibold text-gray-600 dark:text-gray-400 text-center mb-3">O que você quer mudar?</p>
        <div className="grid grid-cols-2 gap-4">
            {generationModes.map(mode => (
                 <button
                    key={mode.id}
                    onClick={() => onGenerationModeChange(mode.id)}
                    disabled={isLoading || disabled}
                    className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all duration-200 disabled:opacity-50 ${
                    generationMode === mode.id ? 'border-pink-500 bg-pink-50 dark:bg-pink-900/30 shadow-sm' : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 hover:border-pink-400 dark:hover:border-pink-500'
                    }`}
                >
                    <Icon icon={mode.icon} className={`w-5 h-5 mb-1 ${generationMode === mode.id ? 'text-pink-600 dark:text-pink-400' : 'text-gray-500 dark:text-gray-400'}`} />
                    <span className={`font-semibold text-sm ${generationMode === mode.id ? 'text-pink-700 dark:text-pink-300' : 'text-gray-700 dark:text-gray-300'}`}>{mode.label}</span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400">{mode.description}</span>
                </button>
            ))}
        </div>
      </div>
      
       <div className="mt-6">
          <p className="text-sm font-semibold text-gray-600 dark:text-gray-400 text-center mb-3">Escolha o cenário</p>
          <div className="grid grid-cols-2 gap-4">
              {backgroundThemes.map(bt => (
                  <button
                      key={bt.id}
                      onClick={() => onBackgroundThemeChange(bt.id)}
                      disabled={isLoading || disabled}
                      className={`flex items-center justify-center p-4 rounded-lg border-2 transition-all duration-200 disabled:opacity-50 ${
                      selectedBackgroundTheme === bt.id ? 'border-pink-500 bg-pink-50 dark:bg-pink-900/30 shadow-sm' : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 hover:border-pink-400 dark:hover:border-pink-500'
                      }`}
                  >
                      <Icon icon={bt.icon} className={`w-5 h-5 mr-2 ${selectedBackgroundTheme === bt.id ? 'text-pink-600 dark:text-pink-400' : 'text-gray-500 dark:text-gray-400'}`} />
                      <span className={`font-semibold text-sm ${selectedBackgroundTheme === bt.id ? 'text-pink-700 dark:text-pink-300' : 'text-gray-700 dark:text-gray-300'}`}>{bt.label}</span>
                  </button>
              ))}
          </div>
           {selectedBackgroundTheme === 'brazilian' && (
              <div className="mt-4">
                  <select
                      value={selectedBrazilianTheme ? `${selectedBrazilianTheme.state}|${selectedBrazilianTheme.city}` : ''}
                      onChange={handleBrazilianThemeChange}
                      disabled={isLoading || disabled}
                      className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-200 focus:ring-pink-500 focus:border-pink-500"
                  >
                      <option value="">Selecione uma cidade</option>
                      {brazilianThemes.map(theme => (
                          <option key={`${theme.state}-${theme.city}`} value={`${theme.state}|${theme.city}`}>
                              {theme.city}, {theme.state}
                          </option>
                      ))}
                  </select>
              </div>
          )}
      </div>

      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <label htmlFor="artistic-toggle" className="flex items-center justify-center cursor-pointer group" tabIndex={0}>
          <div className="relative">
            <input 
              type="checkbox" 
              id="artistic-toggle" 
              className="sr-only peer" 
              checked={artisticPoses} 
              onChange={(e) => onArtisticPosesChange(e.target.checked)} 
              disabled={isLoading || disabled} 
            />
            <div className="block bg-gray-200 dark:bg-gray-600 w-14 h-8 rounded-full transition-colors group-hover:bg-gray-300 dark:group-hover:bg-gray-500 peer-checked:bg-pink-500"></div>
            <div className="dot absolute left-1 top-1 bg-white dark:bg-gray-300 w-6 h-6 rounded-full transition-all duration-300 peer-checked:translate-x-6"></div>
          </div>
          <div className="ml-4 text-left">
            <span className="font-semibold text-gray-700 dark:text-gray-200">Poses Artísticas</span>
            <p className="text-xs text-gray-500 dark:text-gray-400">Ative para looks com poses de modelo.</p>
          </div>
        </label>
      </div>
      
      <div className="mt-6 text-center">
        <button
          onClick={handleGenerateClick}
          disabled={isGenerateButtonDisabled}
          className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3 bg-pink-500 text-white font-bold rounded-full shadow-md hover:bg-pink-600 dark:hover:bg-pink-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 dark:focus:ring-offset-gray-800 transition-all duration-300 disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transform hover:scale-105 disabled:scale-100"
        >
          <Icon icon="palette" className="w-5 h-5 mr-2" />
          Gerar Looks
        </button>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
            A IA identifica seu físico, proporções e tom de pele automaticamente.
        </p>
      </div>
    </div>
  );
};