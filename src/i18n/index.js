import { settings } from "../data/settings.js";
import { STRINGS } from "./strings.js";

export const tr = (k) => STRINGS[settings.lang][k];
