import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import { useState } from "react";
import { brandButton } from "@/components/brand/BrandButton";
import { Mascot } from "@/components/brand/Logo";
import { QuantityControl } from "@/components/brand/QuantityControl";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { categoryLabel, formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { useProducts } from "@/store/products";
import { useStoreSettings } from "@/store/settings";

export const Route = createFileRoute("/produto/$id")({
  head: () => ({
    meta: [
      { title: "Produto — Doce Castanha" },
      { name: "description", content: "Brownie artesanal Doce Castanha." },
      { property: "og:title", content: "Produto — Doce Castanha" },
      { property: "og:description", content: "Brownie artesanal Doce Castanha." },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { products, ready } = useProducts();
  const { add } = useCart();
  const { isOpen } = useStoreSettings();
  const navigate = useNavigate();
  const product = products.find((p) => p.id === id);
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  if (!product) {
    return (
      <StoreLayout>
        <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
          {ready ? (
            <>
              <Mascot className="h-32 w-32" />
              <h1 className="mt-6 text-4xl uppercase text-primary">Produto não encontrado</h1>
              <Link to="/" hash="produtos" className={cn(brandButton(), "mt-8")}>Ver produtos</Link>
            </>
          ) : <p className="text-muted-foreground">Carregando…</p>}
        </div>
      </StoreLayout>
    );
  }

  const images = [product.image, ...product.gallery];
  const main = images[active] ?? product.image;

  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-14">
        <Link to="/" hash="produtos" className="inline-flex items-center gap-2 font-display text-sm uppercase text-primary hover:underline"><ArrowLeft className="h-4 w-4" /> Voltar aos produtos</Link>
        <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <div className="relative border-2 border-primary bg-white p-3 shadow-block-brown">
              <img src={main} alt={product.name} className={cn("aspect-square w-full object-cover", product.status !== "disponivel" && "grayscale")} />
            </div>
            <div className="mt-5 flex gap-3">
              {images.map((src, i) => (
                <button key={src + i} type="button" onClick={() => setActive(i)} aria-label={`Ver imagem ${i + 1}`}
                  className={cn("h-20 w-20 overflow-hidden border-2 sm:h-24 sm:w-24", i === active ? "border-secondary ring-2 ring-secondary" : "border-primary opacity-70 hover:opacity-100")}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
          <div className="lg:pt-6">
            <span className="checker-sm inline-block h-3.5 w-24" aria-hidden />
            <p className="mt-4 font-display text-sm uppercase text-secondary">{categoryLabel(product.category)}</p>
            <h1 className="mt-2 text-5xl uppercase text-primary sm:text-6xl">{product.name}</h1>
            <p className="mt-6 inline-block bg-primary px-4 py-2 font-display text-3xl text-primary-foreground">{formatPrice(product.price)}</p>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">{product.description}</p>
            {product.status === "disponivel" ? (
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <QuantityControl value={qty} onChange={setQty} />
                <button type="button" disabled={!isOpen} className={brandButton({ size: "lg" })} onClick={() => { add(product.id, qty); setOpen(true); }}>{isOpen ? "Adicionar ao carrinho" : "Loja fechada"}</button>
              </div>
            ) : (
              <p className="mt-8 inline-block border-2 border-secondary px-4 py-3 font-display uppercase text-secondary">Esgotado no momento</p>
            )}
          </div>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-none border-2 border-primary bg-background shadow-block-brown sm:max-w-md">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center bg-primary text-primary-foreground"><Check /></span>
            <div>
              <DialogTitle className="font-display text-2xl uppercase text-primary">Mandou bem!</DialogTitle>
              <DialogDescription>{qty}× {product.name} no seu carrinho.</DialogDescription>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button type="button" className={brandButton({ variant: "cream" })} onClick={() => { setOpen(false); setQty(1); }}>Continuar comprando</button>
            <button type="button" className={brandButton()} onClick={() => void navigate({ to: "/carrinho" })}>Ir para o carrinho</button>
          </div>
        </DialogContent>
      </Dialog>
    </StoreLayout>
  );
}
