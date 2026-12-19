# Atelier Tag

Webapp mobile-first (PWA) hébergée sur GitHub Pages pour photographier un vêtement depuis son téléphone et en déduire automatiquement les métadonnées et tags : **type de vêtement, catégorie, palette de couleurs (noms de mode français + HEX), matière, motif, saison, style et coupe**.

**Démo en ligne :** https://kwouffe.github.io/atelier-tag/

## Fonctionnalités

- **Capture pensée pour mobile** : ouverture directe de l'appareil photo arrière (`capture="environment"`), import depuis la galerie ou visée en direct (`getUserMedia`).
- **Colorimétrie perceptuelle instantanée (< 60 ms)** : isolation automatique du vêtement par segmentation de l'arrière-plan (BFS 4 coins), clustering K-Means++ dans l'espace CIELAB et correspondance sur une palette mode francophone de 60 nuances.
- **IA locale 100 % navigateur (par défaut, sans clé API)** : classification zero-shot via `@huggingface/transformers` (`Xenova/clip-vit-base-patch32` quantifié 8 bits) exécutée dans un Web Worker dédié. Les photos ne quittent jamais votre appareil et le modèle est mis en cache après le premier chargement.
- **Mode Gemini Vision optionnel (BYOK)** : possibilité d'utiliser sa propre clé API Google AI Studio (`gemini-4-hydrogen`, `store: false`) stockée uniquement dans `localStorage` pour des détails enrichis (marque visible, conseils d'entretien, idées d'association).
- **Fiche éditable & Mon Dressing** : édition directe des attributs et des tags, sauvegarde locale dans IndexedDB, recherche & filtrage par catégorie, et export **JSON / CSV**.

## Développement local

Aucun outil de build requis (HTML, CSS et ES Modules natifs) :

```bash
python3 -m http.server 8080
```

Puis ouvrez `http://localhost:8080`.
