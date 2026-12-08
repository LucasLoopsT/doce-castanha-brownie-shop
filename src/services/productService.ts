import { supabase } from "@/integrations/supabase/client";
import type { Category, Product, ProductInput } from "@/data/types";

/** Produtos no Lovable Cloud. Leitura pública; escrita só para administradores (regras no banco). */
type Row = { id: string; name: string; description: string; price: number; category: string; image: string; gallery: string[]; available: boolean };
const toProduct = (r: Row): Product => ({ ...r, price: Number(r.price), category: r.category as Category });

const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const productService = {
  async list(): Promise<Product[]> {
    const { data, error } = await supabase.from("products").select("*").order("created_at");
    if (error) throw error;
    return (data as Row[]).map(toProduct);
  },
  async create(input: ProductInput): Promise<Product> {
    const id = `${slug(input.name) || "produto"}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase.from("products").insert({ ...input, id, gallery: input.gallery ?? [] }).select().single();
    if (error) throw error;
    return toProduct(data as Row);
  },
  async update(id: string, input: ProductInput): Promise<Product> {
    const patch = { name: input.name, description: input.description, price: input.price, category: input.category, image: input.image, available: input.available };
    const { data, error } = await supabase.from("products").update(patch).eq("id", id).select().single();
    if (error) throw error;
    return toProduct(data as Row);
  },
  async remove(id: string): Promise<void> {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
  },
};
