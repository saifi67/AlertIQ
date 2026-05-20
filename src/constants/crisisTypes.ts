/**
 * Crisis Type Definitions for AlertIQ CIRO
 * Maps crisis types to icons, colors, severity defaults, and descriptions
 */

import { SeverityLevel } from './theme';

export interface CrisisTypeInfo {
  id: string;
  label: string;
  labelUrdu: string;
  icon: string; // Ionicons name
  defaultSeverity: SeverityLevel;
  description: string;
  descriptionUrdu: string;
  keywords: string[];
  keywordsUrdu: string[];
}

export const CrisisTypes: Record<string, CrisisTypeInfo> = {
  flood: {
    id: 'flood',
    label: 'Urban Flooding',
    labelUrdu: 'شہری سیلاب',
    icon: 'water',
    defaultSeverity: 'high',
    description: 'Water accumulation in urban areas causing road blockages and property damage',
    descriptionUrdu: 'شہری علاقوں میں پانی جمع ہونا جس سے سڑکیں بند اور جائیداد کو نقصان',
    keywords: ['flood', 'flooding', 'water', 'submerged', 'waterlogged', 'rain', 'drainage'],
    keywordsUrdu: ['pani', 'selab', 'baarish', 'doob', 'pani bhar gaya', 'nala'],
  },
  heatwave: {
    id: 'heatwave',
    label: 'Heatwave',
    labelUrdu: 'شدید گرمی',
    icon: 'sunny',
    defaultSeverity: 'high',
    description: 'Extreme heat conditions posing health risks to vulnerable populations',
    descriptionUrdu: 'شدید گرمی جو کمزور لوگوں کی صحت کے لیے خطرناک',
    keywords: ['heat', 'heatwave', 'temperature', 'hot', 'sunstroke', 'dehydration'],
    keywordsUrdu: ['garmi', 'loo', 'dhoop', 'tapish', 'garmi ki lahar', 'loo chal rahi'],
  },
  accident: {
    id: 'accident',
    label: 'Road Accident',
    labelUrdu: 'سڑک حادثہ',
    icon: 'car',
    defaultSeverity: 'medium',
    description: 'Vehicle collision or road traffic accident causing injuries or blockages',
    descriptionUrdu: 'گاڑیوں کا ٹکراؤ یا سڑک حادثہ جس سے زخمی یا سڑک بند',
    keywords: ['accident', 'crash', 'collision', 'vehicle', 'traffic', 'injury'],
    keywordsUrdu: ['hadsa', 'takkar', 'gaari', 'accident ho gaya', 'sadak band'],
  },
  infrastructure: {
    id: 'infrastructure',
    label: 'Infrastructure Failure',
    labelUrdu: 'بنیادی ڈھانچے کی ناکامی',
    icon: 'construct',
    defaultSeverity: 'medium',
    description: 'Building collapse, bridge damage, road cave-in, or utility failure',
    descriptionUrdu: 'عمارت گرنا، پل ٹوٹنا، سڑک دھنسنا، یا بجلی/گیس بند',
    keywords: ['collapse', 'bridge', 'building', 'sinkhole', 'power', 'gas', 'infrastructure'],
    keywordsUrdu: ['gir gaya', 'toot gaya', 'bijli', 'gas', 'imarat', 'pul'],
  },
  roadBlock: {
    id: 'roadBlock',
    label: 'Road Blockage',
    labelUrdu: 'سڑک بندش',
    icon: 'warning',
    defaultSeverity: 'low',
    description: 'Road closed due to protest, construction, or other obstructions',
    descriptionUrdu: 'احتجاج، تعمیرات، یا دیگر رکاوٹ کی وجہ سے سڑک بند',
    keywords: ['blocked', 'closed', 'protest', 'dharna', 'construction', 'jam'],
    keywordsUrdu: ['band', 'dharna', 'jam', 'sadak band', 'rasta band', 'traffic jam'],
  },
  fire: {
    id: 'fire',
    label: 'Fire',
    labelUrdu: 'آگ',
    icon: 'flame',
    defaultSeverity: 'critical',
    description: 'Fire outbreak in building, market, or open area',
    descriptionUrdu: 'عمارت، بازار، یا کھلے علاقے میں آگ لگنا',
    keywords: ['fire', 'blaze', 'burning', 'smoke', 'flames'],
    keywordsUrdu: ['aag', 'jalwa', 'dhuwan', 'aag lagi', 'aag lag gayi'],
  },
  earthquake: {
    id: 'earthquake',
    label: 'Earthquake',
    labelUrdu: 'زلزلہ',
    icon: 'pulse',
    defaultSeverity: 'extreme',
    description: 'Seismic activity causing structural damage and potential casualties',
    descriptionUrdu: 'زلزلے سے عمارتوں کو نقصان اور جانی نقصان کا خطرہ',
    keywords: ['earthquake', 'tremor', 'seismic', 'shaking', 'quake'],
    keywordsUrdu: ['zalzala', 'bhuchal', 'hila', 'kamp', 'zalzla aa gaya'],
  },
  gasLeak: {
    id: 'gasLeak',
    label: 'Gas Leak',
    labelUrdu: 'گیس لیک',
    icon: 'cloud',
    defaultSeverity: 'high',
    description: 'Gas pipeline leak posing explosion and health risks',
    descriptionUrdu: 'گیس پائپ لائن لیک جس سے دھماکے اور صحت کا خطرہ',
    keywords: ['gas', 'leak', 'smell', 'pipeline', 'explosion'],
    keywordsUrdu: ['gas', 'leak', 'boo', 'pipeline', 'dhamaka'],
  },
} as const;

export const CrisisTypeList = Object.values(CrisisTypes);

// ─── Signal Sources ───────────────────────────────────────────────
export type SignalSource = 'social_media' | 'weather' | 'traffic' | 'user_report' | 'news' | 'emergency';

export const SignalSourceInfo: Record<SignalSource, { label: string; icon: string; color: string }> = {
  social_media: { label: 'Social Media', icon: 'logo-reddit', color: '#FF4500' },
  weather: { label: 'Weather', icon: 'rainy', color: '#06B6D4' },
  traffic: { label: 'Traffic', icon: 'car', color: '#F59E0B' },
  user_report: { label: 'User Report', icon: 'person', color: '#8B5CF6' },
  news: { label: 'News', icon: 'newspaper', color: '#3B82F6' },
  emergency: { label: 'Emergency', icon: 'medkit', color: '#EF4444' },
};

// ─── Agent Types ──────────────────────────────────────────────────
export type AgentName = 'orchestrator' | 'signal_ingestion' | 'crisis_detection' | 'action_planning' | 'simulation' | 'mock_generator';

export const AgentInfo: Record<AgentName, { label: string; icon: string; color: string; description: string }> = {
  orchestrator: { 
    label: 'Orchestrator', 
    icon: 'git-network', 
    color: '#3B82F6', 
    description: 'Coordinates all agents and manages the crisis response pipeline' 
  },
  signal_ingestion: { 
    label: 'Signal Ingestion', 
    icon: 'download', 
    color: '#06B6D4', 
    description: 'Processes raw signals from social media, weather, and traffic' 
  },
  crisis_detection: { 
    label: 'Crisis Detection', 
    icon: 'scan', 
    color: '#F59E0B', 
    description: 'Identifies anomalies and detects emerging crisis situations' 
  },
  action_planning: { 
    label: 'Action Planning', 
    icon: 'list', 
    color: '#10B981', 
    description: 'Generates coordinated response plans and resource allocation' 
  },
  simulation: { 
    label: 'Simulation', 
    icon: 'play-circle', 
    color: '#8B5CF6', 
    description: 'Simulates execution of response actions and calculates impact' 
  },
  mock_generator: { 
    label: 'Data Generator', 
    icon: 'cube', 
    color: '#F97316', 
    description: 'Generates realistic mock data for crisis scenarios' 
  },
};
