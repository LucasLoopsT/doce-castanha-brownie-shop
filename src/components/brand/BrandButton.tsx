import { cva, type VariantProps } from "class-variance-authority";

// Botão "sticker": borda grossa + sombra sólida deslocada, com leve deslocamento ao pressionar.
export const brandButton = cva(
  "inline-flex items-center justify-center gap-2 border-2 border-primary font-display uppercase tracking-wide transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground shadow-block-brown",
        brown: "bg-secondary text-secondary-foreground shadow-block",
        cream: "bg-background text-primary shadow-block",
        ghost: "border-transparent bg-transparent text-primary shadow-none hover:translate-x-0 hover:translate-y-0 hover:underline",
      },
      size: { sm: "h-9 px-3 text-xs", md: "h-11 px-5 text-sm", lg: "h-14 px-7 text-base", icon: "h-10 w-10" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
export type BrandButtonProps = VariantProps<typeof brandButton>;
