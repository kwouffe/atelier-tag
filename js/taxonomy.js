/**
 * Atelier Tag — Fashion Classification Taxonomy
 * English visual CLIP prompts mapped to clean French fashion metadata & categories.
 */

export const GARMENT_TYPES = [
  // Hauts
  { prompt: 'a photo of a t-shirt or tee', label: 'T-shirt', category: 'Haut' },
  { prompt: 'a photo of a polo shirt with collar', label: 'Polo', category: 'Haut' },
  { prompt: 'a photo of a button-down dress shirt or blouse', label: 'Chemise', category: 'Haut' },
  { prompt: 'a photo of a linen shirt', label: 'Chemise en lin', category: 'Haut' },
  { prompt: 'a photo of a flannel plaid shirt', label: 'Chemise à carreaux', category: 'Haut' },
  { prompt: 'a photo of a knitted sweater or pullover', label: 'Pull', category: 'Haut' },
  { prompt: 'a photo of a striped mariniere breton sweater', label: 'Pull marinière', category: 'Haut' },
  { prompt: 'a photo of a turtleneck sweater', label: 'Pull col roulé', category: 'Haut' },
  { prompt: 'a photo of a cardigan sweater with buttons', label: 'Cardigan / Gilet', category: 'Haut' },
  { prompt: 'a photo of a hoodie sweatshirt with hood', label: 'Sweat à capuche', category: 'Haut' },
  { prompt: 'a photo of a crewneck sweatshirt', label: 'Sweatshirt', category: 'Haut' },
  { prompt: 'a photo of a sleeveless tank top or camisole', label: 'Débardeur / Top', category: 'Haut' },
  { prompt: 'a photo of a feminine blouse or tunic', label: 'Blouse', category: 'Haut' },

  // Manteaux & Vestes
  { prompt: 'a photo of a blue denim trucker jacket', label: 'Veste en jean', category: 'Manteau / Veste' },
  { prompt: 'a photo of a tailored suit blazer jacket', label: 'Blazer', category: 'Manteau / Veste' },
  { prompt: 'a photo of a leather biker jacket or perfecto', label: 'Veste en cuir', category: 'Manteau / Veste' },
  { prompt: 'a photo of a bomber jacket or blouson', label: 'Blouson / Bomber', category: 'Manteau / Veste' },
  { prompt: 'a photo of a padded puffer down jacket', label: 'Doudoune', category: 'Manteau / Veste' },
  { prompt: 'a photo of a long wool coat or overcoat', label: 'Manteau', category: 'Manteau / Veste' },
  { prompt: 'a photo of a beige trench coat', label: 'Trench-coat', category: 'Manteau / Veste' },
  { prompt: 'a photo of a parka or waterproof rain jacket', label: 'Parka / Coupe-vent', category: 'Manteau / Veste' },
  { prompt: 'a photo of a fleece zip jacket or overshirt', label: 'Surchemise / Polaire', category: 'Manteau / Veste' },

  // Robes & Combinaisons
  { prompt: 'a photo of a button-down shirt dress with belt', label: 'Robe chemise', category: 'Robe / Combi' },
  { prompt: 'a photo of a summer casual dress or sundress', label: 'Robe d\'été', category: 'Robe / Combi' },
  { prompt: 'a photo of an elegant evening or cocktail dress', label: 'Robe habillée', category: 'Robe / Combi' },
  { prompt: 'a photo of a knit sweater dress', label: 'Robe pull', category: 'Robe / Combi' },
  { prompt: 'a photo of a jumpsuit or overalls', label: 'Combinaison', category: 'Robe / Combi' },

  // Bas
  { prompt: 'a photo of denim blue jeans trousers', label: 'Jean', category: 'Bas' },
  { prompt: 'a photo of chino or tailored trousers pants', label: 'Pantalon chino / droit', category: 'Bas' },
  { prompt: 'a photo of cargo pants with side pockets', label: 'Pantalon cargo', category: 'Bas' },
  { prompt: 'a photo of sweatpants or jogging trousers', label: 'Jogging', category: 'Bas' },
  { prompt: 'a photo of casual shorts or bermuda shorts', label: 'Short', category: 'Bas' },
  { prompt: 'a photo of a skirt', label: 'Jupe', category: 'Bas' },
  { prompt: 'a photo of athletic leggings or tights', label: 'Legging', category: 'Bas' },

  // Chaussures
  { prompt: 'a photo of sneakers or running shoes', label: 'Baskets / Sneakers', category: 'Chaussures' },
  { prompt: 'a photo of leather boots or ankle boots', label: 'Bottes / Bottines', category: 'Chaussures' },
  { prompt: 'a photo of dress shoes loafers or derbies', label: 'Mocassins / Derbies', category: 'Chaussures' },
  { prompt: 'a photo of sandals or espadrilles', label: 'Sandales', category: 'Chaussures' },

  // Accessoires
  { prompt: 'a photo of a handbag tote bag or backpack', label: 'Sac', category: 'Accessoire' },
  { prompt: 'a photo of a knit scarf or shawl', label: 'Écharpe / Foulard', category: 'Accessoire' },
  { prompt: 'a photo of a baseball cap or beanie hat', label: 'Casquette / Bonnet', category: 'Accessoire' },
  { prompt: 'a photo of a leather belt', label: 'Ceinture', category: 'Accessoire' },
];

export const MATERIALS = [
  { prompt: 'fabric made of cotton jersey or woven cotton', label: 'Coton' },
  { prompt: 'fabric made of rugged indigo denim twill', label: 'Denim / Jean' },
  { prompt: 'fabric made of natural breathable woven linen', label: 'Lin' },
  { prompt: 'fabric made of knitted wool or cashmere', label: 'Laine / Maille' },
  { prompt: 'garment made of smooth leather or suede', label: 'Cuir / Daim' },
  { prompt: 'fabric made of shiny silk or satin', label: 'Soie / Satin' },
  { prompt: 'fabric made of ribbed corduroy velvet', label: 'Velours côtelé' },
  { prompt: 'fabric made of quilted nylon or technical waterproof polyester', label: 'Nylon / Technique' },
  { prompt: 'fabric made of soft fleece or sherpa', label: 'Polaire / Molleton' },
  { prompt: 'fabric made of textured tweed or boucle', label: 'Tweed / Lainage' },
];

export const PATTERNS = [
  { prompt: 'solid plain monochrome fabric', label: 'Uni' },
  { prompt: 'horizontal stripes striped breton pattern', label: 'Rayures' },
  { prompt: 'plaid tartan checkered gingham pattern', label: 'Carreaux' },
  { prompt: 'floral botanical flowers pattern', label: 'Floral' },
  { prompt: 'polka dot spotted pattern', label: 'À pois' },
  { prompt: 'graphic print logo artwork text on shirt', label: 'Imprimé graphique' },
  { prompt: 'heathered melange speckled jersey fabric', label: 'Chiné' },
  { prompt: 'leopard animal print or camouflage pattern', label: 'Imprimé fantaisie' },
];

export const SEASONS = [
  { prompt: 'lightweight breathable clothing for hot summer weather', label: 'Été' },
  { prompt: 'mid-season layering clothing for spring and autumn', label: 'Mi-saison (Printemps / Automne)' },
  { prompt: 'warm thick cozy clothing for cold winter weather', label: 'Hiver' },
  { prompt: 'versatile all-season everyday wardrobe basic clothing', label: 'Toutes saisons' },
];

export const STYLES = [
  { prompt: 'casual relaxed everyday fashion style', label: 'Décontracté' },
  { prompt: 'chic smart-casual parisian minimalist fashion style', label: 'Chic / Minimaliste' },
  { prompt: 'formal business office tailored fashion style', label: 'Formel / Bureau' },
  { prompt: 'urban streetwear trendy oversized fashion style', label: 'Streetwear' },
  { prompt: 'vintage retro classic workwear fashion style', label: 'Vintage / Workwear' },
  { prompt: 'sportswear athletic activewear fitness style', label: 'Sportswear' },
  { prompt: 'bohemian natural romantic summer fashion style', label: 'Bohème' },
];

export const CUTS = [
  { prompt: 'clothing with long sleeves', label: 'Manches longues', applicableTo: ['Haut', 'Manteau / Veste', 'Robe / Combi'] },
  { prompt: 'clothing with short sleeves', label: 'Manches courtes', applicableTo: ['Haut', 'Robe / Combi'] },
  { prompt: 'sleeveless clothing with no sleeves', label: 'Sans manches', applicableTo: ['Haut', 'Robe / Combi'] },
  { prompt: 'fitted slim tailored cut garment', label: 'Coupe ajustée', applicableTo: ['Haut', 'Bas', 'Manteau / Veste', 'Robe / Combi'] },
  { prompt: 'regular straight classic fit garment', label: 'Coupe droite', applicableTo: ['Haut', 'Bas', 'Manteau / Veste', 'Robe / Combi'] },
  { prompt: 'loose relaxed oversized fit garment', label: 'Coupe ample / Oversize', applicableTo: ['Haut', 'Bas', 'Manteau / Veste', 'Robe / Combi'] },
];

export const ALL_CATEGORIES = ['Haut', 'Manteau / Veste', 'Robe / Combi', 'Bas', 'Chaussures', 'Accessoire'];

export function slugifyTag(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Assemble clean deduplicated hashtags from structured garment metadata.
 */
export function generateTagsFromMetadata(meta) {
  const candidates = [];
  if (meta.garmentType) candidates.push(meta.garmentType);
  if (meta.category) candidates.push(meta.category.split(' / ')[0]);
  if (meta.primaryColor) candidates.push(meta.primaryColor);
  if (meta.material) candidates.push(meta.material.split(' / ')[0]);
  if (meta.pattern && meta.pattern !== 'Uni') candidates.push(meta.pattern);
  if (meta.style) candidates.push(meta.style.split(' / ')[0]);
  if (meta.season) {
    const s = meta.season.split(' (')[0];
    candidates.push(s);
  }
  if (meta.cut) candidates.push(meta.cut.split(' / ')[0]);

  const seen = new Set();
  const tags = [];
  for (const c of candidates) {
    const clean = c.trim();
    const key = slugifyTag(clean);
    if (key && !seen.has(key)) {
      seen.add(key);
      tags.push(clean);
    }
  }
  return tags;
}
