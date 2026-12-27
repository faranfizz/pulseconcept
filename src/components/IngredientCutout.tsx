import { cn } from '@/lib/utils';
export function IngredientCutout({ image, className }: { image: string; className?: string }) {
 return <img src={image} alt="" aria-hidden width={512} height={512} draggable={false} className={cn('ingredient-cutout object-contain', className)} />;
}
