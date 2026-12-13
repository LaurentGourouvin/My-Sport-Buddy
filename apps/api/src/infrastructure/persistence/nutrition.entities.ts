import {
  Column, CreateDateColumn, Entity, Index, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import type { RecipeCategory } from '../../domain/recipe';

/** Ingrédient : ligne Ciqual partagée (userEmail null) ou ingrédient perso d'un utilisateur. */
@Entity('ingredient')
export class IngredientEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index({ unique: true }) @Column({ type: 'int', nullable: true }) ciqualCode!: number | null;
  @Index() @Column({ type: 'varchar', nullable: true }) userEmail!: string | null;
  @Column() name!: string;
  /** Nom normalisé (minuscules, sans accents) pour la recherche. */
  @Column() searchName!: string;
  @Column() category!: string;
  /** Nom et famille en anglais (Ciqual) ; null pour un ingrédient perso. */
  @Column({ type: 'varchar', nullable: true }) nameEn!: string | null;
  @Column({ type: 'varchar', nullable: true }) categoryEn!: string | null;
  @Column({ type: 'real' }) kcal!: number;
  @Column({ type: 'real' }) protein!: number;
  @Column({ type: 'real' }) carbs!: number;
  @Column({ type: 'real' }) fat!: number;
  @Column({ type: 'real', default: 0 }) fiber!: number;
}

@Entity('recipe')
export class RecipeEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index() @Column() userEmail!: string;
  @Column() name!: string;
  @Column({ type: 'varchar', default: 'repas' }) category!: RecipeCategory;
  @Column({ type: 'int', default: 1 }) servings!: number;
  @Column({ type: 'int', nullable: true }) prepMinutes!: number | null;
  @Column({ type: 'text', default: '' }) instructions!: string;
  @OneToMany(() => RecipeItemEntity, (i) => i.recipe, { cascade: true, eager: true }) items!: RecipeItemEntity[];
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}

@Entity('recipe_item')
export class RecipeItemEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => RecipeEntity, (r) => r.items, { onDelete: 'CASCADE', orphanedRowAction: 'delete' }) recipe!: RecipeEntity;
  /** RESTRICT : on ne supprime pas un ingrédient encore utilisé dans une recette. */
  @ManyToOne(() => IngredientEntity, { onDelete: 'RESTRICT', nullable: false }) ingredient!: IngredientEntity;
  @Column() ingredientId!: string;
  @Column({ type: 'real' }) grams!: number;
  @Column({ type: 'int', default: 0 }) position!: number;
}

export const NUTRITION_ENTITIES = [IngredientEntity, RecipeEntity, RecipeItemEntity];
