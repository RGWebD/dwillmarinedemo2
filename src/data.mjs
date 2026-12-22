// Single source of truth for every business fact on the site.
// Change a fact here and the pages, structured data, llms.txt and sitemap all follow.
export const SITE = (process.env.SITE || 'https://www.dwillmarine.com').replace(/\/$/, ''); // address the site is served from, folder included
export const FORM_ENDPOINT = process.env.FORM_ENDPOINT || ''; // set to a form/CRM URL to receive leads directly
export const REVIEWED = '2026-12-21';
export const biz = {
  name: 'D.Will Marine LLC', short: 'D.Will Marine', phone: '(904) 536-1493', tel: '+19045361493',
  email: 'd.will.marineconstruction@gmail.com', owner: 'Daniel Williams', founded: '2019',
  license: 'CGC1535302', city: 'Keystone Heights', zip: '32656',
  facebook: 'https://www.facebook.com/daniel.will44', google: 'https://www.google.com/search?kgmid=/g/11zch21g5_',
  rating: '5.0', ratingCount: 13, ratingDate: 'December 2026',
};
export const G = 'Google review';
export const reviews = {
  beck: { n: 'William Beck II', s: G, t: 'Dan is really good to work with and highly recommend if your considering dock or bulkhead work. Started the job early and worked straight through until completed, only two rain days were they not able to work. Started on November 3 and completed the demolition of our old dock and built the new replacement with both a covered and open boat slips with two Tide Tamer lifts on November 30, 2026.' },
  drane: { n: 'Walter Drane', s: G, t: 'Dock went up fast... some of the most precise work I’ve ever seen... I’ve had 3 docks built before' , cut: true },
  comerford: { n: 'Matt Comerford', s: G, t: 'These guys are the best. I had a difficult job that other outfits were not interested in taking on but D.Will got it done beautifully. Im really happy with the finished product and highly recommend.' },
  watt: { n: 'John Watt', s: G, t: 'Redecked my dock and did repairs on my bulkhead. Got on it quickly and did an excellent job. Good and responsible workers who cared about the quality of their work. Highly recommended! Very fair cost also.' },
  bingham: { n: 'Colin Bingham', s: G, t: 'Dan and his crew built a walkway and dock for me and years after it was completed, they came back and fixed where one of the pilings had sunk, mother nature and tides and current, and did a great job.' , cut: true },
  lahaise: { n: 'Stuart LaHaise', s: G, t: 'Highly skilled team that built the exact dock I wanted with non wood walking surface and metal roof! Bravo D Will!', cut: true },
  sparacin: { n: 'Ben Sparacin', s: G, t: 'Highly recommend, very thankful for the work! Two projects installed, covered boat lift and a sea wall replacement, both done with quality materials and workmanship.' },
  scaife: { n: 'Bill Scaife', s: G, t: 'First of all, Daniel and his crew are extremely professional. They are hard workers who understand a clients vision and help bring it to pass. I found D Will Marine to be extremely cost competitive as well.', cut: true },
  jsmith: { n: 'J Smith', s: G, t: 'We couldn’t be happier with our newly remodeled deck with roof! After years of little use, we are now enjoying this space daily. [...] They made sure the roof blended seamlessly with our home and left the site completely clean when they finished.', cut: true },
  bauer: { n: 'David Bauer', s: G, t: 'Dan and his crew did a great job installing the pilings and stringers for my new dock. I was able to install the custom decking and boathouse pretty quickly and I’m very happy with the result. Thanks Dan' },
  bristol: { n: 'Bristol Harbour', s: G, t: 'Dan is super professional, responsive, and follows through with whatever he says he’ll do. We highly recommend D. Will Marine and wouldn’t hesitate to use them for any future needs our community may need.', cut: true },
  davis: { n: 'Josh Davis', s: G, t: 'Clear and easy to communicate with. Excellent quality. Timely work performance. Fair pricing, flexibility in planning options.', cut: true },
  adelson: { n: 'Skyler Adelson', s: 'Lake Geneva, from D.Will’s website', t: 'Dan and his crew exceeded our expectations on our bulkhead project on Lake Geneva. His crew was always on time, worked rain or shine and gave us by far the best quote we encountered.' },
  johnson: { n: 'Casey Johnson', s: 'St. Johns River, from D.Will’s website', t: 'When Hurricane Idalia did serious damage to our boathouse on the St. Johns river in 2023 we went with D. Will Marine for a brand new one. These guys are serious workers.', cut: true },
};
export const alts = {
  'boat-lift-santa-fe-lake': 'Boat lift with an aluminum cradle under a new pine boathouse frame on Santa Fe Lake, Florida',
  'boathouse-interior-golden-hour': 'Inside a new boathouse at golden hour, looking over the boat lift to open water',
  'crew-roofing-boathouse': 'D.Will Marine crew working on a boathouse roof at the end of a long dock',
  'pilings-and-stringers': 'Dock pilings and stringers running out over a clear sandy lake, ready for decking',
  'hip-roof-boathouse-two-lifts': 'Metal hip-roof boathouse with a covered slip and an open slip, reflected in dark water',
  'dock-walkway-spanish-moss': 'New pine dock leading to a covered boat slip under Spanish moss',
  'new-pine-deck-boathouse': 'Wide pine deck and metal-roof boathouse with a boat lift',
  'aluminum-lift-cradle': 'Aluminum boat lift cradle hanging inside a new boathouse',
  'boathouse-rope-rail': 'Gable-roof boathouse beside a rain-wet dock with a white rope rail',
  'long-dock-rope-rail': 'Long pine dock with a rope rail running back to a lakefront home',
  'covered-dock-platform': 'Covered dock platform with fresh pine decking and a metal roof',
  'gazebo-pier-walkway': 'Pine walkway with railings leading to a gazebo over a pond',
  'gazebo-benches': 'Gazebo at the end of a pier with built-in benches',
  'gazebo-roof-framing': 'Looking straight up at the star-shaped rafters of a gazebo roof',
  'gazebo-pier-pond': 'Covered gazebo pier over a green pond, seen from the bank',
  'composite-walkway-cable-rail': 'Raised gray walkway with cable railings leading to a lake dock',
  'wood-bulkhead-shoreline': 'New wood bulkhead holding a sandy yard above clear lake water',
  'bulkhead-corner-detail': 'Corner of a new timber bulkhead showing the boards, cap and piling',
  'bulkhead-lily-pads': 'Long timber bulkhead running beside lily pads and tall trees',
  'bulkhead-backyard': 'Timber bulkhead protecting a row of waterfront backyards',
  'bulkhead-with-steps': 'Low bulkhead with steps down to a sandy lake shore',
  'old-boathouse-before': 'Old boathouse with a sagging red metal roof and worn dock boards',
  'new-boathouse-after': 'New boathouse with straight pilings and two boat lifts in the same grassy cove',
  'cypress-boardwalk': 'Boardwalk with a handrail running through a cypress swamp to open lake',
  'composite-dock-boathouse': 'Light gray dock with a wide landing, leading to a boathouse on a sandy lake',
  'covered-lift-composite-dock': 'Covered boat lift beside a light gray dock, with the home in the background',
  'pontoon-on-lift': 'Pontoon boat raised on a lift under a metal-roof boathouse',
  'lakefront-boathouse-sun-deck': 'Boathouse with a blue metal roof, a lift and a sun deck with a lounge chair',
  'bulkhead-river-bank': 'New bulkhead along a grassy river bank below a home',
  'boathouse-framing': 'Boathouse roof framing in fresh pine at the edge of a lake',
  'waterside-pavilion': 'Open gable pavilion with a metal roof on a waterside deck',
};
export const caps = {
  'boat-lift-santa-fe-lake': 'Lift and slip, Santa Fe Lake', 'boathouse-interior-golden-hour': 'Boathouse, just before sundown', 'crew-roofing-boathouse': 'Roof day', 'pilings-and-stringers': 'Ready for decking',
  'hip-roof-boathouse-two-lifts': 'Covered slip, open slip, two lifts', 'dock-walkway-spanish-moss': 'The walk out', 'gazebo-pier-walkway': 'Pier and gazebo', 'gazebo-roof-framing': 'Gazebo rafters, looking up', 'composite-walkway-cable-rail': 'Raised walkway, cable rail',
  'wood-bulkhead-shoreline': 'New bulkhead, backfilled', 'cypress-boardwalk': 'Boardwalk through the cypress', 'pontoon-on-lift': 'Pontoon, up and dry', 'covered-lift-composite-dock': 'Covered lift, gray decking', 'lakefront-boathouse-sun-deck': 'Boathouse with a sun deck', 'long-dock-rope-rail': 'Long dock, rope rail', 'bulkhead-lily-pads': 'Bulkhead along the lilies',
};
export const faqs = [
  ['What does D.Will Marine build?', 'D.Will Marine LLC builds custom docks, floating docks, boathouses, boat lifts, bulkheads and seawalls, walkways, gazebos and waterfront decks. The crew also repairs and redecks existing docks and removes old ones.'],
  ['Where does D.Will Marine work?', 'D.Will Marine works on lakes and rivers around Keystone Heights and Gainesville, Florida. Past projects include Santa Fe Lake near Melrose, Lake Geneva in Keystone Heights and the St. Johns River. If you’re elsewhere in North Florida, call <a href="tel:+19045361493">(904) 536-1493</a> and ask.'],
  ['How much does a dock cost?', 'It depends on the length, the water depth, whether you want a roof or lift, the decking and the permits. Simple, small docks can start in the thousands of dollars, and large or complex projects can run far higher. Estimates are free, so the fastest way to a real number is to <a href="/contact/">send your address and what you have in mind</a>.'],
  ['How long does it take to build a dock?', 'Simple projects often take a few weeks, and complex ones can take several months. One recent example: for William Beck, the crew started on November 3, 2026 and finished on November 30. That covered removing the old dock and building a new one with two boat slips and two lifts.'],
  ['Do I need a permit to build a dock in Florida?', 'Often, but not always. Florida law exempts many private docks of 1,000 square feet or less over water from a state permit. The limit drops to 500 square feet in Outstanding Florida Waters such as Santa Fe Lake. County rules can still apply. D.Will Marine helps you through the permitting. <a href="/florida-dock-permits/">Read the plain-English permit guide</a>.'],
  ['Is D.Will Marine licensed?', 'Yes. D.Will Marine LLC works under Florida Certified General Contractor license CGC1535302. You can check it any time with the Florida Department of Business and Professional Regulation at <a href="https://www.myfloridalicense.com" rel="noopener">myfloridalicense.com</a>.'],
  ['Can you repair my dock instead of replacing it?', 'Often, yes. D.Will Marine redecks docks, repairs bulkheads and resets pilings that have sunk. Daniel will look at what is still sound and tell you whether a repair makes sense.'],
  ['Are estimates free?', 'Yes. Call or text <a href="tel:+19045361493">(904) 536-1493</a>, or <a href="/#design">design your dock online</a> and send it over. You’ll get a detailed written contract covering the scope, cost and timeline before work starts.'],
];
