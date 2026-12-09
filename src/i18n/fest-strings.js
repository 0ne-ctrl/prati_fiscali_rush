// The festivals' words (world/festivals.js): the strings that read differently while one is on. At Carnevale the
// frappe take the maritozzo's place on the road, on Ferragosto the grattachecca does; on the Natale di Roma only
// the greeting changes. tr() looks here (for the festival on now) before strings.js. Every key here re-words one
// that exists, in both languages (tests/extras.test.js).
export const FEST_STRINGS = {
  carnevale: {
    it: {
      where: "Buon Carnevale da Roma!",
      c3: "Tre cacche sul vetro e hai finito. Prendi una <b>spugna</b> per pulirne una, le <b>frappe</b> valgono +50 e una pausa merenda.",
      h_cornettoT: "Frappe",
      h_cornetto:
        "<b>+50</b> e <b>pausa frappe</b>: per 6 secondi gli uccelli sgranocchiano e non sganciano. Il traffico però fa ancora male.",
      d_magnet: "Attira monete, spugne e frappe nella tua corsia, sempre più da lontano.",
      ev_cornetto: "Frappe",
      caffePop: "PAUSA FRAPPE!",
      caffeSub: "I PICCIONI SGRANOCCHIANO",
      mzRow: "Frappe",
      i_caffe: "FRAPPE",
      hornShoo: "OGNI SCHERZO VALE!",
    },
    en: {
      where: "Happy Carnevale from Rome!",
      c3: "Three splats on the glass and you're done. Grab a <b>sponge</b> to clean one off, <b>frappe</b> for +50 and a snack break.",
      h_cornettoT: "Frappe",
      h_cornetto:
        "<b>+50</b> and a <b>frappe break</b>: for 6 seconds the birds munch fried pastry and drop nothing. Traffic still hurts, though.",
      d_magnet: "Pulls coins, sponges and frappe in your lane, from further away each level.",
      ev_cornetto: "Frappe",
      caffePop: "FRAPPE BREAK!",
      caffeSub: "THE BIRDS ARE MUNCHING",
      mzRow: "Frappe",
      i_caffe: "FRAPPE",
      hornShoo: "IT'S CARNEVALE!",
    },
  },
  ferragosto: {
    it: {
      where: "Buon Ferragosto da Roma!",
      c3: "Tre cacche sul vetro e hai finito. Prendi una <b>spugna</b> per pulirne una, una <b>grattachecca</b> vale +50 e una pausa al fresco.",
      h_cornettoT: "Grattachecca",
      h_cornetto:
        "<b>+50</b> e <b>pausa grattachecca</b>: per 6 secondi gli uccelli si rinfrescano e non sganciano. Il traffico però fa ancora male (quel poco che c'è).",
      d_magnet: "Attira monete, spugne e grattachecche nella tua corsia, sempre più da lontano.",
      ev_cornetto: "Grattachecca",
      caffePop: "PAUSA GRATTACHECCA!",
      caffeSub: "I PICCIONI SI RINFRESCANO",
      mzRow: "Grattachecche",
      i_caffe: "GRATTA",
    },
    en: {
      where: "Happy Ferragosto from Rome!",
      c3: "Three splats on the glass and you're done. Grab a <b>sponge</b> to clean one off, a <b>grattachecca</b> for +50 and a break in the cool.",
      h_cornettoT: "Grattachecca",
      h_cornetto:
        "<b>+50</b> and a <b>grattachecca break</b>: for 6 seconds the birds cool off with shaved ice and drop nothing. Traffic still hurts, though (what little there is).",
      d_magnet: "Pulls coins, sponges and grattachecche in your lane, from further away each level.",
      ev_cornetto: "Grattachecca",
      caffePop: "GRATTACHECCA BREAK!",
      caffeSub: "THE BIRDS ARE COOLING OFF",
      mzRow: "Grattachecche",
      i_caffe: "ICE",
    },
  },
  nataleRoma: {
    it: {
      where: "Buon compleanno, Roma!",
      hornShoo: "AVE!",
    },
    en: {
      where: "Happy birthday, Rome!",
      hornShoo: "AVE!",
    },
  },
};

// The same for the Progress screen's texts (progress/strings.js): the maritozzo mission names the festival's treat.
export const FEST_TXP = {
  carnevale: {
    it: { m_corn: "Mangia {n} frappe" },
    en: { m_corn: "Eat {n} frappe" },
  },
  ferragosto: {
    it: { m_corn: "Mangia {n} grattachecche" },
    en: { m_corn: "Eat {n} grattachecche" },
  },
  nataleRoma: { it: {}, en: {} },
};
