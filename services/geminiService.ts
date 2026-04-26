

import { GoogleGenAI, Type, Modality, GenerateContentResponse } from "@google/genai";
import { Look, WeatherInfo, PhotoType, BackgroundTheme, BrazilianTheme, FilterStyle, GenerationMode } from '../types';

/**
 * A simple semaphore implementation to limit concurrency of async operations.
 */
class Semaphore {
  private tasks: { task: () => Promise<any>; resolve: (value: any) => void; reject: (reason?: any) => void; }[] = [];
  private count: number;

  constructor(count: number) {
    this.count = count;
  }

  private schedule() {
    if (this.tasks.length > 0 && this.count > 0) {
      this.count--;
      const { task, resolve, reject } = this.tasks.shift()!;
      
      task()
        .then(resolve)
        .catch(reject)
        .finally(() => {
          this.count++;
          this.schedule();
        });
    }
  }

  public acquire<T>(task: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.tasks.push({ task, resolve, reject });
      this.schedule();
    });
  }
}

// Increased from 2 to 4 for faster image generation
const imageGenerationLimiter = new Semaphore(4);

/**
 * A utility function to retry an async operation with exponential backoff.
 * It now specifically identifies API key errors and throws a custom error for them.
 * @param fn The async function to execute.
 * @param retries Number of retry attempts.
 * @param delay Initial delay in milliseconds.
 * @param finalErrMessage Error message if all retries fail.
 * @returns The result of the async function.
 */
const withRetry = async <T>(
  fn: () => Promise<T>,
  retries = 3,
  delay = 1000,
  finalErrMessage = "A operação falhou após várias tentativas."
): Promise<T> => {
  let lastError: Error | undefined;
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      if (error.name === 'AbortError' || error.message === 'AbortError') {
        throw error;
      }

      if (i < retries - 1) {
          const backoffDelay = delay * Math.pow(2, i) + Math.random() * 1000;
          console.warn(`API call failed with error: "${error.message}". Retrying in ${Math.round(backoffDelay / 1000)}s... (Attempt ${i + 2} of ${retries})`);
          await new Promise(res => setTimeout(res, backoffDelay));
      }
    }
  }
  throw new Error(`${finalErrMessage} Último erro: ${lastError?.message}`);
};


const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

export const getWeatherFromCoordinates = async (lat: number, lon: number): Promise<WeatherInfo> => {
    const apiCall = async () => {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Com base nas coordenadas latitude: ${lat}, longitude: ${lon}, forneça o nome da cidade, a temperatura atual em Celsius e uma breve descrição do tempo (ex: 'Ensolarado', 'Nublado').`,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        city: { type: Type.STRING },
                        temperature: { type: Type.NUMBER },
                        description: { type: Type.STRING },
                    },
                    required: ['city', 'temperature', 'description'],
                }
            },
        });
        const text = response.text;
        return JSON.parse(text);
    };

    try {
        return await withRetry(apiCall, 3, 1000, "Falha ao buscar dados do tempo.");
    } catch (error) {
        console.error("Error fetching weather data:", error);
        // Fallback for persistent errors.
        return { city: "Desconhecida", temperature: 20, description: "Céu limpo" };
    }
};

const getPromptForPhotoType = (
    photoType: PhotoType, 
    weather: WeatherInfo, 
    artisticPoses: boolean,
    backgroundTheme: BackgroundTheme,
    brazilianTheme?: BrazilianTheme,
    preferredStyles?: FilterStyle[],
    generationMode?: GenerationMode
) => {
    let targetAudience = "para a pessoa na imagem fornecida";
    let taskInstruction = "";
    
    switch(photoType) {
        case 'couple':
            targetAudience = "para o casal na imagem fornecida";
            taskInstruction = "Gere exatamente 10 looks COORDENADOS, modernos e chiques para o casal.";
            break;
        case 'child':
            targetAudience = "para a criança na imagem fornecida";
            taskInstruction = "Gere exatamente 10 looks únicos, apropriados para a idade, modernos e confortáveis para a criança. Estime a idade da criança pela foto para guiar a seleção de roupas.";
            break;
        case 'family':
            targetAudience = "para a família na imagem fornecida";
            taskInstruction = "Gere exatamente 10 looks COORDENADOS e harmoniosos para a família. Crie uma identidade para cada membro (ex: 'Pai', 'Mãe', 'Filho', 'Filha') e use-a consistentemente.";
            break;
        case 'individual':
        default:
            targetAudience = "para a pessoa na imagem fornecida";
            taskInstruction = "Gere exatamente 10 looks únicos, modernos e chiques.";
            break;
    }

    if (preferredStyles && preferredStyles.length > 0) {
        const stylesStr = preferredStyles.join(' e ');
        taskInstruction += ` Foque EXCLUSIVAMENTE na fusão dos estilos [${stylesStr}] para TODOS os 10 looks. Crie combinações criativas que mesclem as características de ambos.`;
    }

    let clothingRule = "reimaginar a(s) pessoa(s) da foto com novas roupas e poses em um novo cenário";
    if (generationMode === 'scenario_only') {
        clothingRule = "manter a(s) pessoa(s) da foto com as MESMAS ROUPAS que estão usando na imagem original, mas em novas poses e em um novo cenário";
        taskInstruction = "Gere exatamente 10 descrições que mantenham o estilo da roupa original, mas mudem radicalmente a pose e o cenário.";
    }

    const poseInstruction = artisticPoses
      ? "Para cada look, descreva a roupa em detalhes. Em seguida, crie quatro prompts distintos para gerar imagens de corpo inteiro. Cada prompt deve descrever uma pose de corpo inteiro artística e de alta-costura, como as vistas em editoriais de moda. As quatro poses devem ser radicalmente diferentes entre si e da foto original."
      : "Para cada look, descreva a roupa em detalhes. Em seguida, crie quatro prompts distintos para gerar imagens de corpo inteiro. Cada prompt deve descrever uma pose de corpo inteiro natural e expressiva. As quatro poses devem ser diferentes entre si e da foto original.";

    let backgroundDescription = `O cenário para TODAS as imagens é a cidade de ${weather.city}, refletindo a arquitetura e atmosfera local.`;
    if (backgroundTheme === 'brazilian' && brazilianTheme) {
        backgroundDescription = `O cenário para TODAS as imagens é um ponto turístico famoso em ${brazilianTheme.city}, ${brazilianTheme.state}, Brasil.`;
    }

    const styleAndBackgroundInstruction = `
        **Estilo da Imagem:** Fotografia de moda profissional com qualidade de revista, hiper-realista, 8k, ultra-detalhada. Capturada com uma lente prime de 85mm com abertura f/1.8 para um desfoque de fundo suave e cremoso (bokeh), mantendo o sujeito em foco nítido.
        **Cenário:** ${backgroundDescription}
        **Iluminação:** Iluminação cinematográfica, simulando a "golden hour" (luz suave e dourada do final da tarde). A luz principal deve esculpir suavemente os contornos do rosto e do corpo, com uma luz de preenchimento sutil para minimizar sombras duras, e uma luz de recorte para separar o sujeito do fundo.
        **Composição:** Cores vibrantes, ricas e com gradação de tons cinematográfica. Foco total na pessoa e na roupa, com nitidez impecável nos detalhes do tecido, cabelo e pele. O fundo, embora desfocado, deve ser artisticamente integrado e reconhecível.`;

    const styleCategories = preferredStyles && preferredStyles.length > 0
        ? `da fusão de [${preferredStyles.join(' e ')}]` 
        : "'Look Chique', 'Fashion', 'Elegante', 'Vanguardista', 'Festa', 'Viagem', 'Gestante', 'Promontório', 'Corporativo', 'Formatura', 'Intimista', 'Executivo', 'Empresário' e 'Entrevista'";

    return `
    Sistema: Você é um diretor de fotografia e estilista de IA. Seu objetivo é criar 10 looks distintos e gerar prompts para fotos de moda de corpo inteiro e hiper-realistas ${targetAudience}, adaptados ao clima e cenário escolhidos.

    Solicitação do Usuário:
    - Foto: [Imagem fornecida]
    - Clima para inspirar as roupas: ${weather.temperature}°C, ${weather.description}

    Tarefa:
    **DIRETRIZ CRÍTICA E OBRIGATÓRIA:** O objetivo é ${clothingRule}, **preservando EXATAMENTE as características faciais e físicas**. A nova imagem DEVE ser inconfundivelmente a mesma pessoa. Não altere o formato do rosto, olhos, nariz, boca, tom de pele, tipo de corpo ou cabelo. A fidelidade à imagem original é a prioridade máxima.

    1. Analise a foto para entender as características faciais, tipo de corpo e estilo geral de cada pessoa.
    2. ${taskInstruction} Divida os looks nas seguintes categorias de estilo: ${styleCategories}. Garanta uma variedade balanceada se múltiplos estilos forem solicitados. Você DEVE retornar EXATAMENTE 10 objetos no array principal.
    3. Para cada look, formule uma lista de EXATAMENTE quatro prompts de imagem em uma propriedade chamada 'prompts'. Esses prompts devem instruir uma IA de geração de imagem a criar uma imagem seguindo estas regras estritas:
        a. **Pessoa:** Comece o prompt com: "Baseado na pessoa da foto de referência, gere uma imagem que preserve EXATAMENTE suas características faciais, tipo de corpo e tom de pele...".
        b. **Roupa e Pose:** ${poseInstruction}
        c. **Estilo, Cenário e Iluminação:** Incorpore as seguintes instruções em CADA prompt: ${styleAndBackgroundInstruction}
    4. Retorne toda a saída como um único objeto JSON.
    `;
}


export const generateLookDescriptions = async (
    imageFile: File, 
    weather: WeatherInfo, 
    photoType: PhotoType,
    artisticPoses: boolean,
    backgroundTheme: BackgroundTheme,
    brazilianTheme?: BrazilianTheme,
    preferredStyles?: FilterStyle[],
    generationMode?: GenerationMode
): Promise<Look[]> => {
    const imagePart = await fileToGenerativePart(imageFile);
    
    const fullPrompt = getPromptForPhotoType(photoType, weather, artisticPoses, backgroundTheme, brazilianTheme, preferredStyles, generationMode);

    const apiCall = async () => {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash', // Switched to flash for faster generation
            contents: { parts: [imagePart, { text: fullPrompt }] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            style: { type: Type.STRING },
                            prompts: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.STRING
                                }
                             },
                        },
                        required: ['style', 'prompts'],
                    },
                },
            },
        });

        const jsonText = response.text.trim();
        const looksData: Omit<Look, 'id'>[] = JSON.parse(jsonText);
        return looksData.map((look, index) => ({ ...look, id: `look-${Date.now()}-${index}` }));
    };

    return await withRetry(apiCall, 3, 2000, "Falha ao gerar as descrições dos looks.");
};


export const generateLookImage = async (imageFile: File, prompt: string, signal: AbortSignal): Promise<{ data: string; mimeType: string }> => {
    const imagePart = await fileToGenerativePart(imageFile);
    
    const apiCall = async () => {
        if (signal.aborted) {
            const err = new Error("Operação de geração de imagem abortada.");
            err.name = 'AbortError';
            throw err;
        }
        
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    imagePart,
                    { text: prompt },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        }, { signal }); // Pass AbortSignal to the API call
    
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { data: part.inlineData.data, mimeType: part.inlineData.mimeType };
            }
        }
    
        throw new Error("A geração da imagem falhou ou não retornou dados de imagem.");
    };

    const taskWithRetry = () => withRetry(apiCall, 5, 5000, "Falha ao gerar a imagem.");
    
    return imageGenerationLimiter.acquire(taskWithRetry);
};