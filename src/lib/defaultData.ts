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
  hero_subtitle: "Remotely operate professional 3D printers, explore vast model libraries, and print your favorite designs with one tap. Connect with makers, order custom prints, and enjoy seamless 3D printing anywhere.",
  features: [
    { id: '1', title: 'Remote Printer Control', desc: 'Start, stop, and monitor prints from anywhere in the world' },
    { id: '2', title: 'Curated 3D Models', desc: 'Explore thousands of free 3D models and custom designs' },
    { id: '3', title: 'One-Step Printing', desc: 'Lower technical barriers - print in one tap' },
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
    description: "Custom prototypes, personalized gifts, mechanical assemblies & branding pieces",
    display_order: 1
  },
  {
    id: "cat-2",
    slug: "toys",
    name: "TOYS",
    icon: "Gamepad2",
    description: "Articulated action figures, flexi-models, fidget gear & detailed collectibles",
    display_order: 2
  },
  {
    id: "cat-3",
    slug: "keychains",
    name: "KEYCHAINS",
    icon: "KeyRound",
    description: "Miniature gym gear, 20KG kettlebells, shaker bottles & custom name tags",
    display_order: 3
  },
  {
    id: "cat-4",
    slug: "vases",
    name: "VASES",
    icon: "Flower2",
    description: "Parametric spiral vases, Voronoi architectural vessels & modern planters",
    display_order: 4
  },
  {
    id: "cat-5",
    slug: "organizers",
    name: "ORGANIZERS",
    icon: "Layers",
    description: "Architectural fluted multi-tier desk organizers, tray caddies & cable management",
    display_order: 5
  },
  {
    id: "cat-6",
    slug: "puzzles",
    name: "PUZZLES",
    icon: "Puzzle",
    description: "Interlocking brainteasers, mechanical cryptex labyrinth boxes & moving gear cubes",
    display_order: 6
  }
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    category_slug: "keychains",
    name: "Gym Kettlebell 20KG & Shaker Keychains",
    description: "Ultra-tactile miniature gym essentials. Features precision debossed '20KG' text, dumbbell replica, and functional screw-cap dual-tone shaker bottle keychain.",
    image_url: "https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=800&q=80",
    price_inr: 299,
    print_time: "1h 15m",
    filament_type: "Matte Black & Pure White PLA+",
    infill_percentage: 30,
    layer_height: "0.12mm High Detail",
    tags: ["Gym", "Kettlebell", "Fitness", "Keychains"],
    is_featured: true,
    download_available: true
  },
  {
    id: "prod-2",
    category_slug: "organizers",
    name: "Dual-Tier Fluted Architectural Desk Organizer",
    description: "Statement desk caddy with vertical corrugated acoustic fluting, stepped dual storage trays for pens, cards, and daily carry accessories.",
    image_url: "https://images.unsplash.com/photo-1591129841117-3adfd313e34f?auto=format&fit=crop&w=800&q=80",
    price_inr: 799,
    print_time: "5h 40m",
    filament_type: "Matte Carbon Black PLA",
    infill_percentage: 18,
    layer_height: "0.20mm Standard",
    tags: ["Desk", "Organizer", "Minimalist", "Storage"],
    is_featured: true,
    download_available: true
  },
  {
    id: "prod-3",
    category_slug: "customized",
    name: "Jeep 4x4 Mountain Silhouette Wall Key Holder",
    description: "Multi-layered dual-tone wall rack with iconic 7-slot Jeep grille, rugged off-road tires, alpine pine ridge backdrop, and 5 reinforced coat/key hanging pegs.",
    image_url: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80",
    price_inr: 949,
    print_time: "6h 20m",
    filament_type: "PETG Matte Black & Crisp White",
    infill_percentage: 25,
    layer_height: "0.16mm Precision",
    tags: ["Jeep", "Automotive", "WallKeyRack", "Decor"],
    is_featured: true,
    download_available: true
  },
  {
    id: "prod-4",
    category_slug: "toys",
    name: "Miles Morales Articulated Stealth Figurine",
    description: "Highly posable comic-accurate collectible printed with fine 0.12mm layers. Features signature venom strike details and custom display base.",
    image_url: "https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=800&q=80",
    price_inr: 1299,
    print_time: "9h 10m",
    filament_type: "Dual PLA Matte Black & Scarlet",
    infill_percentage: 20,
    layer_height: "0.12mm Ultra Fine",
    tags: ["ActionFigure", "Marvel", "SpiderMan", "Collectible"],
    is_featured: true,
    download_available: false
  },
  {
    id: "prod-5",
    category_slug: "toys",
    name: "Symbiote Venom Dynamic Muscular Sculpture",
    description: "Aggressive dynamic muscle posture sculpture with organic sinew texture and high gloss black obsidian finish. Printed with zero visible layer lines.",
    image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80",
    price_inr: 1499,
    print_time: "11h 30m",
    filament_type: "Gloss Jet Black PolyTerra",
    infill_percentage: 25,
    layer_height: "0.12mm High Precision",
    tags: ["Venom", "Sculpture", "Dynamic", "Art"],
    is_featured: false,
    download_available: false
  },
  {
    id: "prod-6",
    category_slug: "vases",
    name: "Algorithmic Voronoi Mountain Centerpiece",
    description: "Generative organic geometry with porous parametric cellular voids that cast dramatic shadows under direct light. Water-tight dual perimeter wall.",
    image_url: "https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?auto=format&fit=crop&w=800&q=80",
    price_inr: 899,
    print_time: "7h 15m",
    filament_type: "Silk Pearl White / Cool Grey",
    infill_percentage: 100,
    layer_height: "Vase Mode 0.28mm",
    tags: ["Vase", "Voronoi", "Geometric", "Interior"],
    is_featured: true,
    download_available: true
  },
  {
    id: "prod-7",
    category_slug: "puzzles",
    name: "Mechanical Cryptex & Gear Maze Box",
    description: "Interlocking rotary cylinder puzzle. Rotate concentric rings to solve the combination code to slide open the internal hidden compartment.",
    image_url: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=800&q=80",
    price_inr: 649,
    print_time: "4h 50m",
    filament_type: "Tough Matte PLA Graphite Grey",
    infill_percentage: 35,
    layer_height: "0.16mm Low Friction",
    tags: ["Puzzle", "Mechanical", "Brainteaser", "Gadget"],
    is_featured: false,
    download_available: true
  },
  {
    id: "prod-8",
    category_slug: "customized",
    name: "Bespoke Engineering Prototype & Fixture",
    description: "Industrial grade dimensionally verified functional component tailored for production testing, jigs, drone frames, and custom enclosures.",
    image_url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
    price_inr: 1199,
    print_time: "8h 00m",
    filament_type: "Carbon Fiber Reinforced PETG-CF",
    infill_percentage: 50,
    layer_height: "0.20mm High Strength",
    tags: ["Engineering", "Functional", "CarbonFiber", "Prototype"],
    is_featured: true,
    download_available: true
  }
];
