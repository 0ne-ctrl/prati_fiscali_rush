// ========== bosses, special events and three more road power-ups ==========
// All in this one block; the rest of the game calls in through a few act*() hooks (search for "act").
// - Zone bosses: near the end of each zone its birds send their boss. It attacks in a set pattern and every attack
//   is announced on the road first: a red lane (swipe to the green one) or a red column (drive out of it). Get
//   through them all for points and coins, more for a clean fight. No traffic, lights or pickups meanwhile.
// - Special events, now and then for 400 m: a derby (mad traffic and flags, every overtake +15), a transport strike
//   (no buses, everyone drives: denser traffic and double parking; come through without a scratch for +150) and a
//   neighbourhood market (stalls in the road to slalom round, fruit to pick up, more pigeons).
// - Power-ups found on the road, like the shield and the turbo: a horn (the birds flee, 5 s), a pop-up roof
//   (10 s, droppings bounce off it, +10 each) and a super magnet (10 s, pulls everything in from both lanes).
// Other parts of the game can listen on document for "pfr:boss", "pfr:event" and "pfr:power" (CustomEvent detail).
export const emitGameEvent = (type, d) => {
  try {
    document.dispatchEvent(new CustomEvent("pfr:" + type, { detail: d }));
  } catch (e) {}
};
