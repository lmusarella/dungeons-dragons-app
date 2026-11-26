export const SOURCE_FIELDS = {
  classId: ['shared_class_id', 'source_class_id'],
  subclassId: ['shared_subclass_id', 'source_subclass_id'],
  speciesId: ['shared_species_id', 'source_species_id'],
  speciesVariantId: ['shared_species_variant_id', 'source_species_variant_id'],
  backgroundId: ['shared_background_id', 'source_background_id'],
  featIds: ['shared_feat_id', 'source_feat_id'],
  fightingStyleIds: ['shared_fighting_style_id', 'source_fighting_style_id'],
  featureIds: ['parent_feature_id', 'source_feature_id']
};

export const TARGETS = [
  [['granted_feature_id', 'target_feature_id'], 'shared_features', 'feature'],
  [['granted_feat_id', 'target_feat_id'], 'shared_feats', 'feat'],
  [['granted_fighting_style_id', 'target_fighting_style_id'], 'shared_fighting_styles', 'fighting_style'],
  [['granted_spell_id', 'target_spell_id'], 'shared_spells', 'spell'],
  [['granted_item_id', 'target_item_id'], 'shared_items', 'item']
];

export const OPTION_TARGETS = [
  [['shared_feature_id'], 'shared_features'],
  [['shared_fighting_style_id'], 'shared_fighting_styles'],
  [['shared_feat_id'], 'shared_feats'],
  [['shared_spell_id'], 'shared_spells'],
  [['shared_subclass_id'], 'shared_subclasses'],
  [['shared_species_variant_id'], 'shared_species_variants'],
  [['shared_item_id'], 'shared_items'],
  [['shared_creature_id'], 'shared_creatures']
];

export const ORIGINS = [
  [['shared_class_id', 'source_class_id'], 'shared_classes', 'Classe'],
  [['shared_subclass_id', 'source_subclass_id'], 'shared_subclasses', 'Sottoclasse'],
  [['shared_species_id', 'source_species_id'], 'shared_species', 'Specie'],
  [['shared_species_variant_id', 'source_species_variant_id'], 'shared_species_variants', 'Variante di specie'],
  [['shared_background_id', 'source_background_id'], 'shared_backgrounds', 'Background'],
  [['shared_feat_id', 'source_feat_id'], 'shared_feats', 'Talento'],
  [['shared_fighting_style_id', 'source_fighting_style_id'], 'shared_fighting_styles', 'Stile di combattimento'],
  [['parent_feature_id', 'source_feature_id'], 'shared_features', 'Privilegio']
];
