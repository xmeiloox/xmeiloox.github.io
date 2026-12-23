/* Pricing and packaging lab: the math behind the price test planner.
   Plain functions, no outside libraries. The test page checks every one. */
var PPLMath = (function () {
  // z values for common confidence and power choices
  var Z_CONF = { 90: 1.644854, 95: 1.959964, 99: 2.575829 };
  var Z_POWER = { 80: 0.841621, 90: 1.281552 };

  // New monthly recurring revenue added by one week of visitors
  function weeklyNewMrr(visitorsPerWeek, conversion, price, drop) {
    return visitorsPerWeek * conversion * (1 - (drop || 0)) * price;
  }

  // Conversion at which a new price earns exactly what the current price earns
  function breakEvenConversion(conversion, currentPrice, testPrice) {
    return conversion * currentPrice / testPrice;
  }

  // Largest share of buyers you can lose at the new price before revenue falls
  function breakEvenDrop(currentPrice, testPrice) {
    return 1 - currentPrice / testPrice;
  }

  // People needed in each group to tell conversion p1 from p2 (two-sided test)
  function samplePerArm(p1, p2, confidence, power) {
    var za = Z_CONF[confidence || 95], zb = Z_POWER[power || 80];
    if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1) || p1 === p2) return Infinity;
    var pBar = (p1 + p2) / 2;
    var top = za * Math.sqrt(2 * pBar * (1 - pBar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
    return Math.ceil(top * top / ((p1 - p2) * (p1 - p2)));
  }

  // Weeks of traffic needed when traffic is split evenly across all groups.
  // Never less than two full weeks, so both weekday and weekend buyers are in.
  function weeksOfTraffic(perArm, arms, visitorsPerWeek) {
    if (!isFinite(perArm) || visitorsPerWeek <= 0) return Infinity;
    return Math.max(2, Math.ceil(perArm * arms / visitorsPerWeek));
  }

  // Extra weeks to wait after the last visitor, when buyers pay after a trial
  function lagWeeks(trialDays) {
    return Math.ceil((trialDays || 0) / 7);
  }

  return { weeklyNewMrr: weeklyNewMrr, breakEvenConversion: breakEvenConversion,
    breakEvenDrop: breakEvenDrop, samplePerArm: samplePerArm, weeksOfTraffic: weeksOfTraffic,
    lagWeeks: lagWeeks, Z_CONF: Z_CONF, Z_POWER: Z_POWER };
})();
if (typeof module !== "undefined") module.exports = PPLMath;
