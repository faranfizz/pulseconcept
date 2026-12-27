import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { FLAVORS } from '@/lib/flavors';
import { pageHead } from '@/lib/page-head';
import { Button } from '@/components/ui/button';
import { useCart } from '@/components/CartProvider';
import { IngredientCutout } from '@/components/IngredientCutout';
export const Route = createFileRoute('/ingredients')({ head: () => pageHead('Ingredients & Nutrition, PULSE', 'Explore the flavour notes and nutrition of every PULSE protein shake.'), component: Ingredients });
function Ingredients() {
 const [active, setActive] = useState(0); const flavor = FLAVORS[active]; const cart = useCart();
 if (!flavor) return null;
 return <main className="pulse-page relative overflow-hidden" data-flavor={flavor.id}>
  <div className="oled-scene pointer-events-none absolute inset-0 opacity-50" />
  <div className="relative mx-auto max-w-6xl">
   <p className="mb-4 text-xs text-flavor">INGREDIENTS & NUTRITION</p>
   <h1 className="page-heading">WHAT'S IN<br /><span className="text-flavor">EACH BOTTLE</span></h1>
   <div role="tablist" aria-label="Flavours" className="mt-8 flex flex-wrap gap-2 border-b border-hairline pb-6">
    {FLAVORS.map((f, i) => <Button role="tab" aria-selected={active === i} key={f.id} variant="ghost" onClick={() => setActive(i)} className={active === i ? 'pulse-control text-flavor' : 'text-ink-muted hover:text-ink'}>{f.name}</Button>)}
   </div>
   <section className="grid items-center gap-8 py-10 md:grid-cols-[1fr_1.15fr]">
    <div className="relative flex h-80 items-center justify-center md:h-[420px]">
     <IngredientCutout image={flavor.ingredientImage} className="absolute left-0 top-2 h-44 w-44 rotate-[-16deg]" />
     <img src={flavor.bottleImage} alt={`PULSE ${flavor.name}`} width={768} height={1024} decoding="async" className="bottle-image relative h-full w-auto object-contain" />
    </div>
    <div>
     <h2 className="font-display text-5xl font-bold uppercase">{flavor.name}</h2>
     <p className="mt-4 text-sm text-ink-muted">{flavor.description}</p>
     <div className="my-7 grid grid-cols-2 sm:grid-cols-4 border-y border-hairline py-5">
      {[[`${flavor.protein}g`, 'Protein'], [`${flavor.caffeine}mg`, 'Caffeine'], [`${flavor.sugar}g`, 'Sugar'], [flavor.calories, 'Calories']].map(([v,l]) => <div key={l} className="border-r border-hairline pr-3 pl-4 first:pl-0 last:border-0"><p className="text-3xl font-bold">{v}</p><p className="mt-1 text-xs text-ink-muted">{l}</p></div>)}
     </div>
     <h3 className="text-xs text-ink-muted">FLAVOUR NOTES</h3><div className="mt-3 flex gap-6">{flavor.notes.map(n => <span key={n} className="text-sm text-flavor">{n}</span>)}</div>
     <p className="mt-6 max-w-md text-xs leading-relaxed text-ink-muted">Nutrition shown is from the current PULSE lineup. Full ingredient lists, serving sizes and allergen information are awaiting confirmation. Flavour notes are not a complete ingredient list.</p>
     <Button title={`Add ${flavor.name} to cart`} aria-label={`Add ${flavor.name} to cart`} size="icon" disabled={cart.loading || cart.busy} className="pulse-control mt-6 size-12 rounded-full" onClick={async () => { if (await cart.change(flavor.id, 1)) toast(`${flavor.name} added`); }}><Plus /></Button>
    </div>
   </section>
  </div>
 </main>;
}
