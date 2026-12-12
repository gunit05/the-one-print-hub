import { SiteSettings, Category, Product } from '../types';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  name: "The One Print Hub",
  tagline: "Remote 3D Printing | Precision Prototyping | Custom Designs | E-Commerce",
  location: "Goa, India",
  badge: "Precision 3D Print Lab",
  instagram: "theoneprinthub",
  order_form_url: "https://forms.gle/the-one-print-hub",
  whatsapp: "919876543210",
  hero_title: "REMOTE 3D PRINTING & MODEL DISCOVERY",
  hero_subtitle: "Remotely operate professional 3D printers, explore model libraries, and print your designs with one tap.",
  features: [
    { id: '1', title: 'Remote Printer Control', desc: 'Start, stop, and monitor prints from anywhere' },
    { id: '2', title: '3D Model Studio', desc: 'Upload models or generate new 3D designs with AI' },
    { id: '3', title: 'One-Step Printing', desc: 'Print in one tap with profile & filament mapping' },
    { id: '4', title: 'Live Timelapse', desc: 'Automatic timelapse videos of your printing process' },
    { id: '5', title: 'Custom Manufacturing', desc: 'Order high-precision custom 3D prints directly' },
  ],
  cta_text: 'Install The One App',
  cta_url: '#',
};

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: "cat-1",
    slug: "customized",
    name: "CUSTOMIZED",
    icon: "Sparkles",
    description: "Custom prototypes, personalized gifts & branding pieces",
    display_order: 1
  },
  {
    id: "cat-2",
    slug: "toys",
    name: "TOYS",
    icon: "Gamepad2",
    description: "Articulated action figures, flexi-models & collectibles",
    display_order: 2
  },
  {
    id: "cat-3",
    slug: "keychains",
    name: "KEYCHAINS",
    icon: "KeyRound",
    description: "Custom keychains & accessories",
    display_order: 3
  },
  {
    id: "cat-4",
    slug: "vases",
    name: "VASES",
    icon: "Flower2",
    description: "Parametric spiral vases & architectural vessels",
    display_order: 4
  },
  {
    id: "cat-5",
    slug: "organizers",
    name: "ORGANIZERS",
    icon: "Layers",
    description: "Desk organizers, tray caddies & cable management",
    display_order: 5
  },
  {
    id: "cat-6",
    slug: "puzzles",
    name: "PUZZLES",
    icon: "Puzzle",
    description: "Mechanical puzzles & moving gear cubes",
    display_order: 6
  }
];

export const DEFAULT_PRODUCTS: Product[] = [];
