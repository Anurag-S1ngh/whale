"""Per-product economics and weights.

ASSUMPTIONS (stated in the write-up, editable in the app):
- cost_ratio: variable cost to bake one unit (ingredients, energy, packaging) as a share of
  its shelf price. 0.35 is a typical artisan-bakery food-cost ratio; override per product.
- weight_kg: approximate unit weight, used only to convert units of waste into kg.
"""

from __future__ import annotations

DEFAULT_COST_RATIO = 0.35
# Waste penalty as a share of price: disposal, plus the bakery's own wish to waste less.
# 0 = pure profit. 0.5 sits on the flat top of the profit curve while cutting waste hard.
DEFAULT_WASTE_PENALTY = 0.5

# Sold at the counter but not baked; excluded from planning.
NOT_BAKED = {"CAFE OU EAU", "BOISSON 33CL", "THE", "CAFE", "EAU"}
DEFAULT_WEIGHT_KG = 0.15

WEIGHT_KG: dict[str, float] = {
    "TRADITIONAL BAGUETTE": 0.25,
    "BAGUETTE": 0.25,
    "BANETTE": 0.25,
    "CEREAL BAGUETTE": 0.25,
    "CROISSANT": 0.06,
    "PAIN AU CHOCOLAT": 0.07,
    "SPECIAL BREAD": 0.40,
    "FORMULE SANDWICH": 0.30,
    "TARTELETTE": 0.10,
    "BOULE 400G": 0.40,
    "CAMPAGNE": 0.40,
    "COOKIE": 0.08,
    "ECLAIR": 0.08,
    "VIK BREAD": 0.40,
    "COMPLET": 0.40,
    "FICELLE": 0.125,
    "MOISSON": 0.40,
    "BANETTINE": 0.125,
    "BOULE 200G": 0.20,
    "PAIN BANETTE": 0.40,
    "SANDWICH COMPLET": 0.25,
    "PAIN AUX RAISINS": 0.09,
    "PAIN": 0.40,
    "KOUIGN AMANN": 0.10,
    "CROISSANT AMANDES": 0.09,
}


def weight_kg(article: str) -> float:
    return WEIGHT_KG.get(article, DEFAULT_WEIGHT_KG)
