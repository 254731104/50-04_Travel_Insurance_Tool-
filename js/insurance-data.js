/* Travel Insure dataset — editorial rate card, reviewed 2026-01. Not live quotes. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.INS_DATA = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var PLANS = [
    { code:'worldnomads', name:'World Nomads Explorer', daily:3.10, medical:100000, baggage:1500, cancellation:5000, deductible:100,
      covers:['medical','baggage','cancellation','delay','sports','evacuation'], maxDays:180, url:'https://www.worldnomads.com/', note:'Strong for adventure and backpacking.' },
    { code:'allianz', name:'Allianz Classic', daily:2.45, medical:50000, baggage:1200, cancellation:3000, deductible:50,
      covers:['medical','baggage','cancellation','delay','evacuation'], maxDays:90, url:'https://www.allianztravelinsurance.com/', note:'Broad agent network and simple structure.' },
    { code:'axa', name:'AXA Voyage', daily:2.20, medical:75000, baggage:1000, cancellation:2500, deductible:75,
      covers:['medical','baggage','cancellation','delay'], maxDays:120, url:'https://www.axa.com/en/travel-insurance', note:'Balanced price for family trips.' },
    { code:'safetywing', name:'SafetyWing Nomad', daily:1.85, medical:250000, baggage:800, cancellation:0, deductible:250,
      covers:['medical','delay','evacuation'], maxDays:365, url:'https://safetywing.com/', note:'Flexible monthly cover for long-term travellers.' },
    { code:'heymondo', name:'Heymondo Premium', daily:2.80, medical:150000, baggage:2000, cancellation:6000, deductible:0,
      covers:['medical','baggage','cancellation','delay','sports','evacuation'], maxDays:365, url:'https://heymondo.com/', note:'High limits with app-based claims.' },
    { code:'img', name:'IMG Global Voyager', daily:2.60, medical:500000, baggage:1500, cancellation:4000, deductible:100,
      covers:['medical','baggage','cancellation','delay','evacuation'], maxDays:365, url:'https://www.imglobal.com/', note:'High medical cap for long stays.' },
    { code:'sevencorners', name:'Seven Corners RoundTrip', daily:2.05, medical:100000, baggage:1000, cancellation:2000, deductible:50,
      covers:['medical','baggage','cancellation','delay'], maxDays:90, url:'https://www.sevencorners.com/', note:'Good value for short leisure trips.' },
    { code:'travelex', name:'Travelex Advantage', daily:2.35, medical:75000, baggage:1500, cancellation:3500, deductible:75,
      covers:['medical','baggage','cancellation','delay','sports'], maxDays:180, url:'https://www.travelexinsurance.com/', note:'Solid family and cruise coverage.' }
  ];
  var REGIONS = {
    europe:{ name:'Europe / Schengen', factor:1.15 }, asia:{ name:'Asia', factor:1.00 },
    americas:{ name:'North & South America', factor:1.25 }, africa:{ name:'Africa', factor:1.20 },
    oceania:{ name:'Oceania', factor:1.10 }
  };
  var PURPOSES = {
    leisure:{ name:'Holiday', factor:1.00 }, business:{ name:'Business', factor:1.05 },
    study:{ name:'Study abroad', factor:1.25 }, adventure:{ name:'Adventure / backpacking', factor:1.35 }
  };
  var COVERS = [
    { id:'medical', label:'Medical' }, { id:'baggage', label:'Baggage' },
    { id:'cancellation', label:'Trip cancellation' }, { id:'delay', label:'Delay' },
    { id:'sports', label:'Adventure sports' }, { id:'evacuation', label:'Emergency evacuation' }
  ];
  function regionOf(code) {
    if (['FR','DE','IT','ES','PT','NL','CH','UK','GR'].indexOf(code) !== -1) return 'europe';
    if (['JP','CN','TH','SG','IN','KR','VN','ID'].indexOf(code) !== -1) return 'asia';
    if (['US','CA','MX','BR','AR'].indexOf(code) !== -1) return 'americas';
    if (['AU','NZ'].indexOf(code) !== -1) return 'oceania';
    return 'africa';
  }
  function ageFactor(age) {
    var a = Number(age) || 30;
    if (a < 18) return 1.15;
    if (a < 40) return 1.00;
    if (a < 60) return 1.15;
    if (a < 70) return 1.45;
    return 1.85;
  }
  function estimate(plan, p) {
    var days = Math.max(1, Number(p.days) || 7);
    var travellers = Math.max(1, Number(p.travellers) || 1);
    var region = REGIONS[regionOf(p.destination || 'FR')];
    var purpose = PURPOSES[p.purpose || 'leisure'];
    var needs = p.coverage || [];
    var missing = needs.filter(function (n) { return plan.covers.indexOf(n) === -1; });
    var base = plan.daily * days * region.factor * ageFactor(p.age) * purpose.factor * travellers;
    var price = Math.round(base * 100) / 100;
    var perDay = Math.round(base / (days * travellers) * 100) / 100;
    var score = 60 + needs.length * 5 - missing.length * 12 + Math.min(15, plan.medical / 50000);
    if (p.budget && price > Number(p.budget)) score -= 15;
    if (days > plan.maxDays) score -= 25;
    return { plan:plan, price:price, perDay:perDay, missing:missing, score:Math.max(0, Math.min(100, Math.round(score))), eligible: days <= plan.maxDays };
  }
  function quotes(p) {
    return PLANS.map(function (plan) { return estimate(plan, p); })
      .sort(function (a, b) { return (p.sort === 'coverage') ? b.score - a.score : a.price - b.price; });
  }
  function recommend(p) {
    return quotes(p).map(function (q) {
      var reasons = [];
      if (q.missing.length === 0) reasons.push('Covers all selected benefits');
      if (q.plan.medical >= 100000) reasons.push('Medical limit at least $100,000');
      if (q.plan.deductible === 0) reasons.push('Zero deductible');
      if (q.price <= (p.budget || Infinity)) reasons.push('Within stated budget');
      return { plan:q.plan.name, price:q.price, score:q.score, reasons:reasons.length ? reasons : ['Base cover only — verify against your trip'] };
    }).sort(function (a, b) { return b.score - a.score; });
  }
  function claim(planCode, type, amount) {
    var plan = PLANS.find(function (p) { return p.code === planCode; }) || PLANS[0];
    var caps = { medical:plan.medical, baggage:plan.baggage, cancellation:plan.cancellation, delay:500, evacuation:plan.medical };
    var cap = caps[type] || 0;
    var a = Math.max(0, Number(amount) || 0);
    var reimbursed = Math.max(0, Math.min(a, cap) - plan.deductible);
    return { plan:plan.name, cap:cap, deductible:plan.deductible, claimed:a, reimbursed:Math.round(reimbursed * 100) / 100 };
  }
  var DESTINATIONS = [
    { code:'FR', name:'France', region:'europe', schengen:true, note:'Schengen visa applicants typically need at least €30,000 medical cover.' },
    { code:'DE', name:'Germany', region:'europe', schengen:true, note:'Schengen rules apply; proof of insurance may be required at application.' },
    { code:'US', name:'United States', region:'americas', schengen:false, note:'No federal requirement, but medical costs can be very high.' },
    { code:'JP', name:'Japan', region:'asia', schengen:false, note:'Travel insurance is optional for short tourist stays.' },
    { code:'AU', name:'Australia', region:'oceania', schengen:false, note:'Visitors often need adequate health cover; check visa subclass.' },
    { code:'TH', name:'Thailand', region:'asia', schengen:false, note:'Some visa types ask for proof of insurance or funds.' }
  ];
  return { PLANS:PLANS, REGIONS:REGIONS, PURPOSES:PURPOSES, COVERS:COVERS, DESTINATIONS:DESTINATIONS,
           regionOf:regionOf, estimate:estimate, quotes:quotes, recommend:recommend, claim:claim };
});
