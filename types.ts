

export interface Look {
  id: string;
  style: string;
  prompts: string[];
}

export interface WeatherInfo {
  city: string;
  temperature: number;
  description: string;
}

export interface LookImage {
  id: string;
  images: { data: string; mimeType: string }[];
}

export type GenerationMode = 'everything' | 'scenario_only';

export type PhotoType = 'individual' | 'couple' | 'child' | 'family';

export type FilterStyle = 'All' | 'Look Chique' | 'Fashion' | 'Elegante' | 'Vanguardista' | 'Festa' | 'Viagem' | 'Gestante' | 'Promontório' | 'Corporativo' | 'Formatura' | 'Intimista' | 'Executivo' | 'Empresário' | 'Entrevista';

export const filterOptions: { id: FilterStyle; label: string }[] = [
  { id: 'All', label: 'Todos' },
  { id: 'Look Chique', label: 'Look Chique' },
  { id: 'Fashion', label: 'Fashion' },
  { id: 'Elegante', label: 'Elegante' },
  { id: 'Vanguardista', label: 'Vanguarda' },
  { id: 'Festa', label: 'Festa' },
  { id: 'Viagem', label: 'Viagem' },
  { id: 'Gestante', label: '🤰 Gestante' },
  { id: 'Promontório', label: '🎂 Promontório' },
  { id: 'Corporativo', label: '💼 Corporativo' },
  { id: 'Formatura', label: '🎓 Formatura' },
  { id: 'Intimista', label: '🛋️ Intimista' },
  { id: 'Executivo', label: '🤵 Executivo' },
  { id: 'Empresário', label: '👔 Empresário' },
  { id: 'Entrevista', label: '🤝 Entrevista' },
];

export type BackgroundTheme = 'location' | 'brazilian';

export interface BrazilianTheme {
  state: string;
  city: string;
}

export const brazilianThemes: BrazilianTheme[] = [
    { state: 'Acre', city: 'Rio Branco' },
    { state: 'Alagoas', city: 'Maceió' },
    { state: 'Amapá', city: 'Macapá' },
    { state: 'Amazonas', city: 'Manaus' },
    { state: 'Bahia', city: 'Salvador' },
    { state: 'Bahia', city: 'Porto Seguro' },
    { state: 'Ceará', city: 'Fortaleza' },
    { state: 'Ceará', city: 'Jericoacoara' },
    { state: 'Distrito Federal', city: 'Brasília' },
    { state: 'Espírito Santo', city: 'Vitória' },
    { state: 'Goiás', city: 'Goiânia' },
    { state: 'Goiás', city: 'Caldas Novas' },
    { state: 'Maranhão', city: 'São Luís' },
    { state: 'Mato Grosso', city: 'Cuiabá' },
    { state: 'Mato Grosso do Sul', city: 'Bonito' },
    { state: 'Mato Grosso do Sul', city: 'Campo Grande' },
    { state: 'Minas Gerais', city: 'Belo Horizonte' },
    { state: 'Minas Gerais', city: 'Ouro Preto' },
    { state: 'Pará', city: 'Belém' },
    { state: 'Paraíba', city: 'João Pessoa' },
    { state: 'Paraná', city: 'Curitiba' },
    { state: 'Paraná', city: 'Foz do Iguaçu' },
    { state: 'Pernambuco', city: 'Recife' },
    { state: 'Pernambuco', city: 'Porto de Galinhas' },
    { state: 'Piauí', city: 'Teresina' },
    { state: 'Rio de Janeiro', city: 'Rio de Janeiro' },
    { state: 'Rio de Janeiro', city: 'Búzios' },
    { state: 'Rio Grande do Norte', city: 'Natal' },
    { state: 'Rio Grande do Sul', city: 'Porto Alegre' },
    { state: 'Rio Grande do Sul', city: 'Gramado' },
    { state: 'Rondônia', city: 'Porto Velho' },
    { state: 'Roraima', city: 'Boa Vista' },
    { state: 'Santa Catarina', city: 'Florianópolis' },
    { state: 'Santa Catarina', city: 'Balneário Camboriú' },
    { state: 'São Paulo', city: 'São Paulo' },
    { state: 'São Paulo', city: 'Campos do Jordão' },
    { state: 'Sergipe', city: 'Aracaju' },
    { state: 'Tocantins', city: 'Palmas' },
];