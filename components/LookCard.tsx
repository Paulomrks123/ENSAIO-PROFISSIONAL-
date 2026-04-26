

import React, { useState, useEffect, useRef } from 'react';
import { Look, LookImage } from '../types';
import { Icon } from './Icon';
import { generateLookImage } from '../services/geminiService';

const useOnScreen = (options?: IntersectionObserverInit) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isIntersecting, setIntersecting] = useState(false);

  useEffect(() => {
    const element = ref.current;
    const observer = new IntersectionObserver(([entry]) => {
      setIntersecting(entry.isIntersecting);
    }, options);

    if (element) observer.observe(element);
    return () => {
      if (element) observer.unobserve(element);
    };
  }, [options]);

  return [ref, isIntersecting] as const;
};

interface LookCardProps {
  look: Look;
  userImageFile: File;
}

const LookCard: React.FC<LookCardProps> = ({ look, userImageFile }) => {
  const [lookImage, setLookImage] = useState<LookImage | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);
  const [isImageLoaded, setIsImageLoaded] = useState<boolean>(false);
  const [promptsVisible, setPromptsVisible] = useState(false);
  
  const [cardRef, isVisible] = useOnScreen({ rootMargin: '0px 0px 200px 0px' });
  
  const imageGenerationController = useRef<AbortController | null>(null);

  const generateImages = async () => {
    if (lookImage || isGenerating) return;

    imageGenerationController.current?.abort();
    imageGenerationController.current = new AbortController();
    const signal = imageGenerationController.current.signal;

    setIsGenerating(true);
    setImageError(null);
    try {
      const imagePromises = look.prompts.map(prompt => 
          generateLookImage(userImageFile, prompt, signal)
      );
      const generatedImages = await Promise.all(imagePromises);

      if (!signal.aborted) {
        setLookImage({ id: look.id, images: generatedImages });
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error(`Failed to generate images for look ${look.id}`, error);
        
        const errorMessage = error.message || "";
        let userFriendlyError;

        if (errorMessage.includes('RESOURCE_EXHAUSTED') || errorMessage.includes('429')) {
            userFriendlyError = "Limite de solicitações atingido. A IA está sobrecarregada! Por favor, aguarde um minuto e tente novamente.";
        } else {
            userFriendlyError = "Ocorreu uma falha ao gerar a imagem. Tente novamente.";
        }

        setImageError(userFriendlyError);
      }
    } finally {
      setIsGenerating(false);
    }
  };


  useEffect(() => {
    if (isVisible) {
      generateImages();
    }
    
    return () => {
        imageGenerationController.current?.abort();
    }
  }, [isVisible, look, userImageFile]);

  useEffect(() => {
    if (lookImage) {
      const timer = setTimeout(() => setIsImageLoaded(true), 50);
      return () => clearTimeout(timer);
    }
  }, [lookImage]);

  const base64toFile = (base64: string, filename: string, mimeType: string): File => {
    const bstr = atob(base64);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mimeType });
  }

  const handleShare = async () => {
    if (!lookImage || !lookImage.images[currentImageIndex]) return;

    const imageSource = lookImage.images[currentImageIndex];
    const fileName = `LookMatchAI_${look.id}_pose${currentImageIndex + 1}.png`;
    const imageFile = base64toFile(imageSource.data, fileName, imageSource.mimeType);
    
    const shareData = {
      title: 'LookMatch AI',
      text: 'Veja este look que criei com o LookMatch AI!',
      files: [imageFile],
    };

    if (navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error("Erro ao compartilhar:", err);
      }
    } else {
      alert("Seu navegador não suporta o compartilhamento de arquivos. Tente baixar a imagem e compartilhá-la manualmente.");
    }
  };


  const handleDownload = () => {
    if (!lookImage || !lookImage.images[currentImageIndex]) return;
    const imageSource = lookImage.images[currentImageIndex];
    const link = document.createElement('a');
    link.href = `data:${imageSource.mimeType};base64,${imageSource.data}`;
    link.download = `LookMatchAI_${look.id}_pose${currentImageIndex + 1}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderImageContent = () => {
    if (isGenerating) {
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-700 p-4 text-center" role="status" aria-label="Gerando imagem">
          <div className="w-8 h-8 border-2 border-pink-300 border-t-pink-500 rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Criando seu look {look.style}...</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 italic px-2 line-clamp-4">
            "{look.prompts[0]}"
          </p>
        </div>
      );
    }

    if (imageError) {
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-200 dark:bg-gray-600 p-4 text-center">
            <div className="text-red-600 dark:text-red-400 mb-4 text-sm">
                <p className="font-bold mb-1">Não foi possível gerar a imagem</p>
                <p>{imageError}</p>
            </div>
            <button onClick={generateImages} className="px-4 py-2 bg-pink-500 text-white font-bold rounded-full text-sm">
                Tentar Novamente
            </button>
        </div>
      );
    }

    if (lookImage) {
        return (
             <div className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${isImageLoaded ? 'opacity-100' : 'opacity-0'}`}>
                {lookImage.images.map((image, index) => (
                    <img 
                        key={index}
                        src={`data:${image.mimeType};base64,${image.data}`} 
                        alt={`${look.style} look - Pose ${index + 1}`} 
                        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${currentImageIndex === index ? 'opacity-100' : 'opacity-0'}`}
                        loading="lazy" />
                ))}
            </div>
        );
    }
    return null;
  }
  
  return (
    <div ref={cardRef} className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden border border-gray-200 dark:border-gray-700 flex flex-col transition-transform duration-300 hover:shadow-xl hover:-translate-y-1">
      <div className="relative aspect-[3/4] bg-gray-100 dark:bg-gray-700">
        {renderImageContent()}
        <div className="absolute top-3 left-3 bg-black/50 text-white text-xs font-bold px-2 py-1 rounded-full backdrop-blur-sm flex items-center">
          <Icon icon="style" className="w-3 h-3 mr-1" />{look.style}
        </div>
        <div className="absolute top-3 right-3 flex space-x-1">
          {lookImage && lookImage.images.length > 1 && lookImage.images.map((_, index) => (
              <button 
                key={index}
                onClick={() => setCurrentImageIndex(index)} 
                aria-label={`Ver pose ${index + 1}`}
                className={`w-8 h-8 flex items-center justify-center text-xs font-bold rounded-full transition-all duration-200 transform focus:outline-none ${
                    currentImageIndex === index 
                    ? 'bg-white text-pink-600 dark:bg-pink-500 dark:text-white shadow-lg scale-110' 
                    : 'bg-black/40 text-white hover:bg-white/80 hover:text-black dark:hover:text-gray-900 scale-100'
                }`}
              >
                {index + 1}
              </button>
          ))}
        </div>
      </div>
      <div className="p-4 flex-grow flex flex-col justify-between">
        <div>
          <button 
            onClick={() => setPromptsVisible(!promptsVisible)}
            className="flex items-center justify-between w-full text-left text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-pink-600 dark:hover:text-pink-400 py-2"
            aria-expanded={promptsVisible}
          >
            <span>Ver detalhes da inspiração</span>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-5 h-5 transition-transform duration-300 ${promptsVisible ? 'rotate-180' : ''}`}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
            </svg>
          </button>
          {promptsVisible && (
            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 space-y-3 bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg max-h-48 overflow-y-auto"
                 aria-hidden={!promptsVisible}
            >
              {look.prompts.map((prompt, i) => (
                <div key={i}>
                  <p className="font-bold text-gray-600 dark:text-gray-300">Pose {i + 1}:</p>
                  <p className="italic pl-2">{prompt}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center justify-end space-x-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
          <button onClick={handleDownload} disabled={!lookImage || !lookImage.images[currentImageIndex]} aria-label="Baixar" className="p-3 bg-green-500 text-white rounded-full shadow-md hover:bg-green-600 transition-colors transform hover:scale-105 disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:scale-100 disabled:cursor-not-allowed">
            <Icon icon="download" className="w-6 h-6" />
          </button>
          <button onClick={handleShare} disabled={!lookImage || !lookImage.images[currentImageIndex]} aria-label="Compartilhar" className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-800 dark:hover:text-gray-200 transition-colors disabled:text-gray-300 dark:disabled:text-gray-500 disabled:hover:bg-transparent disabled:cursor-not-allowed">
            <Icon icon="share" className="w-5 h-5" />
          </button>
          <button disabled className="p-2 rounded-full text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-700/50 cursor-not-allowed flex items-center text-xs">
            <Icon icon="heart" className="w-5 h-5 mr-1" />
            <span className="font-semibold">Favoritar</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default LookCard;
