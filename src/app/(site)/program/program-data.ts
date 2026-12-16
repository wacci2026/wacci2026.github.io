// Source: "WACCI Program 2026.xlsx" (Hoja1). Each slot is 15 minutes; `span`
// mirrors the merged cells of the spreadsheet.

export type EventKind =
  | 'keynote'
  | 'oral'
  | 'virtual'
  | 'student'
  | 'break'
  | 'ceremony'
  | 'social'
  | 'empty';

export interface ProgramEvent {
  startTimeOnly?: boolean;
  kind: EventKind;
  /** Short label shown above the name, e.g. "Keynote 1". */
  label?: string;
  /** Speaker name, or the event name for non-talk items. */
  name?: string;
  videoSrc?: string;
  videoQrSrc?: string;
  menuSrc?: string;
  span: number;
}

export interface ProgramDay {
  id: string;
  weekday: string;
  date: string;
  events: ProgramEvent[];
}

export const timeSlots: string[] = [
  '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45',
  '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45',
  '13:00', '13:15', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00',
  '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00',
  '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00',
];

const registration = (span: number): ProgramEvent => ({ kind: 'break', name: 'Registration', span });
const coffee = (span: number): ProgramEvent => ({ kind: 'break', name: 'Coffee break', span });
const lunch = (span: number): ProgramEvent => ({ kind: 'break', name: 'Lunch break (On your own)', span });
const keynote = (n: number, name: string): ProgramEvent => ({ kind: 'keynote', label: `Keynote ${n}`, name, span: 3 });
const oral = (name: string, span = 2): ProgramEvent => ({ kind: 'oral', label: 'Oral talk', name, span });
const virtual = (name: string): ProgramEvent => ({ kind: 'virtual', label: 'Virtual talk', name, span: 2 });
const student = (n: number, name: string): ProgramEvent => ({ kind: 'student', label: `Student ${n}`, name, span: 1 });
const empty = (span: number): ProgramEvent => ({ kind: 'empty', span });

export const programDays: ProgramDay[] = [
  {
    id: 'monday',
    weekday: 'Monday',
    date: 'December 14',
    events: [
      registration(4),
      { kind: 'ceremony', label: 'Opening', name: 'Esteban & Pablo', span: 1 },
      keynote(1, 'Amit Ashok'),
      coffee(2),
      oral('Sebastian Godoy'),
      student(1, 'Exequiel Oliva'),
      oral('Felipe Guzman'),
      lunch(5),
      keynote(2, 'Enrique Tajahuerce'),
      student(2, 'Rodrigo Muñoz'),
      oral('Jorge Bacca'),
      coffee(2),
      oral('Esteban Vera'),
      student(3, 'Danny Luarte'),
      oral('Juan Pablo Staforelli'),
      empty(7),
    ],
  },
  {
    id: 'tuesday',
    weekday: 'Tuesday',
    date: 'December 15',
    events: [
      registration(3),
      keynote(3, 'Kristina Irsch'),
      student(1, 'Diego Garcia-Barajas'),
      coffee(2),
      oral('Edgar Salazar'),
      student(2, 'Luis Toscano'),
      oral('Eduardo Peters'),
      lunch(6),
      {
        kind: 'social',
        label: 'Social activity',
        name: 'Visit to Termas Pucón Indómito (on-site registration required)',
        videoSrc: '/termas/termas_pucon_video.mp4',
        videoQrSrc: '/termas/qr-termas.jpeg',
        span: 18,
      },
      empty(2),
    ],
  },
  {
    id: 'wednesday',
    weekday: 'Wednesday',
    date: 'December 16',
    events: [
      registration(3),
      keynote(4, 'Mauro Dalla Mura'),
      student(1, 'Cristhian Rey Rueda'),
      coffee(2),
      virtual('Demetri Psaltis'),
      student(2, 'Josefa Silva'),
      oral('Nelson Diaz'),
      lunch(6),
      keynote(5, 'Marcus Carlsson'),
      student(3, 'Eduardo Sepulveda'),
      virtual('Rajesh Menon'),
      { kind: 'break', name: 'Coffee break + Poster Session', span: 7 },
      empty(6),
      {
        kind: 'social',
        label: 'Social activity',
        name: 'Gala Dinner',
        menuSrc: '/dinner/dinner.jpeg',
        span: 1,
        startTimeOnly: true,
      },
    ],
  },
  {
    id: 'thursday',
    weekday: 'Thursday',
    date: 'December 17',
    events: [
      registration(3),
      keynote(6, 'Rafael Piestun'),
      student(1, 'Camila Solar'),
      coffee(2),
      oral('Ariel Fernández'),
      oral('Dario Pérez'),
      oral('Hoover Rueda-Chacón'),
      lunch(5),
      keynote(7, 'Julia Alonso'),
      student(3, 'Vladimir Cisternas'),
      { kind: 'ceremony', name: 'Awards ceremony', span: 1 },
      { kind: 'ceremony', label: 'Closure', name: 'Esteban & Pablo', span: 1 },
      empty(14),
    ],
  },
];

// Titles are keyed by presenter. Lookup ignores accents and case.
const talkTitles: Record<string, string> = {
  'Amit Ashok': 'High-contrast Imaging and Sensing at the Quantum Limit',
  'Sebastián Godoy': 'An Overview of Computer Vision for Biomedical & Telecommunication Applications',
  'Exequiel Oliva':
    'Physics-Guided Diffractive Wavefront Coding for Multispectral Extended Depth-of-Field Imaging',
  'Rodrigo Muñoz': 'Progress on Deep Fourier Holographic Wavefront Sensors',
  'Jorge Bacca': 'Algorithms for Modulo HDR and Phase Unwrapping',
  'Danny Luarte':
    'Digital spectral super-resolution analysis of diffuse-reflectance hyperspectral images of pelagic fish under spectral degradation scenarios',
  'Diego Garcia-Barajas':
    'Spatial Grad-Based View Selection for Distilled 3D Gaussian Splatting Reconstruction',
  'Luis Toscano':
    'Temporal Inversion of Dissipated Thermal Traces via Spatiotemporal Dynamics and Conditional Generative Priors',
  'Mauro Dalla Mura': 'RGB-Guided Hyperspectral Super-Resolution',
  'Cristhian Rey Rueda':
    'PenumbraFormer: A Transformer-based Framework for Non-Line-of-Sight Object Tracking with an Active Corner Camera',
  'Josefa Silva':
    'Multimodal Imaging Combining Mueller Matrix Polarimetry and Fluorescence Microscopy',
  'Eduardo Sepulveda':
    'Real-time ultrahigh-speed shearing Shack-Hartmann wavefront sensing for acoustic microbubble dynamics',
  'Camila Solar':
    'Improving Wavefront Reconstruction in Free-Space Optical Communications Through a Deep Learning-Based Pyramid Wavefront Sensor',
  'Dario Pérez':
    'Direct testing of turbulence statistics with kilohertz complex-field reconstruction',
  'Hoover Rueda-Chacón': 'Computational Hyperspectral Thermal Perception',
  'Vladimir Cisternas':
    'Standard Deviation of the Centroid as a Focus Metric for Event Cameras under Different Atmospheric Turbulence Conditions',
  'Felipe Guzmán': 'Neuro-Compressive Imaging',
  'Juan Pablo Staforelli':
    'What the camera cannot see: Inferring hidden variables with simple microscopes, from trapped colloids to pollen grains in Chilean honey',
  'Ariel Fernández':
    'Three Dimensional Reconstruction and Visualization in Computational Mueller Matrix Microscopy',
  'Nelson Díaz': 'Snapshot Imaging and Wavefront Coding in Higher Dimensions',
  'Julia Alonso': 'Quantitative Phase Imaging for Cell Dynamics',
  'Edgar Salazar':
    'X-ray Scattering Imaging: From Coded Imaging to Material Discrimination with K-edge Strategies',
  'Eduardo Peters': 'Event-based phase retrieval',
  'Marcus Carlsson':
    'A Computational Framework for Matrix-free Second-order Optimization, Based on the Bilinear Hessian and Quadratic Envelopes',
  'Kristina Irsch':
    'Towards Quantitative In Vivo Human Microscopy via the Eye: Addressing Motion and Imperfect Transparency',
  'Enrique Tajahuerce': 'Widefield-excitation Two-photon Single-pixel Microscopy',
  'Demetri Psaltis': 'Optical Computing: Past, Present and Future',
};

const normalize = (value: string) =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

const titlesByName = new Map(
  Object.entries(talkTitles).map(([name, title]) => [normalize(name), title]),
);

export const getTalkTitle = (name?: string): string | undefined =>
  name ? titlesByName.get(normalize(name)) : undefined;

