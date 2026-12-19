/**
 * Icon registry for all 89 real game/mod/source images under ./assets/icons/.
 * Returns empty string when an action step has no concrete item image.
 */
export const AVAILABLE_PNG_ICONS = new Set([
  "acid", "adv-manual", "alcohol", "alkali", "ammo-10mm", "blender",
  "caffeine", "cartel-handler", "catalyst", "chem-normal", "chem-regulated",
  "chemistry101", "coffee-bean", "contraceptive", "cotton", "cyanide",
  "dealer-card", "dream-dust", "dream_toxin_injector", "dreamcap", "dropper1",
  "energy-battery", "evaporator", "fake-meds", "fentanyl", "filter", "former",
  "fridge", "gambler-coin", "gunpowder", "hotplate", "ia_beer_keg",
  "ia_beer_mug", "kotton_fabric_advanced", "label-printer", "lipid", "manual",
  "metal-ore", "nc_opened_waste", "nc_pu_ampoule", "nc_vitrified_waste",
  "nightmare-dust", "nightmarecap", "nut-fruit", "oxy", "pen_pipette",
  "pipette", "police-file", "police-wanted", "precursor", "pure-water",
  "reducer", "saltpeter", "solvent-module", "spectrometer", "sulfur",
  "tilapia", "uv", "vce_antibiotic", "vce_artificial_meat", "vce_chili",
  "vce_condenser_dry", "vce_crackine_vial", "vce_dynamite", "vce_electrolyzer",
  "vce_fermenter", "vce_fermenter_meat", "vce_gas_canister",
  "vce_gas_canister_h2", "vce_gas_canister_meoh", "vce_gas_canister_mix",
  "vce_gas_canister_no", "vce_hplc", "vce_incapacitant_vial",
  "vce_meat_cells_full", "vce_nitrocellulose", "vce_pu_battery100",
  "vce_reloading_press", "vce_salt_ore", "vce_sep_funnel", "vce_still_water",
  "vce_strain", "vce_strain_frozen", "vce_xinke_leaf", "video-guailun",
  "video-guigui", "video-nagiya", "water-tablet", "wine-bottle",
]);

export const ICON_EXT_MAP = {
  "video-nagiya": "jpg",
  "video-guailun": "jpg",
  "video-guigui": "jpg",
};

const THUMB_ICONS = new Set([
  "video-nagiya",
  "video-guailun",
  "video-guigui",
  "chemistry101",
]);

/**
 * Resolve an icon ID or step object to an <img> element, or "" for text-only steps.
 */
export function iconHTML(stepOrName) {
  const isObj = typeof stepOrName === "object" && stepOrName !== null;
  const name = isObj ? stepOrName.i || stepOrName.icon : stepOrName;
  if (!name || !AVAILABLE_PNG_ICONS.has(name)) return "";

  const ext = ICON_EXT_MAP[name] || "png";
  const cls = THUMB_ICONS.has(name) ? "thumb" : "pix";
  return `<img class="${cls}" src="./assets/icons/${name}.${ext}" alt="" loading="lazy">`;
}
