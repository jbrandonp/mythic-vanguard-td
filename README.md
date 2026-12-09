# Mythic Vanguard TD — Project Apothica

Prototype de jeu web de tower defense avec collection de héros et progression, sous le nom de projet **Apothica**. L'application utilise Next.js, TypeScript, Tailwind et Prisma. Le code comporte des écrans de jeu et des routes API pour la campagne, les héros, les runes, les guildes, les défis quotidiens et d'autres systèmes. La présence d'une route ne garantit pas qu'un flux soit complet ou prêt pour la production.

## Lancer l'interface

Avec Bun installé, depuis la racine :

```sh
bun install
bun run dev
```

Le serveur de développement écoute sur le port 3000. Les scripts de lint, build et base de données sont définis dans `package.json`; configurez les variables d'environnement et la base locale avant d'exécuter les commandes Prisma.

## Contenu du dépôt

- `src/app/` — application Next.js et routes API.
- `src/components/` — écrans et composants du jeu.
- `prisma/` et `db/` — schéma et fichiers de base de données.
- `upload/` — documents de conception et de production, dont plusieurs versions du GDD/TDD et des plans de sprint.
- `download/` — captures, livrables visuels et ressources de prototype.
- `scripts/`, `examples/`, `mini-services/` — outils et exemples annexes.

Les documents de conception existent en plusieurs versions; désignez une version canonique avant d'ajouter de nouvelles décisions. Les routes IAP/paiement doivent rester en environnement sandbox jusqu'à une revue de sécurité et de conformité. Aucun test ou build n'a été exécuté pour cette mise à jour documentaire.
