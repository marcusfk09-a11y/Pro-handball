import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  Video,
  ClipboardList,
  Dumbbell,
  Users,
  ShieldCheck,
  Sparkles,
  PlayCircle,
  ArrowRight,
  Check,
  X,
  Mail,
  Phone,
} from "lucide-react";

// --- Simple UI primitives (shadcn-like wrappers using Tailwind) ---
const Container = ({ children, className = "" }) => (
  <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>
);
const Card = ({ children, className = "" }) => (
  <div className={`rounded-2xl border border-zinc-200 bg-white shadow-sm ${className}`}>{children}</div>
);
const CardHeader = ({ children, className = "" }) => (
  <div className={`p-5 border-b ${className}`}>{children}</div>
);
const CardTitle = ({ children, className = "" }) => (
  <h3 className={`text-xl font-semibold tracking-tight ${className}`}>{children}</h3>
);
const CardContent = ({ children, className = "" }) => (
  <div className={`p-5 ${className}`}>{children}</div>
);
const CardFooter = ({ children, className = "" }) => (
  <div className={`p-5 border-t ${className}`}>{children}</div>
);
const Button = ({ children, className = "", variant = "primary", ...props }) => {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-offset-2";
  const styles = {
    primary:
      "bg-zinc-900 text-white hover:bg-zinc-800 focus:ring-zinc-800 disabled:bg-zinc-300",
    ghost: "hover:bg-zinc-100",
    outline:
      "border border-zinc-300 hover:bg-zinc-50 text-zinc-900",
  };
  return (
    <button className={`${base} ${styles[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};
const Label = ({ children, htmlFor, className = "" }) => (
  <label htmlFor={htmlFor} className={`text-sm font-medium text-zinc-700 ${className}`}>
    {children}
  </label>
);
const Input = ({ className = "", ...props }) => (
  <input
    className={`w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900 ${className}`}
    {...props}
  />
);
const Textarea = ({ className = "", ...props }) => (
  <textarea
    className={`w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900 ${className}`}
    {...props}
  />
);
const Toggle = ({ checked, onChange }) => (
  <button
    onClick={() => onChange(!checked)}
    className={`h-6 w-10 rounded-full transition ${checked ? "bg-zinc-900" : "bg-zinc-300"}`}
    aria-pressed={checked}
  >
    <span
      className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition ${
        checked ? "translate-x-5" : "translate-x-0.5"
      }`}
    />
  </button>
);

// --- Helper functions ---
const formatDKK = (n) => n.toLocaleString("da-DK", { style: "currency", currency: "DKK" });

const BASE_PRICES = {
  clipAnalysis: 399,
  trainingAddOn: 299,
  teamAnalysis: 1499,
  express24h: 149,
  rush8h: 399,
};

// Discount tiers for multiple clips
function bulkDiscount(numClips) {
  if (numClips >= 10) return 0.15;
  if (numClips >= 5) return 0.1;
  if (numClips >= 3) return 0.05;
  return 0;
}

function calcTotal({ clips, wantsTraining, wantsTeam, speed }) {
  const num = clips.length || 0;
  const base = num * BASE_PRICES.clipAnalysis;
  const addTraining = wantsTraining ? BASE_PRICES.trainingAddOn : 0;
  const addTeam = wantsTeam ? BASE_PRICES.teamAnalysis : 0;
  const speedFee = speed === "rush8h" ? BASE_PRICES.rush8h : speed === "express24h" ? BASE_PRICES.express24h : 0;
  const subtotal = base + addTraining + addTeam + speedFee;
  const discount = subtotal * bulkDiscount(num);
  const total = Math.max(0, subtotal - discount);
  return { subtotal, discount, total };
}

// --- Video thumbnail utility ---
async function getVideoPoster(file) {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.src = url;
      video.muted = true;
      video.addEventListener("loadeddata", () => {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = Math.floor((video.videoHeight / video.videoWidth) * 640) || 360;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          resolve({ url, poster: URL.createObjectURL(blob) });
        }, "image/jpeg");
      });
    } catch (e) {
      resolve({ url: "", poster: "" });
    }
  });
}

// --- Main App ---
export default function App() {
  const [step, setStep] = useState(0);
  const [clips, setClips] = useState([]); // {file, url, poster}
  const [form, setForm] = useState({
    email: "",
    phone: "",
    focus: ["angreb"],
    detail: "elite",
    notes: "",
    wantsTraining: true,
    wantsTeam: false,
    position: "bagspiller",
    equipment: "fuldt fitnesscenter",
    daysPerWeek: 3,
    injuries: "",
    teamName: "",
    teamLevel: "herreliga/senior",
    teamNotes: "",
    speed: "standard",
    consent: true,
  });

  const onFiles = async (files) => {
    const vids = Array.from(files).filter((f) => f.type.startsWith("video/"));
    const enriched = [];
    for (const f of vids) {
      const { url, poster } = await getVideoPoster(f);
      enriched.push({ file: f, url, poster });
    }
    setClips((prev) => [...prev, ...enriched]);
  };

  const price = useMemo(() => calcTotal({
    clips,
    wantsTraining: form.wantsTraining,
    wantsTeam: form.wantsTeam,
    speed: form.speed,
  }), [clips, form.wantsTraining, form.wantsTeam, form.speed]);

  const removeClip = (idx) => setClips((prev) => prev.filter((_, i) => i !== idx));

  const orderJSON = useMemo(() => ({
    customer: { email: form.email, phone: form.phone },
    analysis: {
      focus: form.focus,
      detail: form.detail,
      notes: form.notes,
      speed: form.speed,
    },
    training: form.wantsTraining ? {
      position: form.position,
      daysPerWeek: form.daysPerWeek,
      equipment: form.equipment,
      injuries: form.injuries,
    } : null,
    team: form.wantsTeam ? {
      name: form.teamName,
      level: form.teamLevel,
      notes: form.teamNotes,
    } : null,
    files: clips.map((c) => ({ name: c.file.name, size: c.file.size, type: c.file.type })),
    pricing: price,
    consent: form.consent,
    createdAt: new Date().toISOString(),
  }), [form, clips, price]);

  const downloadOrder = () => {
    const blob = new Blob([JSON.stringify(orderJSON, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `haandbold-analyse-bestilling-${Date.now()}.json`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-white text-zinc-900">
      {/* NAV */}
      <header className="sticky top-0 z-40 border-b bg-white/80 backdrop-blur">
        <Container className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold">Pro Håndboldanalyse</span>
          </div>
          <nav className="hidden gap-6 md:flex">
            <a href="#features" className="text-sm hover:text-zinc-900 text-zinc-600">Funktioner</a>
            <a href="#steps" className="text-sm hover:text-zinc-900 text-zinc-600">Bestil</a>
            <a href="#pricing" className="text-sm hover:text-zinc-900 text-zinc-600">Priser</a>
            <a href="#faq" className="text-sm hover:text-zinc-900 text-zinc-600">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button onClick={() => setStep(1)}>
              <Upload className="h-4 w-4" /> Upload klip
            </Button>
          </div>
        </Container>
      </header>

      {/* HERO */}
      <section className="border-b bg-white">
        <Container className="grid gap-10 py-12 md:grid-cols-2 md:py-20">
          <div className="flex flex-col justify-center">
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-4xl font-bold leading-tight sm:text-5xl"
            >
              Upload. Få eliteanalyse. Implementér træning – alt i én platform.
            </motion.h1>
            <p className="mt-5 text-lg text-zinc-600">
              Vi analyserer dine håndboldklip på elitesegment-niveau (taktik, teknik og beslutningstagning),
              udarbejder skræddersyede styrkeprogrammer og laver komplette holdanalyser.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={() => setStep(1)} className="h-11 px-6 text-base">
                Kom i gang <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" onClick={() => document.getElementById("demo-video")?.scrollIntoView({ behavior: "smooth" })}>
                Se hvordan det virker
              </Button>
            </div>
          </div>
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div className="relative aspect-video w-full bg-black/90">
                <video id="demo-video" className="h-full w-full" controls poster="" preload="metadata">
                  <source src="" />
                </video>
                <div className="absolute inset-0 grid place-items-center text-white">
                  <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2 backdrop-blur">
                    <PlayCircle className="h-5 w-5" />
                    <span className="text-sm">Se eksempel på før/efter-analyse</span>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-zinc-600">
                <ShieldCheck className="h-4 w-4" />
                GDPR-sikker filhåndtering · Privat deling
              </div>
              <div className="text-sm text-zinc-600">Levering: 48t · Express & Rush muligt</div>
            </CardFooter>
          </Card>
        </Container>
      </section>

      {/* FEATURES */}
      <section id="features" className="border-b bg-white">
        <Container className="py-16">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Video, title: "Analyse af videoklip", desc: "Frame-for-frame gennemgang af teknik, timing, taktik og beslutningstagning." },
              { icon: Dumbbell, title: "Styrkeprogram", desc: "Ugeplan tilpasset position, skadeshistorik og kalender." },
              { icon: Users, title: "Holdanalyse", desc: "Systematisk gennemgang: forsvar, angreb, kontraspil og standardsituationer." },
              { icon: ClipboardList, title: "Handlingsplan", desc: "Konkret træningspakke med øvelser og fokusområder til næste uge." },
            ].map((f, i) => (
              <Card key={i} className="p-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-zinc-900 p-2 text-white">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="mb-1">{f.title}</CardTitle>
                    <p className="text-sm text-zinc-600">{f.desc}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* ORDER STEPS */}
      <section id="steps" className="bg-white">
        <Container className="py-16">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold">Bestil analyse</h2>
            <p className="mt-2 text-zinc-600">4 trin: Vælg ydelser · Upload klip · Spørgeskema · Betal</p>
          </div>

          {/* STEPPER */}
          <div className="mb-8 grid grid-cols-4 gap-3">
            {["Vælg ydelser", "Upload klip", "Spørgeskema", "Opsummering"].map((label, i) => (
              <div key={label} className={`rounded-2xl p-3 text-center text-sm ${
                step >= i ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600"
              }`}>
                {label}
              </div>
            ))}
          </div>

          <AnimatePresence mode="popLayout">
            {step === 0 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <Card>
                  <CardHeader>
                    <CardTitle>1) Vælg ydelser</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-6 lg:grid-cols-3">
                    <Card className="p-5">
                      <div className="mb-2 flex items-center gap-2">
                        <Video className="h-5 w-5" />
                        <h4 className="font-semibold">Klipanalyse</h4>
                      </div>
                      <p className="mb-4 text-sm text-zinc-600">{formatDKK(BASE_PRICES.clipAnalysis)} pr. klip (0:30–2:00 min).
                        Bulk-rabat fra 3 klip.</p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Antal klip: {clips.length}</span>
                        <Button variant="outline" onClick={() => setStep(1)}>
                          <Upload className="h-4 w-4" /> Tilføj klip
                        </Button>
                      </div>
                    </Card>

                    <Card className="p-5">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Dumbbell className="h-5 w-5" />
                          <h4 className="font-semibold">Styrkeprogram</h4>
                        </div>
                        <Toggle checked={form.wantsTraining} onChange={(v) => setForm({ ...form, wantsTraining: v })} />
                      </div>
                      <p className="text-sm text-zinc-600">Personligt 7-dages styrkeforløb koblet direkte på dine fund fra videoen.</p>
                    </Card>

                    <Card className="p-5">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5" />
                          <h4 className="font-semibold">Holdanalyse</h4>
                        </div>
                        <Toggle checked={form.wantsTeam} onChange={(v) => setForm({ ...form, wantsTeam: v })} />
                      </div>
                      <p className="text-sm text-zinc-600">Komplet rapport: angreb, forsvar, kontraspil, special teams og nøgletal.</p>
                    </Card>

                    <div className="lg:col-span-3 grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="speed">Leveringshastighed</Label>
                        <div className="mt-2 grid gap-2 sm:grid-cols-3">
                          {[{key:"standard", name:"Standard (48t)", fee:0}, {key:"express24h", name:"Express (24t)", fee:BASE_PRICES.express24h}, {key:"rush8h", name:"Rush (8t)", fee:BASE_PRICES.rush8h}].map((opt)=> (
                            <button key={opt.key} onClick={()=>setForm({...form, speed: opt.key})} className={`rounded-2xl border px-3 py-2 text-sm ${form.speed===opt.key?"border-zinc-900 bg-zinc-900 text-white":"border-zinc-300 hover:bg-zinc-50"}`}>
                              {opt.name}{opt.fee?` · +${formatDKK(opt.fee)}`:""}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-col justify-end">
                        <div className="rounded-2xl bg-zinc-50 p-4">
                          <div className="flex items-center justify-between text-sm"><span>Subtotal</span><span>{formatDKK(price.subtotal)}</span></div>
                          <div className="flex items-center justify-between text-sm"><span>Rabat</span><span>- {formatDKK(price.discount)}</span></div>
                          <div className="mt-2 flex items-center justify-between text-base font-semibold"><span>Estimeret total</span><span>{formatDKK(price.total)}</span></div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button onClick={() => setStep(1)}>Fortsæt</Button>
                  </CardFooter>
                </Card>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <Card>
                  <CardHeader>
                    <CardTitle>2) Upload dine klip</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Dropzone onFiles={onFiles} />

                    {/* Preview grid */}
                    {clips.length > 0 && (
                      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {clips.map((c, idx) => (
                          <div key={idx} className="group relative overflow-hidden rounded-2xl border">
                            <video className="h-48 w-full object-cover" src={c.url} poster={c.poster} controls />
                            <div className="p-3 text-sm">
                              <div className="truncate font-medium">{c.file.name}</div>
                              <div className="text-zinc-600">{(c.file.size/1_000_000).toFixed(2)} MB</div>
                            </div>
                            <button
                              onClick={() => removeClip(idx)}
                              className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-zinc-900 shadow hover:bg-white"
                              aria-label="Fjern klip"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="flex items-center justify-between">
                    <Button variant="outline" onClick={() => setStep(0)}>Tilbage</Button>
                    <Button onClick={() => setStep(2)} disabled={clips.length === 0}>Fortsæt</Button>
                  </CardFooter>
                </Card>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <Card>
                  <CardHeader>
                    <CardTitle>3) Spørgeskema</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-6 lg:grid-cols-2">
                    <div className="space-y-4">
                      <div>
                        <Label>E-mail</Label>
                        <Input type="email" placeholder="din@adresse.dk" value={form.email} onChange={(e)=>setForm({...form, email: e.target.value})} />
                      </div>
                      <div>
                        <Label>Telefon (valgfri)</Label>
                        <Input type="tel" placeholder="+45 ..." value={form.phone} onChange={(e)=>setForm({...form, phone: e.target.value})} />
                      </div>
                      <div>
                        <Label>Analysefokus (vælg én eller flere)</Label>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {["angreb", "forsvar", "målmand", "overgange/kontra", "standardsituationer"].map(tag => (
                            <Tag
                              key={tag}
                              selected={form.focus.includes(tag)}
                              onToggle={() => setForm({
                                ...form,
                                focus: form.focus.includes(tag)
                                  ? form.focus.filter((t) => t !== tag)
                                  : [...form.focus, tag],
                              })}
                            >{tag}</Tag>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label>Detaljeniveau</Label>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {[{k:"basis", n:"Basis"}, {k:"avanceret", n:"Avanceret"}, {k:"elite", n:"Elite"}].map(o => (
                            <button key={o.k} onClick={()=>setForm({...form, detail:o.k})} className={`rounded-2xl border px-3 py-2 text-sm ${form.detail===o.k?"border-zinc-900 bg-zinc-900 text-white":"border-zinc-300 hover:bg-zinc-50"}`}>{o.n}</button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label>Noter til analysen</Label>
                        <Textarea rows={4} placeholder="Beskriv spillere, ønsket fokus (fx fintetiming, stregrelationer, 5:1 kontra 6:0, osv.)" value={form.notes} onChange={(e)=>setForm({...form, notes:e.target.value})} />
                      </div>
                      <div className="flex items-center gap-3">
                        <Toggle checked={form.consent} onChange={(v)=>setForm({...form, consent:v})} />
                        <span className="text-sm text-zinc-700">Jeg giver samtykke til, at materialet bruges til min analyse og lagres sikkert.</span>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {form.wantsTraining && (
                        <Card className="p-4">
                          <div className="mb-2 font-semibold">Styrkeprogram – input</div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <Label>Position</Label>
                              <Input value={form.position} onChange={(e)=>setForm({...form, position:e.target.value})} />
                            </div>
                            <div>
                              <Label>Træningsdage/uge</Label>
                              <Input type="number" min={1} max={7} value={form.daysPerWeek} onChange={(e)=>setForm({...form, daysPerWeek: Number(e.target.value)})} />
                            </div>
                            <div className="sm:col-span-2">
                              <Label>Tilgængeligt udstyr</Label>
                              <Input value={form.equipment} onChange={(e)=>setForm({...form, equipment:e.target.value})} />
                            </div>
                            <div className="sm:col-span-2">
                              <Label>Skader/forbehold</Label>
                              <Textarea rows={3} value={form.injuries} onChange={(e)=>setForm({...form, injuries:e.target.value})} />
                            </div>
                          </div>
                        </Card>
                      )}

                      {form.wantsTeam && (
                        <Card className="p-4">
                          <div className="mb-2 font-semibold">Holdanalyse – input</div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <Label>Holdnavn</Label>
                              <Input value={form.teamName} onChange={(e)=>setForm({...form, teamName:e.target.value})} />
                            </div>
                            <div>
                              <Label>Niveau/turnering</Label>
                              <Input value={form.teamLevel} onChange={(e)=>setForm({...form, teamLevel:e.target.value})} />
                            </div>
                            <div className="sm:col-span-2">
                              <Label>Specifikke ønsker</Label>
                              <Textarea rows={3} value={form.teamNotes} onChange={(e)=>setForm({...form, teamNotes:e.target.value})} />
                            </div>
                          </div>
                        </Card>
                      )}

                      <div className="rounded-2xl bg-zinc-50 p-4">
                        <div className="flex items-center justify-between text-sm"><span>Subtotal</span><span>{formatDKK(price.subtotal)}</span></div>
                        <div className="flex items-center justify-between text-sm"><span>Rabat</span><span>- {formatDKK(price.discount)}</span></div>
                        <div className="mt-2 flex items-center justify-between text-base font-semibold"><span>Estimeret total</span><span>{formatDKK(price.total)}</span></div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex items-center justify-between">
                    <Button variant="outline" onClick={() => setStep(1)}>Tilbage</Button>
                    <Button onClick={() => setStep(3)} disabled={!form.email || !form.consent}>Fortsæt</Button>
                  </CardFooter>
                </Card>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                <Card>
                  <CardHeader>
                    <CardTitle>4) Opsummering & betaling</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 space-y-4">
                      <SummaryRow label="Kunde" value={`${form.email}${form.phone ? " · "+form.phone: ""}`} />
                      <SummaryRow label="Klip" value={`${clips.length} stk`} />
                      <SummaryRow label="Fokus" value={form.focus.join(", ")} />
                      <SummaryRow label="Detaljeniveau" value={form.detail} />
                      <SummaryRow label="Levering" value={form.speed} />
                      {form.wantsTraining && (
                        <SummaryRow label="Styrkeprogram" value={`${form.daysPerWeek} dage/uge, position: ${form.position}`} />
                      )}
                      {form.wantsTeam && (
                        <SummaryRow label="Holdanalyse" value={`${form.teamName || "(ukendt)"} – ${form.teamLevel}`} />
                      )}
                      <div className="rounded-2xl bg-zinc-50 p-4">
                        <div className="flex items-center justify-between text-sm"><span>Subtotal</span><span>{formatDKK(price.subtotal)}</span></div>
                        <div className="flex items-center justify-between text-sm"><span>Rabat</span><span>- {formatDKK(price.discount)}</span></div>
                        <div className="mt-2 flex items-center justify-between text-base font-semibold"><span>Betal nu</span><span>{formatDKK(price.total)}</span></div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <Button className="w-full h-12 text-base" onClick={downloadOrder}>
                        Download ordre (JSON)
                      </Button>
                      <Button className="w-full h-12 text-base" variant="outline" onClick={() => alert("Checkout-integration (Stripe/PayPal) kan tilføjes her.")}>Gå til betaling</Button>
                      <div className="rounded-2xl border p-4 text-sm text-zinc-600">
                        Ved betaling accepterer du vilkår og privatlivspolitik. Vi opbevarer kun dine filer til brug for analysen (maks. 60 dage) og kan slette dem tidligere efter ønske.
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex items-center justify-between">
                    <Button variant="outline" onClick={() => setStep(2)}>Tilbage</Button>
                    <div className="flex items-center gap-3 text-sm text-zinc-600"><Mail className="h-4 w-4" /> Support: support@prohandboldanalyse.dk <span className="mx-1">·</span> <Phone className="h-4 w-4" /> +45 12 34 56 78</div>
                  </CardFooter>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </Container>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-t bg-white">
        <Container className="py-16">
          <h2 className="mb-8 text-center text-3xl font-bold">Priser</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <PriceCard title="Klipanalyse" price={BASE_PRICES.clipAnalysis} features={["Frame-for-frame analyse", "Taktik, teknik, beslutninger", "Konkrete justeringer"]} />
            <PriceCard title="Styrkeprogram" price={BASE_PRICES.trainingAddOn} features={["7-dages plan", "Skadesforebyggelse", "Plyo & power for håndbold"]} />
            <PriceCard title="Holdanalyse" price={BASE_PRICES.teamAnalysis} features={["Angreb, forsvar, kontra", "Nøgletal & tendenser", "Handlingsplan for 4 uger"]} />
          </div>
          <p className="mt-6 text-center text-sm text-zinc-600">* Bulk-rabat: 3+ klip (-5%), 5+ klip (-10%), 10+ klip (-15%).
            Express og Rush tillæg kan tilvælges under bestilling.</p>
        </Container>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t bg-white">
        <Container className="py-16">
          <h2 className="mb-8 text-center text-3xl font-bold">FAQ</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Faq q="Hvilke filtyper accepterer I?" a="Video: MP4, MOV, WEBM (op til 2 GB pr. fil). Flere korte klip er bedre end ét meget langt." />
            <Faq q="Hvordan leveres analysen?" a="Som video med voice-over + skitsebilleder og en skriftlig rapport (PDF)." />
            <Faq q="Kan I lave sæsonplan for styrke?" a="Ja – vi starter med en uges plan koblet til dine fund og kan bygge videre til 4/8/12-ugers forløb." />
            <Faq q="GDPR – hvem kan se mit materiale?" a="Kun dit analyse-team. Vi signer gerne NDA ved behov og sletter materialet på forlangende (standard 60 dage)." />
          </div>
        </Container>
      </section>

      {/* FOOTER */}
      <footer className="border-t bg-white">
        <Container className="flex flex-col items-center justify-between gap-4 py-10 sm:flex-row">
          <p className="text-sm text-zinc-600">© {new Date().getFullYear()} Pro Håndboldanalyse. Alle rettigheder forbeholdes.</p>
          <div className="flex items-center gap-2 text-sm text-zinc-600">
            <a className="hover:text-zinc-900" href="#">Vilkår</a>
            <span>·</span>
            <a className="hover:text-zinc-900" href="#">Privatliv</a>
          </div>
        </Container>
      </footer>
    </div>
  );
}

// --- Subcomponents ---
function Dropzone({ onFiles }) {
  const ref = useRef(null);
  const [isOver, setIsOver] = useState(false);

  const onDrop = (e) => {
    e.preventDefault();
    setIsOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length) onFiles(files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={onDrop}
      className={`grid place-items-center rounded-2xl border-2 border-dashed p-10 text-center ${
        isOver ? "border-zinc-900 bg-zinc-50" : "border-zinc-300"
      }`}
    >
      <input
        ref={ref}
        type="file"
        accept="video/*"
        className="hidden"
        multiple
        onChange={(e) => onFiles(e.target.files)}
      />
      <div className="mx-auto max-w-lg">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-white">
          <Upload className="h-6 w-6" />
        </div>
        <div className="text-lg font-medium">Træk & slip dine videoklip her</div>
        <p className="mt-1 text-sm text-zinc-600">eller
          <button onClick={() => ref.current?.click()} className="mx-1 underline underline-offset-4">vælg filer</button>
          (MP4, MOV, WEBM)</p>
      </div>
    </div>
  );
}

function Tag({ children, selected, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`rounded-2xl border px-3 py-1 text-sm capitalize ${
        selected ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      {selected && <Check className="mr-1 inline h-4 w-4" />} {children}
    </button>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="grid grid-cols-3 items-start gap-4 text-sm">
      <div className="font-medium text-zinc-700">{label}</div>
      <div className="col-span-2 text-zinc-800">{value}</div>
    </div>
  );
}

function PriceCard({ title, price, features }) {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-3xl font-bold">{formatDKK(price)}</div>
        <ul className="space-y-2 text-sm text-zinc-700">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4" /> {f}
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button className="w-full">Vælg</Button>
      </CardFooter>
    </Card>
  );
}

function Faq({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between p-5 text-left">
        <div className="text-base font-medium">{q}</div>
        <div className="text-zinc-400">{open ? "–" : "+"}</div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <div className="px-5 pb-5 text-sm text-zinc-600">{a}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
