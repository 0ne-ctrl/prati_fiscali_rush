// The Christmas version's words (home screen switch, xmas/): the strings that read differently while it is on.
// The pandoro takes the maritozzo's place on the road and the rain falls as snow, so every text that names them
// has a Christmas twin here. tr() looks here first while the Christmas version is on, then in strings.js.
// Both languages must have the same keys (tests/strings.test.js).
export const XMAS_STRINGS = {
  it: {
    c3: "Tre cacche sul vetro e hai finito. Prendi una <b>spugna</b> per pulirne una, un <b>pandoro</b> vale +50 e una pausa merenda.",
    h_cornettoT: "Pandoro",
    h_cornetto:
      "<b>+50</b> e <b>pausa pandoro</b>: per 6 secondi gli uccelli fanno merenda e non sganciano. Il traffico però fa ancora male.",
    d_magnet: "Attira monete, spugne e pandori nella tua corsia, sempre più da lontano.",
    ev_cornetto: "Pandoro",
    caffePop: "PAUSA PANDORO!",
    caffeSub: "I PICCIONI FANNO MERENDA",
    mzRow: "Pandori",
    i_caffe: "MERENDA",
    rain: "NEVICA!",
    rainwash: "LA NEVE LAVA!",
    ev_rain: "Neve sì/no",
    h_rainT: "Neve",
    h_rain:
      "La strada <b>scivola</b>: sterzo e cambi di corsia sono più lenti. Se nevica forte, ogni tanto la neve lava via una cacca.",
    h_dirty:
      "Alla <b>terza</b> cacca o botta la corsa finisce. Puliscono il vetro: <b>spugna</b>, <b>autolavaggio</b> e la <b>neve</b> fitta.",
    h_dirtyB:
      "In moto le cacche finiscono sul <b>casco</b>, e alla terza la corsa finisce. Lo puliscono <b>spugna</b>, <b>autolavaggio</b> e <b>neve</b> fitta.",
    hornShoo: "OH OH OH!",
    t6: "Al <b>semaforo rosso</b> ti fermi, ma i piccioni no. Con la <b>neve</b> la macchina scivola. Tre cacche sul vetro e hai finito!",
  },
  en: {
    c3: "Three splats on the glass and you're done. Grab a <b>sponge</b> to clean one off, a <b>pandoro</b> for +50 and a snack break.",
    h_cornettoT: "Pandoro",
    h_cornetto:
      "<b>+50</b> and a <b>pandoro break</b>: for 6 seconds the birds have a snack and drop nothing. Traffic still hurts, though.",
    d_magnet: "Pulls coins, sponges and pandori in your lane, from further away each level.",
    ev_cornetto: "Pandoro",
    caffePop: "PANDORO BREAK!",
    caffeSub: "THE BIRDS ARE SNACKING",
    mzRow: "Pandori",
    i_caffe: "SNACK",
    rain: "SNOW!",
    rainwash: "SNOW WASH!",
    ev_rain: "Snow on/off",
    h_rainT: "Snow",
    h_rain:
      "The road is <b>slippery</b>: steering and lane changes are slower. When it snows hard, it washes a splat off now and then.",
    h_dirty:
      "On the <b>third</b> splat or knock the run is over. These clean the glass: a <b>sponge</b>, the <b>car wash</b> and heavy <b>snow</b>.",
    h_dirtyB:
      "On a bike the droppings land on your <b>helmet</b>, and the third one ends the run. A <b>sponge</b>, the <b>car wash</b> and heavy <b>snow</b> clean it.",
    hornShoo: "HO HO HO!",
    t6: "At a <b>red light</b> you stop, but the pigeons don't. In the <b>snow</b> the car slides. Three splats on the glass and you're done!",
  },
};
