import { zodResolver } from "@hookform/resolvers/zod";
import { ImageUp, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { brandButton } from "@/components/brand/BrandButton";
import { ChoiceGroup, Field, SelectInput, TextArea, TextInput } from "@/components/brand/Field";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CATEGORIES } from "@/data/products";
import { productFormSchema, type ProductFormValues } from "@/data/productForm";
import type { Product } from "@/data/types";

const EMPTY: ProductFormValues = { name: "", description: "", price: "", category: "classicos", image: "", available: true };

export function ProductFormDialog({ open, onOpenChange, product, onSubmit }: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  product: Product | null;
  onSubmit: (v: ProductFormValues) => Promise<void>;
}) {
  const { register, handleSubmit, reset, watch, setValue, setError, formState: { errors, isSubmitting } } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: EMPTY,
  });
  useEffect(() => {
    if (open) reset(product ? { name: product.name, description: product.description, price: product.price.toFixed(2).replace(".", ","), category: product.category, image: product.image, available: product.available } : EMPTY);
  }, [open, product, reset]);

  const image = watch("image");
  const available = watch("available");

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("image", { message: "Escolha um arquivo de imagem" });
    if (file.size > 10_000_000) return setError("image", { message: "Imagem até 10 MB" });
    // Reduz para 900 px em JPEG antes de salvar no banco.
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 900 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      setValue("image", canvas.toDataURL("image/jpeg", 0.82), { shouldValidate: true });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => setError("image", { message: "Não foi possível ler a imagem" });
    img.src = url;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-none border-2 border-primary bg-background sm:max-w-2xl">
        <DialogTitle className="font-display text-2xl uppercase text-primary">{product ? "Editar produto" : "Novo produto"}</DialogTitle>
        <DialogDescription>Campos obrigatórios estão marcados com *.</DialogDescription>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-2 grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
          <div>
            <div className="aspect-square overflow-hidden border-2 border-primary bg-muted">
              {image ? <img src={image} alt="Pré-visualização" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-sm text-muted-foreground">Sem imagem</div>}
            </div>
            <label className={brandButton({ variant: "cream", size: "sm", className: "mt-3 w-full cursor-pointer" })}>
              <ImageUp className="h-4 w-4" /> Enviar imagem
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
          </div>
          <div className="space-y-4">
            <Field label="Nome *" error={errors.name?.message}><TextInput {...register("name")} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Preço (R$) *" error={errors.price?.message}><TextInput {...register("price")} inputMode="decimal" placeholder="12,90" /></Field>
              <Field label="Categoria *" error={errors.category?.message}>
                <SelectInput {...register("category")}>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</SelectInput>
              </Field>
            </div>
            <Field label="Descrição *" error={errors.description?.message}><TextArea {...register("description")} /></Field>
            <Field label="Imagem (URL) *" error={errors.image?.message} hint="Cole um link ou use “Enviar imagem”.">
              <TextInput value={image.startsWith("data:") ? "(imagem enviada)" : image} onChange={(e) => setValue("image", e.target.value, { shouldValidate: true })} placeholder="https://…" />
            </Field>
            <div>
              <span className="mb-1.5 block font-display text-xs uppercase text-primary">Disponibilidade</span>
              <ChoiceGroup label="Disponibilidade" value={available ? "sim" : "nao"} onChange={(v) => setValue("available", v === "sim")} options={[{ value: "sim", label: "Disponível" }, { value: "nao", label: "Esgotado" }]} />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
            <button type="button" className={brandButton({ variant: "cream" })} onClick={() => onOpenChange(false)}>Cancelar</button>
            <button type="submit" disabled={isSubmitting} className={brandButton()}>{isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}{product ? "Salvar alterações" : "Cadastrar produto"}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
