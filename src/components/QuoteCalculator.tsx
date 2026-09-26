import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { submitInquiry } from '../lib/supabase';
import { InquiryFormData, Category } from '../types';
import { Calculator, Send, MessageSquare, CheckCircle2, AlertCircle, Sliders, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface QuoteCalculatorProps {
  categories: Category[];
  whatsappNumber: string;
  orderFormUrl: string;
  preselectedProduct?: string;
  userEmail?: string;
}

const FILAMENTS = [
  { value: 'Matte PLA', label: 'Matte PLA (Black / White / Grey)', rate: 4.0 },
  { value: 'PETG-CF', label: 'PETG Carbon Fiber (High Strength)', rate: 7.5 },
  { value: 'ABS', label: 'ABS Engineering Grade (Heat Resistant)', rate: 5.0 },
  { value: 'Silk PLA', label: 'Silk Dual-Tone (Metallic Shimmer)', rate: 5.5 },
  { value: 'TPU 95A', label: 'Flexible TPU 95A (Shockproof Rubber)', rate: 6.0 },
];

const LAYERS = [
  { value: '0.08mm', label: '0.08mm Ultra Fine (Zero layer lines)' },
  { value: '0.12mm', label: '0.12mm High Detail (Figures & Toys)' },
  { value: '0.16mm', label: '0.16mm Standard (Recommended)' },
  { value: '0.20mm', label: '0.20mm Rapid Prototyping' },
];

export const QuoteCalculator: React.FC<QuoteCalculatorProps> = ({
  categories, whatsappNumber, orderFormUrl, preselectedProduct, userEmail,
}) => {
  const [modelName, setModelName] = useState(preselectedProduct || '');
  const [customerName, setCustomerName] = useState('');
  const [contact, setContact] = useState('');
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug || 'customized');
  const [filament, setFilament] = useState('Matte PLA');
  const [layerHeight, setLayerHeight] = useState('0.16mm');
  const [infill, setInfill] = useState(20);
  const [weightGrams, setWeightGrams] = useState(65);
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ success: boolean; message: string } | null>(null);

  const rate = FILAMENTS.find((f) => f.value === filament)?.rate || 4.0;
  const infillMult = 1 + (infill - 20) * 0.008;
  const materialCost = rate * weightGrams * infillMult;
  const hours = Math.max(1, Math.round((weightGrams / 18) * 10) / 10);
  const total = Math.round(materialCost + 120 + hours * 45);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !contact) return;
    setIsSubmitting(true);
    const payload: InquiryFormData = {
      customer_name: customerName, contact, category_slug: categorySlug,
      service_type: 'Custom 3D Print Quote', filament_choice: filament,
      layer_resolution: layerHeight, infill_percentage: infill,
      model_link_or_details: `Model: ${modelName || 'Custom'} | ${details} | ${weightGrams}g | ${hours}h`,
      estimated_price: total, user_email: userEmail,
    };
    const res = await submitInquiry(payload);
    setIsSubmitting(false);
    setSubmitResult(res);
    if (res.success) {
      try { confetti({ particleCount: 80, spread: 70, origin: { y: 0.65 }, colors: ['#087f76', '#61cbb9', '#d76850', '#ffffff'] }); } catch {}
    }
  };

  const waText = encodeURIComponent(
    `Hello The One Print Hub! 👋\nQuote Request:\n- Name: ${customerName || 'Customer'}\n- Model: ${modelName || 'Custom'}\n- Category: ${categorySlug}\n- Material: ${filament}\n- Infill: ${infill}%\n- Layer: ${layerHeight}\n- Weight: ~${weightGrams}g\n- Est Cost: ₹${total} INR\n- Notes: ${details || 'None'}`
  );

  return (
    <section className="quote-section" id="custom-quote">
      <div className="container">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="section-eyebrow justify-center">
            <Calculator className="w-4 h-4" />
            ALGORITHMIC COST ESTIMATOR
          </div>
          <h2 className="section-title">Instant 3D Print Quotation</h2>
          <p className="section-sub mx-auto text-center mt-3">
            Real-time cost computation based on filament density, layer thickness, and machine hours.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-start">

          {/* ── Config Card ── */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sliders className="w-4 h-4 text-violet-400" />
                  Print Parameters
                </CardTitle>
                <Badge variant="default" className="text-[0.6rem]">LIVE CALC</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">

              <div className="space-y-1.5">
                <Label htmlFor="model-name">Model / Project Name</Label>
                <Input
                  id="model-name"
                  placeholder="e.g. Gym Kettlebell, Jeep Rack, Custom Enclosure…"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="category">Category</Label>
                <Select value={categorySlug} onValueChange={setCategorySlug}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="filament">Filament Grade</Label>
                <Select value={filament} onValueChange={setFilament}>
                  <SelectTrigger id="filament">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FILAMENTS.map((f) => (
                      <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="layer">Layer Resolution</Label>
                <Select value={layerHeight} onValueChange={setLayerHeight}>
                  <SelectTrigger id="layer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LAYERS.map((l) => (
                      <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between font-mono text-xs text-zinc-400">
                  <span>ESTIMATED MASS</span>
                  <span className="text-amber-400 font-bold">{weightGrams}g</span>
                </div>
                <input
                  type="range" min="10" max="500" step="5" value={weightGrams}
                  onChange={(e) => setWeightGrams(Number(e.target.value))}
                  className="w-full accent-violet-500 h-1.5 cursor-pointer"
                />
                <div className="flex justify-between font-mono text-[0.6rem] text-zinc-700">
                  <span>10g Keychain</span><span>150g Organizer</span><span>500g Large</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between font-mono text-xs text-zinc-400">
                  <span>INFILL DENSITY</span>
                  <span className="text-amber-400 font-bold">{infill}% Gyroid</span>
                </div>
                <input
                  type="range" min="10" max="100" step="5" value={infill}
                  onChange={(e) => setInfill(Number(e.target.value))}
                  className="w-full accent-violet-500 h-1.5 cursor-pointer"
                />
              </div>
            </CardContent>
          </Card>

          {/* ── Price + Form ── */}
          <div className="flex flex-col gap-5">

            {/* Live Price */}
            <Card className="bg-card-violet">
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <span className="font-mono text-[0.65rem] text-zinc-600 uppercase tracking-widest">Live Quotation</span>
                  <Badge variant="amber">CALCULATED ESTIMATE</Badge>
                </div>

                <div className="flex items-baseline gap-2 py-2">
                  <span className="price-large">₹{total}</span>
                  <span className="font-mono text-sm text-zinc-500">INR (incl. taxes)</span>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-4 pt-4" style={{ borderTop: '1px solid #dce8e5' }}>
                  {[
                    { label: 'Est Time', val: `~${hours}h` },
                    { label: 'Filament', val: `${weightGrams}g` },
                    { label: 'Location', val: 'Goa' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl p-2.5 text-center"
                      style={{ background: '#f5faf9', border: '1px solid #e0ece9' }}>
                      <div className="font-mono text-[0.58rem] text-zinc-600 uppercase">{s.label}</div>
                      <div className="font-mono text-sm font-bold text-white mt-1">{s.val}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Inquiry Form */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Submit for Manufacturing</CardTitle>
              </CardHeader>
              <CardContent>
                {submitResult && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl mb-4 font-mono text-sm"
                    style={{
                      background: submitResult.success ? '#eaf5f3' : '#fff0eb',
                      border: `1px solid ${submitResult.success ? '#c8e4df' : '#f0c6ba'}`,
                      color: submitResult.success ? '#087f76' : '#a84332',
                    }}>
                    {submitResult.success
                      ? <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      : <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    }
                    {submitResult.message}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="cust-name">Your Name *</Label>
                      <Input id="cust-name" required placeholder="Rahul" value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cust-contact">WhatsApp *</Label>
                      <Input id="cust-contact" required placeholder="+91 98765…" value={contact}
                        onChange={(e) => setContact(e.target.value)} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="details">Project Details / 3D File Link</Label>
                    <Textarea id="details" rows={2}
                      placeholder="Paste your 3D model link or describe the project…"
                      value={details} onChange={(e) => setDetails(e.target.value)} />
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <Button type="submit" variant="default" disabled={isSubmitting} className="flex-1 min-w-[140px]">
                      <Send className="w-4 h-4" />
                      {isSubmitting ? 'Submitting…' : 'Submit Inquiry'}
                    </Button>
                    <Button asChild variant="outline" className="flex-1 min-w-[140px]">
                      <a href={`https://wa.me/${whatsappNumber}?text=${waText}`} target="_blank" rel="noreferrer">
                        <MessageSquare className="w-4 h-4" /> WhatsApp Quote
                      </a>
                    </Button>
                  </div>

                  {orderFormUrl && (
                    <div className="text-center">
                      <a href={orderFormUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-[0.68rem] text-zinc-600 hover:text-violet-400 transition-colors underline underline-offset-4">
                        Or submit via Order Form <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
