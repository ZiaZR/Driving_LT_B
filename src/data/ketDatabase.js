/**
 * KET Master LT — data layer
 * ------------------------------------------------------------------
 * Lithuanian Category B theory test (Regitra format), English edition.
 *
 * Shapes
 *   Question  { id, category, type: 'single' | 'multi', question, options[], correct[], explanation, rule, scene? }
 *             `correct` always holds option indexes. A multi-select question only scores
 *             when the selected set equals the correct set exactly.
 *   Flashcard { id, deck, front, back, detail? }
 *   Reference { id, kind: 'sign' | 'dash', render, code, name, group, description, tags[] }
 *
 * `scene` objects are drawn by components/TrafficSceneRenderer.jsx.
 * Rules are summarised from the Lithuanian Road Traffic Rules (KET). Always check the
 * current official text before the exam: values such as seasonal dates can be adjusted.
 */

export const CATEGORIES = [
  { id: 1, short: 'Risks', name: 'Risks associated with driving', weight: 6 },
  { id: 2, short: 'Conduct', name: 'Rules of conduct on public roads', weight: 5 },
  { id: 3, short: 'Signs & signals', name: 'Road markings, signs, traffic lights & controllers', weight: 4 },
  { id: 4, short: 'Priority', name: 'Priority and giving way', weight: 3 },
  { id: 5, short: 'Special roads', name: 'Special roads, sections, users & maneuvers', weight: 3 },
  { id: 6, short: 'Emergencies', name: 'Safe driving & reacting to emergencies', weight: 3 },
  { id: 7, short: 'Eco & responsibility', name: 'Responsible participation & eco-driving', weight: 2 },
  { id: 8, short: 'KET & law', name: 'General Road Traffic Rules (KET) & legislation', weight: 2 },
  { id: 9, short: 'Vehicle', name: 'Knowledge of the vehicle', weight: 2 },
]

export const EXAM_CONFIG = {
  totalQuestions: 30,
  durationSeconds: 30 * 60,
  passMark: 24,
  maxErrors: 6,
}

export const getCategory = (id) => CATEGORIES.find((c) => c.id === id)

/* ------------------------------------------------------------------ */
/*  Questions                                                          */
/* ------------------------------------------------------------------ */

export const QUESTIONS_DB = [
  /* ---------- 1. Risks associated with driving ---------- */
  {
    id: 'R1-01',
    category: 1,
    type: 'single',
    question:
      'You double your speed from 50 km/h to 100 km/h on a dry road. What happens to your braking distance?',
    options: [
      'It doubles',
      'It roughly quadruples',
      'It stays the same if the car has ABS',
      'It increases by about 50%',
    ],
    correct: [1],
    explanation:
      'Braking distance grows with the square of speed: twice the speed means about four times the braking distance. Reaction distance (≈1 s of travel) grows linearly on top of that. ABS keeps the car steerable but does not shorten the physics of braking on dry asphalt.',
    rule: 'Safe speed — braking distance ∝ v²',
  },
  {
    id: 'R1-02',
    category: 1,
    type: 'single',
    question:
      'You passed your Category B test 14 months ago. What is the maximum blood alcohol concentration you may drive with?',
    options: ['0.00 ‰', '0.20 ‰', '0.40 ‰', '0.50 ‰'],
    correct: [0],
    explanation:
      'Novice drivers (less than 2 years of driving experience) have a zero-tolerance limit: 0.00 ‰. The general limit of 0.4 ‰ applies only to experienced drivers of ordinary vehicles. Professional drivers are also held to 0.00 ‰.',
    rule: 'KET — novice drivers (2-year rule), 0.00 ‰',
  },
  {
    id: 'R1-03',
    category: 1,
    type: 'multi',
    question: 'Which of the following significantly increase the risk of fatigue and micro-sleep? Select ALL that apply.',
    options: [
      'Driving between 02:00 and 05:00',
      'A long, monotonous motorway journey',
      'A heavy meal just before setting off',
      'Opening a window and turning up the music — this reliably removes fatigue',
    ],
    correct: [0, 1, 2],
    explanation:
      'Night hours (the circadian low), monotony and a heavy meal all raise the risk of micro-sleep. Fresh air and loud music only mask the symptoms for minutes — the only effective cure is to stop and rest (a 15–20 minute nap). Regitra loves this trap.',
    rule: 'Driver condition — fatigue',
  },
  {
    id: 'R1-04',
    category: 1,
    type: 'multi',
    question: 'While driving a car, which of these are permitted? Select ALL that apply.',
    options: [
      'Talking on the phone through a hands-free system',
      'Holding the phone to your ear while waiting at a red light',
      'Following navigation on a phone fixed in a holder, with the route set before departure',
      'Typing a message while stuck in a stationary traffic jam',
    ],
    correct: [0, 2],
    explanation:
      'The driver may not hold or use a handheld phone while driving — and a car waiting at a red light or in a jam is still taking part in traffic. Hands-free calls and a mounted navigation screen you do not operate while moving are allowed.',
    rule: 'KET — use of mobile devices while driving',
  },
  {
    id: 'R1-05',
    category: 1,
    type: 'single',
    question:
      'You are driving along a residential street lined with parked cars. A ball rolls out onto the road from between two cars ahead. What is the correct reaction?',
    options: [
      'Steer around the ball and keep your speed',
      'Sound the horn and continue',
      'Brake and be ready to stop — a child may run out after the ball',
      'Drive over the ball; it is harmless',
    ],
    correct: [2],
    explanation:
      'A ball is a classic hazard-perception clue: a child is likely to follow it, hidden by the parked cars. Reduce speed immediately and be ready to stop. The horn does not stop a child who is focused on the ball.',
    rule: 'Hazard perception — vulnerable road users',
  },
  {
    id: 'R1-06',
    category: 1,
    type: 'single',
    question: 'At speed on a wet road your steering suddenly feels light — the car is aquaplaning. What should you do?',
    options: [
      'Brake hard to regain grip',
      'Ease off the accelerator, keep the steering straight and do not brake sharply',
      'Accelerate so the tyres cut through the water',
      'Steer sharply towards the road edge',
    ],
    correct: [1],
    explanation:
      'When aquaplaning the tyres ride on a film of water. Lift off the accelerator gently and hold the wheel straight until grip returns. Hard braking or sharp steering can send the car into a skid once the tyres touch the asphalt again.',
    rule: 'Road conditions — aquaplaning',
  },
  {
    id: 'R1-07',
    category: 1,
    type: 'single',
    question: 'At night an oncoming car dazzles you with its headlights. What is the safest reaction?',
    options: [
      'Switch to high beam so the other driver notices',
      'Look towards the right edge of the road, reduce speed and stop if you cannot see',
      'Close your eyes for a second until the car passes',
      'Move to the centre of the road',
    ],
    correct: [1],
    explanation:
      'Being dazzled, you must not change lanes; slow down, look at the right road edge and stop if your vision is lost. Answering with high beam only blinds both drivers.',
    rule: 'KET — use of lights, dazzle',
  },

  /* ---------- 2. Rules of conduct on public roads ---------- */
  {
    id: 'C2-01',
    category: 2,
    type: 'single',
    question:
      'You have held your licence for 14 months. What is the maximum speed on an asphalt road outside a built-up area with no speed limit signs?',
    options: ['50 km/h', '70 km/h', '90 km/h', '110 km/h'],
    correct: [1],
    explanation:
      'Novice drivers (less than 2 years of experience) may not exceed 90 km/h on motorways and expressways and 70 km/h on other roads. An experienced driver would be allowed 90 km/h on this road.',
    rule: 'KET — speed limits for novice drivers',
    scene: { type: 'sign', signs: ['speed-70', 'speed-90'] },
  },
  {
    id: 'C2-02',
    category: 2,
    type: 'single',
    question:
      'It is December. You are an experienced driver on a motorway with no speed limit signs. What is your maximum speed?',
    options: ['90 km/h', '110 km/h', '120 km/h', '130 km/h'],
    correct: [1],
    explanation:
      'On motorways the limit is 130 km/h from April to October and 110 km/h from November to March. Expressways: 120 km/h in summer, 110 km/h in winter.',
    rule: 'KET — seasonal motorway limits',
    scene: { type: 'sign', signs: ['motorway', 'speed-110'] },
  },
  {
    id: 'C2-03',
    category: 2,
    type: 'multi',
    question: 'You are driving during the day in clear weather. Which lighting satisfies the rules? Select ALL that apply.',
    options: [
      'Daytime running lights',
      'Dipped-beam headlights',
      'No lights — it is bright daylight',
      'Parking (side) lights only',
    ],
    correct: [0, 1],
    explanation:
      'In Lithuania lights are compulsory around the clock: in daylight either daytime running lights or dipped headlights must be on. Side lights are not enough and driving with no lights is an offence. From dusk, in tunnels or in poor visibility you need dipped beams (DRLs alone do not light the rear).',
    rule: 'KET — lights in daytime',
  },
  {
    id: 'C2-04',
    category: 2,
    type: 'single',
    question: 'Driving at night with high beam, at what distance must you switch to dipped beam for an oncoming vehicle at the latest?',
    options: ['50 m', '100 m', '150 m', '300 m'],
    correct: [2],
    explanation:
      'Switch from high to dipped beam no closer than 150 m from an oncoming vehicle — and earlier if the other driver signals by flashing. Also dip your lights when following another vehicle closely.',
    rule: 'KET — switching headlights, 150 m',
  },
  {
    id: 'C2-05',
    category: 2,
    type: 'single',
    question: 'On a two-lane-per-direction road outside a built-up area, which lane should you normally drive in?',
    options: [
      'Any lane, as long as you keep the speed limit',
      'The left lane, because it is faster',
      'The rightmost free lane; the left lane is for overtaking and turning left',
      'The lane with less traffic',
    ],
    correct: [2],
    explanation:
      'Outside built-up areas you must keep to the rightmost free lane. Occupying the left lane without a reason (overtaking, turning left, avoiding an obstacle) is "lane hogging" and is not allowed.',
    rule: 'KET — keep right',
  },
  {
    id: 'C2-06',
    category: 2,
    type: 'multi',
    question: 'Where is overtaking prohibited? Select ALL that apply.',
    options: [
      'On a pedestrian crossing when pedestrians are on it',
      'On a level crossing and within 100 m before it',
      'At the end of an uphill stretch with restricted visibility',
      'At an intersection while you are driving on the priority road',
    ],
    correct: [0, 1, 2],
    explanation:
      'Overtaking is forbidden on crossings with pedestrians, at level crossings and within 100 m before them, and where visibility is restricted (hill crests, bends). At intersections it is prohibited only when driving on a non-priority road — on the main road it is permitted.',
    rule: 'KET — overtaking prohibitions',
  },
  {
    id: 'C2-07',
    category: 2,
    type: 'multi',
    question: 'Where is stopping prohibited? Select ALL that apply.',
    options: [
      'Closer than 5 m before a pedestrian crossing',
      'Closer than 15 m from a public transport stop sign',
      'Closer than 50 m from a railway level crossing',
      'Closer than 25 m after any intersection',
    ],
    correct: [0, 1, 2],
    explanation:
      'Stopping is prohibited closer than 5 m to a pedestrian crossing and to the edge of an intersecting carriageway, closer than 15 m from a public transport stop, and closer than 50 m from a level crossing. Also where less than 3 m would remain between your car and a solid line. "25 m after an intersection" is not a rule.',
    rule: 'KET — 5 m / 15 m / 50 m clearances',
  },

  /* ---------- 3. Markings, signs, traffic lights & controllers ---------- */
  {
    id: 'S3-01',
    category: 3,
    type: 'single',
    question:
      'A traffic controller is directing traffic at an intersection with working traffic lights and priority signs. Whose signals do you follow?',
    options: [
      'The traffic lights',
      'The priority signs',
      'The traffic controller',
      'Whichever gives me right of way',
    ],
    correct: [2],
    explanation:
      'Order of precedence: traffic controller → traffic lights → temporary signs → permanent signs → road markings. The controller overrides everything else.',
    rule: 'KET — hierarchy of traffic control',
    scene: { type: 'controller', pose: 'arms-side', view: 'left' },
  },
  {
    id: 'S3-02',
    category: 3,
    type: 'single',
    question:
      'The traffic controller has the right arm stretched forward. You approach from the controller\'s LEFT side. What may you do?',
    options: [
      'Nothing — I must stop',
      'Turn right only',
      'Drive in any direction',
      'Go straight only',
    ],
    correct: [2],
    explanation:
      'Right arm forward: from the controller\'s left side trackless vehicles may go in all directions (trams only to the left). From the chest side — right turn only. From the right side and the back — stop. Pedestrians may cross behind the controller\'s back.',
    rule: 'KET — traffic controller signals',
    scene: { type: 'controller', pose: 'arm-forward', view: 'left' },
  },
  {
    id: 'S3-03',
    category: 3,
    type: 'single',
    question: 'The traffic controller raises an arm straight up. What does it mean?',
    options: [
      'All traffic may continue with caution',
      'Movement is prohibited for everyone, except drivers who can no longer stop safely',
      'Only pedestrians may cross',
      'Only trams may move',
    ],
    correct: [1],
    explanation:
      'An arm raised upwards works like a yellow light: movement in all directions is prohibited, except for drivers who are already so close that they cannot stop without emergency braking.',
    rule: 'KET — traffic controller signals',
    scene: { type: 'controller', pose: 'arm-up', view: 'front' },
  },
  {
    id: 'S3-04',
    category: 3,
    type: 'single',
    question: 'The traffic lights at an intersection show a flashing yellow light. What does it mean?',
    options: [
      'Stop and wait for green',
      'The intersection is unregulated — priority is determined by signs or the right-hand rule',
      'You have priority over all other directions',
      'Only turning is permitted',
    ],
    correct: [1],
    explanation:
      'A flashing yellow signal allows movement but warns that the intersection is unregulated. Follow the priority signs present, or the right-hand rule if there are none.',
    rule: 'KET — traffic light signals',
  },
  {
    id: 'S3-05',
    category: 3,
    type: 'single',
    question:
      'The main traffic light is red, but a green arrow plate pointing right is mounted next to it. What do you do?',
    options: [
      'Turn right without stopping',
      'Wait for green — the plate only applies to buses',
      'Stop at the stop line, then turn right while giving way to all traffic and pedestrians',
      'Turn right only if no car is behind you',
    ],
    correct: [2],
    explanation:
      'The green-arrow plate allows a right turn on red, but you must first stop at the stop line (or before the light) and then give way to vehicles and pedestrians moving on their green signals.',
    rule: 'KET — green arrow plate (turn on red)',
  },
  {
    id: 'S3-06',
    category: 3,
    type: 'single',
    question: 'A road sign and the road markings give contradictory instructions. Which do you follow?',
    options: ['The road markings', 'The road sign', 'Whichever is less restrictive', 'Neither — stop and ask'],
    correct: [1],
    explanation:
      'Signs take precedence over markings, and temporary signs take precedence over permanent ones. Traffic lights and controllers rank above both.',
    rule: 'KET — signs vs markings',
  },

  /* ---------- 4. Priority and giving way ---------- */
  {
    id: 'P4-01',
    category: 4,
    type: 'single',
    question:
      'Uncontrolled intersection of equal roads. You are car A (going straight). In which order do the vehicles pass?',
    options: ['A, B, C', 'B, A, C', 'C, A, B', 'A and C together, then B'],
    correct: [1],
    explanation:
      'Right-hand rule: B approaches from A\'s right, so A gives way to B. A is on C\'s right, so C waits for A. B and C travel in opposite directions and do not conflict, but C must still give way to A. Order: B → A → C.',
    rule: 'KET — right-hand rule at equal intersections',
    scene: {
      type: 'junction',
      vehicles: [
        { label: 'A', from: 'S', move: 'straight', you: true },
        { label: 'B', from: 'E', move: 'straight', color: '#f59e0b' },
        { label: 'C', from: 'W', move: 'straight', color: '#a855f7' },
      ],
      signs: { S: 'crossroads', E: 'crossroads', W: 'crossroads', N: 'crossroads' },
    },
  },
  {
    id: 'P4-02',
    category: 4,
    type: 'single',
    question: 'You (A) want to turn left. Car B comes from the opposite direction and goes straight. Who goes first?',
    options: [
      'A, because A signalled first',
      'B — a vehicle turning left gives way to oncoming traffic going straight or right',
      'A, because B is on the left',
      'Whoever reaches the intersection first',
    ],
    correct: [1],
    explanation:
      'When turning left (or making a U-turn) you must give way to oncoming vehicles going straight or turning right — on equal roads and on the main road alike.',
    rule: 'KET — turning left',
    scene: {
      type: 'junction',
      vehicles: [
        { label: 'A', from: 'S', move: 'left', you: true },
        { label: 'B', from: 'N', move: 'straight', color: '#f59e0b' },
      ],
    },
  },
  {
    id: 'P4-03',
    category: 4,
    type: 'single',
    question:
      'Uncontrolled intersection of equal roads. A tram approaches from your left; you (A) want to go straight. Who goes first?',
    options: [
      'A — the tram is on the left, so the right-hand rule favours me',
      'The tram — at an intersection of equal roads a tram has priority over trackless vehicles regardless of direction',
      'Whoever is faster',
      'A, because cars always have priority over public transport',
    ],
    correct: [1],
    explanation:
      'At an intersection of equivalent roads, the tram has priority over trackless vehicles irrespective of its direction of travel. The right-hand rule only decides between trackless vehicles.',
    rule: 'KET — tram priority',
    scene: {
      type: 'junction',
      tram: 'EW',
      vehicles: [
        { label: 'A', from: 'S', move: 'straight', you: true },
        { label: 'T', from: 'W', move: 'straight', kind: 'tram' },
      ],
    },
  },
  {
    id: 'P4-04',
    category: 4,
    type: 'single',
    question:
      'The priority road bends to the left (see the plate). You are A, following the priority road. B and C come from secondary roads. In which order do the vehicles pass?',
    options: ['A, B, C', 'B, A, C', 'A, C, B', 'C, B, A'],
    correct: [0],
    explanation:
      'A is on the priority road, so A goes first (and must still signal left, because A changes direction). B and C are both on secondary roads, so the right-hand rule applies between them: B is on C\'s right, so C waits. Order: A → B → C.',
    rule: 'KET — priority road that changes direction',
    scene: {
      type: 'junction',
      main: ['S', 'W'],
      vehicles: [
        { label: 'A', from: 'S', move: 'left', you: true },
        { label: 'B', from: 'N', move: 'straight', color: '#f59e0b' },
        { label: 'C', from: 'E', move: 'straight', color: '#a855f7' },
      ],
      signs: { S: 'priority', W: 'priority', N: 'giveway', E: 'giveway' },
    },
  },
  {
    id: 'P4-05',
    category: 4,
    type: 'multi',
    question: 'In which situations must you give way? Select ALL that apply.',
    options: [
      'When leaving a residential zone onto an ordinary road',
      'When exiting a yard, car park or petrol station onto a road',
      'When entering a roundabout marked with a "Give way" sign',
      'When driving on the priority road and a car approaches from a secondary road on your right',
    ],
    correct: [0, 1, 2],
    explanation:
      'Leaving a residential zone, yard, car park or petrol station you must give way to all road users. At a roundabout with a "Give way" sign you yield to vehicles already circulating. On the priority road the secondary-road car must yield to you, even if it is on your right.',
    rule: 'KET — obligations to give way',
    scene: { type: 'roundabout', vehicles: [{ label: 'A', from: 'S', you: true }], ring: [{ label: 'B', angle: 200, color: '#f59e0b' }] },
  },

  /* ---------- 5. Special roads, sections, users & maneuvers ---------- */
  {
    id: 'M5-01',
    category: 5,
    type: 'multi',
    question: 'Which of the following are prohibited on a motorway? Select ALL that apply.',
    options: [
      'Making a U-turn through a gap in the central reservation',
      'Reversing on the hard shoulder after missing an exit',
      'Practical driving lessons with a learner',
      'Stopping on the hard shoulder after a breakdown, with hazard lights and warning triangle',
    ],
    correct: [0, 1, 2],
    explanation:
      'U-turns, reversing and driving lessons are prohibited on motorways. Stopping is allowed only in special areas — or on the hard shoulder in a genuine emergency, with hazard lights on and the warning triangle placed behind the car.',
    rule: 'KET — motorway rules',
    scene: { type: 'sign', signs: ['motorway'] },
  },
  {
    id: 'M5-02',
    category: 5,
    type: 'single',
    question: 'You enter a residential zone. What is the maximum speed and who has priority?',
    options: [
      '30 km/h; vehicles have priority on the carriageway',
      '20 km/h; pedestrians may walk on the whole carriageway and have priority',
      '50 km/h; normal rules apply',
      '10 km/h; cyclists have priority',
    ],
    correct: [1],
    explanation:
      'In a residential zone the limit is 20 km/h. Pedestrians may use the entire carriageway and have priority, but must not unnecessarily obstruct vehicles. Parking is allowed only in designated places.',
    rule: 'KET — residential zone',
    scene: { type: 'sign', signs: ['residential'] },
  },
  {
    id: 'M5-03',
    category: 5,
    type: 'single',
    question:
      'The red lights at a level crossing start flashing. There is no barrier and no stop line. Where must you stop?',
    options: [
      'Directly in front of the rails',
      'No closer than 10 m to the nearest rail',
      'No closer than 50 m to the crossing',
      'You may continue if no train is visible',
    ],
    correct: [1],
    explanation:
      'Stop at the stop line or sign; if there is none, no closer than 5 m to the barrier, and where there is no barrier, no closer than 10 m to the nearest rail. Never cross on a flashing red light, even if no train is visible.',
    rule: 'KET — level crossings',
  },
  {
    id: 'M5-04',
    category: 5,
    type: 'single',
    question:
      'A tram stops at a stop with no refuge island; passengers step down onto the carriageway. What must you do?',
    options: [
      'Pass slowly on the left of the tram',
      'Sound the horn and pass carefully',
      'Stop and give way to the passengers walking to or from the tram',
      'Continue — trams must wait for cars',
    ],
    correct: [2],
    explanation:
      'At a tram stop without a refuge island you must give way to pedestrians walking to or from the tram on the door side. Overtaking on the left is not the answer.',
    rule: 'KET — tram stops',
    scene: { type: 'junction', tram: 'NS', arms: ['N', 'S'], vehicles: [{ label: 'T', from: 'S', kind: 'tram', move: 'stop', offset: -80 }, { label: 'A', from: 'S', move: 'stop', you: true, offset: 65 }], pedestrians: [{ x: 252, y: 200 }, { x: 258, y: 232 }] },
  },
  {
    id: 'M5-05',
    category: 5,
    type: 'single',
    question:
      'Approaching an unregulated pedestrian crossing, you see that a car in the adjacent lane has stopped in front of it. What do you do?',
    options: [
      'Overtake it carefully — it may have broken down',
      'Stop or slow down and continue only after making sure no pedestrian is crossing',
      'Sound the horn to warn pedestrians and continue',
      'Change into its lane behind it',
    ],
    correct: [1],
    explanation:
      'A vehicle stopped before a crossing usually hides a pedestrian. You may continue only after making sure there are no pedestrians on the crossing. Overtaking near a crossing with pedestrians is prohibited.',
    rule: 'KET — pedestrian crossings',
    scene: { type: 'crossing', hidden: true },
  },
  {
    id: 'M5-06',
    category: 5,
    type: 'single',
    question:
      'On a three-lane carriageway traffic comes to a standstill and an ambulance approaches from behind. You are in the MIDDLE lane. Where do you move?',
    options: [
      'To the left, together with the left lane',
      'To the right — only the leftmost lane moves left; all other lanes move right',
      'Stay in the centre of your lane',
      'Onto the hard shoulder',
    ],
    correct: [1],
    explanation:
      'Emergency corridor: when traffic slows or stops on a road with two or more lanes in one direction, vehicles in the leftmost lane move to the left, all other lanes move to the right. The corridor forms between the leftmost lane and the rest — before the ambulance arrives.',
    rule: 'KET — emergency (rescue) corridor',
    scene: { type: 'corridor', lanes: 3, highlight: 1 },
  },

  /* ---------- 6. Safe driving & reacting to emergencies ---------- */
  {
    id: 'E6-01',
    category: 6,
    type: 'multi',
    question: 'You are first at an accident with an injured person. What must you do? Select ALL that apply.',
    options: [
      'Switch on hazard lights and place the warning triangle',
      'Call 112 and give first aid within your ability',
      'Always pull the injured person out of the car immediately',
      'Make sure you are not putting yourself in danger before approaching',
    ],
    correct: [0, 1, 3],
    explanation:
      'Secure the scene (hazard lights, triangle, your own safety), call 112 and give first aid. Move an injured person only if there is an immediate danger such as fire — unnecessary movement can worsen spinal injuries.',
    rule: 'KET — duties after a road accident',
  },
  {
    id: 'E6-02',
    category: 6,
    type: 'single',
    question: 'On a slippery bend the rear of your car slides out to the right (oversteer). What should you do?',
    options: [
      'Brake hard and steer left',
      'Ease off the accelerator and steer in the direction you want to go (into the skid)',
      'Pull the handbrake',
      'Accelerate hard',
    ],
    correct: [1],
    explanation:
      'With a rear-wheel skid, gently release the accelerator, do not brake hard and counter-steer: steer where you want the front of the car to go. Reduce the correction as soon as grip returns to avoid a pendulum effect.',
    rule: 'Vehicle control — skids',
  },
  {
    id: 'E6-03',
    category: 6,
    type: 'single',
    question: 'A front tyre blows out at 90 km/h. What is correct?',
    options: [
      'Brake hard immediately',
      'Hold the steering wheel firmly, ease off the accelerator and slow down gradually',
      'Steer sharply to the hard shoulder',
      'Switch off the engine',
    ],
    correct: [1],
    explanation:
      'A blowout pulls the car to one side. Grip the wheel firmly, keep straight, lift off the throttle and brake gently only once the car is under control. Then stop safely, hazard lights on.',
    rule: 'Emergencies — tyre blowout',
  },
  {
    id: 'E6-04',
    category: 6,
    type: 'single',
    question: 'Your foot brake suddenly fails. What is the best sequence?',
    options: [
      'Switch off the ignition and steer to the kerb',
      'Pump the brake pedal, shift to lower gears and apply the parking brake gradually',
      'Pull the parking brake fully at once',
      'Shift into reverse',
    ],
    correct: [1],
    explanation:
      'Pumping may restore some pressure; engine braking in lower gears and a gradually applied parking brake slow the car without locking the rear wheels. Switching off the ignition can lock the steering and kill power assistance.',
    rule: 'Emergencies — brake failure',
  },
  {
    id: 'E6-05',
    category: 6,
    type: 'single',
    question: 'You need to brake in an emergency in a car with ABS. What is the correct technique?',
    options: [
      'Pump the pedal quickly',
      'Press the pedal firmly and keep it pressed; steer around the obstacle if needed',
      'Brake gently to avoid the ABS vibration',
      'Use only the parking brake',
    ],
    correct: [1],
    explanation:
      'With ABS: stamp and stay — press hard and hold. The pulsing under your foot is normal. ABS keeps the wheels from locking so you can still steer.',
    rule: 'Vehicle systems — ABS',
  },

  /* ---------- 7. Responsible participation & eco-driving ---------- */
  {
    id: 'G7-01',
    category: 7,
    type: 'multi',
    question: 'Which habits reduce fuel consumption and emissions? Select ALL that apply.',
    options: [
      'Shifting up early, at around 2000–2500 rpm',
      'Anticipating traffic and using engine braking instead of late hard braking',
      'Keeping tyres at the recommended pressure',
      'Leaving an empty roof box mounted all year',
    ],
    correct: [0, 1, 2],
    explanation:
      'Low revs, smooth anticipation (engine braking cuts fuel injection) and correct tyre pressure all save fuel. An empty roof box adds aerodynamic drag and can raise consumption by 10% or more at highway speed.',
    rule: 'Eco-driving',
  },
  {
    id: 'G7-02',
    category: 7,
    type: 'single',
    question: 'On a cold winter morning, what is the most economical and environmentally sound way to warm up a modern engine?',
    options: [
      'Let it idle for 10 minutes before departure',
      'Start the engine and drive off gently after a few seconds, avoiding high revs',
      'Rev the engine hard to heat it quickly',
      'Idle until the temperature gauge reaches normal',
    ],
    correct: [1],
    explanation:
      'A modern engine warms up fastest under light load. Long idling wastes fuel, pollutes and wears the engine. Clear all windows of ice and snow before setting off.',
    rule: 'Eco-driving — cold starts',
  },
  {
    id: 'G7-03',
    category: 7,
    type: 'single',
    question: 'You want to overtake a cyclist on a narrow road with oncoming traffic. What is responsible behaviour?',
    options: [
      'Squeeze past — the cyclist should move over',
      'Sound the horn so the cyclist gets off the road',
      'Wait behind the cyclist until you can pass with a safe lateral distance',
      'Overtake partly on the oncoming lane even with traffic',
    ],
    correct: [2],
    explanation:
      'Cyclists can wobble or swerve around potholes. Overtake only when you can leave a safe lateral gap; otherwise wait patiently.',
    rule: 'Vulnerable road users — cyclists',
  },
  {
    id: 'G7-04',
    category: 7,
    type: 'single',
    question:
      'You have a minor collision. Nobody is injured, both cars can be driven and both drivers agree on the circumstances. What should you do?',
    options: [
      'Always wait for the police without moving the cars',
      'Fill in the accident declaration (European accident report) together and clear the road',
      'Leave the scene — minor damage does not need to be reported',
      'Exchange phone numbers only',
    ],
    correct: [1],
    explanation:
      'With only material damage and agreement between drivers, complete the accident declaration form (Eismo įvykio deklaracija), mark or photograph the positions and clear the road so you do not block traffic. Call the police if there are injuries, disagreement, suspected alcohol or an uninsured party.',
    rule: 'KET — minor accidents',
  },
  {
    id: 'G7-05',
    category: 7,
    type: 'single',
    question: 'A driver is tailgating you aggressively on a single-lane road. What is the responsible reaction?',
    options: [
      'Brake suddenly to "teach them a lesson"',
      'Increase the gap in front of you, stay calm and let them pass when it is safe',
      'Speed up beyond the limit',
      'Make gestures in the mirror',
    ],
    correct: [1],
    explanation:
      'Never retaliate. A larger gap ahead gives you more time to brake gently, which protects you from being rear-ended. Let the driver pass when possible.',
    rule: 'Responsible behaviour — road rage',
  },

  /* ---------- 8. General KET rules & legislation ---------- */
  {
    id: 'L8-01',
    category: 8,
    type: 'multi',
    question: 'Which vehicles may you drive with a Category B licence? Select ALL that apply.',
    options: [
      'A car with a maximum permissible mass of 3,500 kg',
      'A car with up to 8 passenger seats in addition to the driver\'s seat',
      'A car towing a light trailer of up to 750 kg',
      'A minibus with 12 passenger seats',
    ],
    correct: [0, 1, 2],
    explanation:
      'Category B: maximum permissible mass up to 3,500 kg, no more than 8 passenger seats besides the driver; a trailer up to 750 kg (heavier only if the combination stays within 3,500 kg, or with code B96 up to 4,250 kg). A 12-seat minibus needs Category D1.',
    rule: 'Driving licence categories',
  },
  {
    id: 'L8-02',
    category: 8,
    type: 'single',
    question: 'For how long are you considered a novice driver?',
    options: [
      '1 year after obtaining the licence',
      '2 years from first obtaining a driving licence',
      'Until the age of 21',
      'Until you have driven 10,000 km',
    ],
    correct: [1],
    explanation:
      'You are a novice driver for 2 years from first obtaining a licence. Throughout this period: 0.00 ‰ alcohol, maximum 90 km/h on motorways and expressways and 70 km/h on other roads.',
    rule: 'KET — novice drivers (2-year rule)',
  },
  {
    id: 'L8-03',
    category: 8,
    type: 'single',
    question: 'What is the difference between "stopping" and "parking" under KET?',
    options: [
      'There is no difference',
      'Stopping is a halt of up to 5 minutes (or longer to board passengers or load goods); parking is longer',
      'Stopping is with the engine running, parking with it off',
      'Parking is only in marked parking bays',
    ],
    correct: [1],
    explanation:
      'Stopping: intentionally halting for up to 5 minutes, or longer if needed to board/alight passengers or load/unload goods. Any longer halt is parking. That is why a "No parking" sign still allows a short stop.',
    rule: 'KET — definitions',
  },
  {
    id: 'L8-04',
    category: 8,
    type: 'multi',
    question: 'Which statements about transporting children are correct? Select ALL that apply.',
    options: [
      'Children shorter than 135 cm must use a child restraint suited to their height and weight',
      'A rear-facing child seat on the front passenger seat requires the front airbag to be deactivated',
      'A child may sit on an adult\'s lap if the trip is short',
      'An adult seat belt alone is always enough for a 4-year-old',
    ],
    correct: [0, 1],
    explanation:
      'Children under 135 cm must travel in an approved restraint. A rear-facing seat must never face an active front airbag — the airbag can kill the child. Lap travel and adult belts for small children are forbidden.',
    rule: 'KET — transporting children',
  },
  {
    id: 'L8-05',
    category: 8,
    type: 'single',
    question: 'During which period are winter tyres mandatory for cars in Lithuania?',
    options: [
      'October 1 – April 10',
      'November 10 – March 31',
      'December 1 – February 28',
      'Only when there is snow',
    ],
    correct: [1],
    explanation:
      'Winter tyres are mandatory from November 10 to March 31 (the authorities may shift the period if the weather requires). Studded tyres are permitted from October 1 to April 10. Minimum winter tread depth: 3 mm.',
    rule: 'KET — winter tyres (Nov 10 – Mar 31)',
    scene: { type: 'sign', signs: ['snow', 'chains'] },
  },

  /* ---------- 9. Knowledge of the vehicle ---------- */
  {
    id: 'V9-01',
    category: 9,
    type: 'single',
    question: 'This red warning light comes on while you are driving. What should you do?',
    options: [
      'Continue to the next service station',
      'Stop as soon as it is safe and switch off the engine',
      'Top up the coolant and continue',
      'Ignore it if the engine sounds normal',
    ],
    correct: [1],
    explanation:
      'The red oil-can symbol warns of low oil pressure. Without lubrication the engine can be destroyed within minutes. Stop safely, switch off and check the oil level. Red = stop; amber = check soon.',
    rule: 'Vehicle — dashboard warning lights',
    scene: { type: 'dashboard', lights: ['oil'] },
  },
  {
    id: 'V9-02',
    category: 9,
    type: 'single',
    question: 'This red warning light stays on after you have fully released the parking brake. What does it most likely indicate?',
    options: [
      'The headlights are on',
      'A problem with the brake system, such as low brake fluid — do not continue driving',
      'The doors are not closed',
      'The fuel is low',
    ],
    correct: [1],
    explanation:
      'A red brake symbol "(!)" that stays on after releasing the parking brake signals a brake-system fault, usually low brake fluid or worn pads. Do not drive on; check the fluid and have the system inspected.',
    rule: 'Vehicle — brake warning',
    scene: { type: 'dashboard', lights: ['brake'] },
  },
  {
    id: 'V9-03',
    category: 9,
    type: 'single',
    question: 'In January, what is the minimum tread depth of the tyres on your car?',
    options: ['1.0 mm', '1.6 mm', '3.0 mm', '4.0 mm'],
    correct: [2],
    explanation:
      'Winter tyres must have at least 3 mm of tread. Summer tyres: at least 1.6 mm. In January winter tyres are mandatory, so 3 mm applies.',
    rule: 'Vehicle — tyre tread depth',
  },
  {
    id: 'V9-04',
    category: 9,
    type: 'multi',
    question: 'Which equipment must a Category B car carry? Select ALL that apply.',
    options: ['A first-aid kit', 'A fire extinguisher', 'A warning triangle', 'A tow rope'],
    correct: [0, 1, 2],
    explanation:
      'A car must carry a first-aid kit, a fire extinguisher and a warning triangle, all within their expiry dates. A tow rope is useful but not mandatory.',
    rule: 'Vehicle — mandatory equipment',
  },
  {
    id: 'V9-05',
    category: 9,
    type: 'single',
    question: 'It is April 5 and the roads are dry. You still have studded tyres fitted. Is that allowed?',
    options: [
      'No — studded tyres must be removed by March 31',
      'Yes — studded tyres are permitted until April 10',
      'Only outside built-up areas',
      'Only if there is snow',
    ],
    correct: [1],
    explanation:
      'Studded tyres are permitted from October 1 to April 10. The mandatory winter-tyre period ends on March 31, but studs may stay on until April 10. That gap is a favourite Regitra trap.',
    rule: 'KET — studded tyres (until Apr 10)',
    scene: { type: 'sign', signs: ['snow'] },
  },
]

/* ------------------------------------------------------------------ */
/*  Flashcards                                                         */
/* ------------------------------------------------------------------ */

export const FLASHCARD_DECKS = [
  'Speed Limits',
  'Distances & Parking',
  'Alcohol & Novice Rules',
  'Seasons & Tires',
  'Traffic Controller Signals',
  'Vehicle Checks',
]

export const FLASHCARDS_DB = [
  // Speed limits
  { id: 'F-01', deck: 'Speed Limits', front: 'Built-up area — default limit?', back: '50 km/h', detail: 'Residential zone: 20 km/h. Signs can set other limits.' },
  { id: 'F-02', deck: 'Speed Limits', front: 'Outside built-up areas — default limits for cars?', back: '90 km/h on asphalt/concrete · 70 km/h on other surfaces', detail: 'Applies to experienced drivers without a trailer.' },
  { id: 'F-03', deck: 'Speed Limits', front: 'Motorway and expressway limits by season?', back: 'Motorway 130 (Apr–Oct) / 110 (Nov–Mar) · Expressway 120 / 110', detail: 'Variable message signs override defaults.' },
  { id: 'F-04', deck: 'Speed Limits', front: 'Novice driver speed caps?', back: '90 km/h on motorways & expressways · 70 km/h on other roads', detail: 'Valid for the first 2 years after first obtaining a licence.' },

  // Distances & parking
  { id: 'F-05', deck: 'Distances & Parking', front: 'Stopping near a pedestrian crossing or intersection?', back: 'Prohibited closer than 5 m', detail: 'Measured to the crossing or to the edge of the intersecting carriageway.' },
  { id: 'F-06', deck: 'Distances & Parking', front: 'Stopping near a public transport stop?', back: 'Prohibited closer than 15 m from the stop sign', detail: 'Keeps the stop clear for buses and trolleybuses.' },
  { id: 'F-07', deck: 'Distances & Parking', front: 'Stopping near a railway level crossing?', back: 'Prohibited closer than 50 m', detail: 'Overtaking is prohibited on the crossing and within 100 m before it.' },
  { id: 'F-08', deck: 'Distances & Parking', front: 'When must you dip your high beams?', back: 'At least 150 m before an oncoming vehicle', detail: 'Also when following closely behind another vehicle.' },

  // Alcohol & novice
  { id: 'F-09', deck: 'Alcohol & Novice Rules', front: 'General blood alcohol limit?', back: '0.4 ‰', detail: 'For experienced drivers of ordinary vehicles.' },
  { id: 'F-10', deck: 'Alcohol & Novice Rules', front: 'Alcohol limit for novice drivers?', back: '0.00 ‰ — zero tolerance', detail: 'Same for professional drivers and drivers of heavy vehicles.' },
  { id: 'F-11', deck: 'Alcohol & Novice Rules', front: 'How long does the novice period last?', back: '2 years from first obtaining a licence', detail: 'Speed caps and 0.00 ‰ apply throughout.' },
  { id: 'F-12', deck: 'Alcohol & Novice Rules', front: 'Medicines with a warning symbol?', back: 'Do not drive until you know they do not impair you', detail: 'Antihistamines, sedatives and some painkillers can impair like alcohol.' },

  // Seasons & tires
  { id: 'F-13', deck: 'Seasons & Tires', front: 'Mandatory winter tyre period?', back: 'November 10 – March 31', detail: 'Can be shifted by the authorities if the weather requires.' },
  { id: 'F-14', deck: 'Seasons & Tires', front: 'When are studded tyres permitted?', back: 'October 1 – April 10', detail: 'Studs may stay on 10 days after the winter-tyre obligation ends.' },
  { id: 'F-15', deck: 'Seasons & Tires', front: 'Minimum tread depth?', back: 'Winter: 3 mm · Summer: 1.6 mm', detail: 'Check at several points across the tread.' },
  { id: 'F-16', deck: 'Seasons & Tires', front: 'When do you check tyre pressure?', back: 'With cold tyres, at least monthly', detail: 'Use the values on the door-pillar or fuel-flap sticker.' },

  // Controller signals
  { id: 'F-17', deck: 'Traffic Controller Signals', front: 'Arms extended sideways or lowered?', back: 'From left & right sides: straight and right (trams straight). Chest & back: stop.', detail: 'Pedestrians may cross in front of and behind the controller.' },
  { id: 'F-18', deck: 'Traffic Controller Signals', front: 'Right arm stretched forward?', back: 'From the left side: all directions. Chest side: right only. Right side & back: stop.', detail: 'Pedestrians may cross behind the controller\'s back.' },
  { id: 'F-19', deck: 'Traffic Controller Signals', front: 'Arm raised straight up?', back: 'Everyone stops — except drivers who can no longer stop safely', detail: 'Equivalent to a yellow light.' },
  { id: 'F-20', deck: 'Traffic Controller Signals', front: 'Order of precedence?', back: 'Controller → lights → temporary signs → permanent signs → markings', detail: 'The controller overrides everything else.' },

  // Vehicle checks
  { id: 'F-21', deck: 'Vehicle Checks', front: 'Red vs amber warning lights?', back: 'Red = stop safely now · Amber = check soon', detail: 'Green/blue are information indicators.' },
  { id: 'F-22', deck: 'Vehicle Checks', front: 'Mandatory equipment in a car?', back: 'First-aid kit, fire extinguisher, warning triangle', detail: 'Keep them within their expiry dates.' },
  { id: 'F-23', deck: 'Vehicle Checks', front: 'How do you check engine oil?', back: 'Engine off, car level, wait a few minutes; read between MIN and MAX', detail: 'Never overfill.' },
  { id: 'F-24', deck: 'Vehicle Checks', front: 'Red oil-pressure light while driving?', back: 'Stop safely and switch off the engine immediately', detail: 'Driving on can destroy the engine within minutes.' },
]

/* ------------------------------------------------------------------ */
/*  Signs & dashboard encyclopedia                                     */
/* ------------------------------------------------------------------ */

export const SIGNS_AND_DASH_DB = [
  // Priority
  { id: 'SG-priority', kind: 'sign', render: 'priority', group: 'Priority', name: 'Priority road', description: 'You have priority at the next intersections until the "End of priority road" sign.', tags: ['main road', 'yellow diamond'] },
  { id: 'SG-priority-end', kind: 'sign', render: 'priority-end', group: 'Priority', name: 'End of priority road', description: 'The priority road ends; at the next intersection apply the general rules or follow signs.', tags: ['main road'] },
  { id: 'SG-giveway', kind: 'sign', render: 'giveway', group: 'Priority', name: 'Give way', description: 'Give way to vehicles on the intersecting road (and to vehicles circulating in a roundabout).', tags: ['yield', 'triangle'] },
  { id: 'SG-stop', kind: 'sign', render: 'stop', group: 'Priority', name: 'Stop — give way', description: 'Stop at the stop line (or edge of the carriageway) and give way to traffic on the intersecting road.', tags: ['octagon'] },
  { id: 'SG-crossroads', kind: 'sign', render: 'crossroads', group: 'Warning', name: 'Intersection of equivalent roads', description: 'Warning of an intersection where the right-hand rule applies.', tags: ['warning', 'right-hand rule'] },
  // Prohibitory
  { id: 'SG-noentry', kind: 'sign', render: 'noentry', group: 'Prohibitory', name: 'No entry', description: 'Entry is prohibited for all vehicles in this direction.', tags: ['one way'] },
  { id: 'SG-speed-50', kind: 'sign', render: 'speed-50', group: 'Prohibitory', name: 'Maximum speed 50 km/h', description: 'Do not exceed the speed shown, until the next intersection or an end sign.', tags: ['speed limit'] },
  { id: 'SG-speed-70', kind: 'sign', render: 'speed-70', group: 'Prohibitory', name: 'Maximum speed 70 km/h', description: 'Also the default cap for novice drivers on ordinary roads.', tags: ['speed limit', 'novice'] },
  { id: 'SG-overtake', kind: 'sign', render: 'no-overtaking', group: 'Prohibitory', name: 'No overtaking', description: 'Overtaking motor vehicles (other than slow vehicles and mopeds) is prohibited.', tags: ['overtaking'] },
  { id: 'SG-nostop', kind: 'sign', render: 'no-stopping', group: 'Prohibitory', name: 'No stopping', description: 'Stopping and parking are prohibited on this side of the road.', tags: ['parking'] },
  { id: 'SG-nopark', kind: 'sign', render: 'no-parking', group: 'Prohibitory', name: 'No parking', description: 'Parking prohibited; a short stop (up to 5 min, or longer to board or load) is allowed.', tags: ['parking'] },
  // Mandatory / information
  { id: 'SG-roundabout', kind: 'sign', render: 'roundabout', group: 'Mandatory', name: 'Roundabout', description: 'Circulate counter-clockwise in the direction of the arrows.', tags: ['circle'] },
  { id: 'SG-chains', kind: 'sign', render: 'chains', group: 'Mandatory', name: 'Snow chains mandatory', description: 'Drive only with snow chains fitted on at least two drive wheels.', tags: ['winter', 'tyres'] },
  { id: 'SG-motorway', kind: 'sign', render: 'motorway', group: 'Information', name: 'Motorway', description: 'Motorway rules apply: no U-turns, no reversing, no driving lessons; 130/110 km/h seasonal limit.', tags: ['autobahn', 'highway'] },
  { id: 'SG-builtup', kind: 'sign', render: 'builtup', group: 'Information', name: 'Built-up area', description: 'Start of a built-up area: 50 km/h unless signed otherwise.', tags: ['town', 'city'] },
  { id: 'SG-builtup-end', kind: 'sign', render: 'builtup-end', group: 'Information', name: 'End of built-up area', description: 'Built-up area rules end; outside limits apply.', tags: ['town'] },
  { id: 'SG-crossing', kind: 'sign', render: 'ped-crossing', group: 'Information', name: 'Pedestrian crossing', description: 'Give way to pedestrians on the crossing or stepping onto it.', tags: ['zebra'] },
  { id: 'SG-residential', kind: 'sign', render: 'residential', group: 'Information', name: 'Residential zone', description: '20 km/h, pedestrians may use the whole carriageway, park only in designated places.', tags: ['20 km/h'] },
  // Warning
  { id: 'SG-tram', kind: 'sign', render: 'tram', group: 'Warning', name: 'Tram crossing', description: 'Warning: tram tracks cross the road ahead.', tags: ['tram'] },
  { id: 'SG-snow', kind: 'sign', render: 'snow', group: 'Warning', name: 'Snow or ice', description: 'Warning: risk of snow or ice — reduce speed and increase following distance.', tags: ['winter', 'slippery'] },
  { id: 'SG-children', kind: 'sign', render: 'children', group: 'Warning', name: 'Children', description: 'Children may appear near schools or playgrounds.', tags: ['school'] },
  // Dashboard
  { id: 'DB-oil', kind: 'dash', render: 'oil', group: 'Red — stop', name: 'Oil pressure', description: 'Low oil pressure. Stop safely and switch off the engine immediately.', tags: ['engine', 'red'] },
  { id: 'DB-battery', kind: 'dash', render: 'battery', group: 'Red — stop', name: 'Charging system', description: 'The alternator is not charging. Electrical systems run on battery only — stop and check.', tags: ['alternator', 'red'] },
  { id: 'DB-coolant', kind: 'dash', render: 'coolant', group: 'Red — stop', name: 'Coolant temperature', description: 'Engine overheating. Stop and let it cool; never open a hot radiator cap.', tags: ['temperature', 'red'] },
  { id: 'DB-brake', kind: 'dash', render: 'brake', group: 'Red — stop', name: 'Brake system / parking brake', description: 'Parking brake applied, or a brake fault such as low fluid if it stays on.', tags: ['brake', 'red'] },
  { id: 'DB-airbag', kind: 'dash', render: 'airbag', group: 'Red — stop', name: 'Airbag / SRS fault', description: 'The airbag system may not deploy in a crash. Have it checked.', tags: ['srs', 'red'] },
  { id: 'DB-seatbelt', kind: 'dash', render: 'seatbelt', group: 'Red — stop', name: 'Seat belt reminder', description: 'A seat belt is not fastened.', tags: ['belt', 'red'] },
  { id: 'DB-engine', kind: 'dash', render: 'engine', group: 'Amber — check', name: 'Engine management (check engine)', description: 'Engine or emissions fault. If flashing, reduce load and get help quickly.', tags: ['mil', 'amber'] },
  { id: 'DB-abs', kind: 'dash', render: 'abs', group: 'Amber — check', name: 'ABS fault', description: 'Normal brakes work, but wheels can lock under hard braking.', tags: ['abs', 'amber'] },
  { id: 'DB-esp', kind: 'dash', render: 'esp', group: 'Amber — check', name: 'Stability control (ESP)', description: 'Flashing: ESP is working on a slippery road. Steady: system off or faulty.', tags: ['traction', 'amber'] },
  { id: 'DB-tpms', kind: 'dash', render: 'tpms', group: 'Amber — check', name: 'Tyre pressure warning', description: 'One or more tyres are under-inflated. Check pressures when cold.', tags: ['tyre', 'amber'] },
  { id: 'DB-glow', kind: 'dash', render: 'glow', group: 'Amber — check', name: 'Glow plugs (diesel)', description: 'Wait until it goes out before starting a diesel engine.', tags: ['diesel', 'amber'] },
  { id: 'DB-fuel', kind: 'dash', render: 'fuel', group: 'Amber — check', name: 'Low fuel', description: 'Fuel reserve reached. Refuel soon.', tags: ['fuel', 'amber'] },
  { id: 'DB-rearfog', kind: 'dash', render: 'rearfog', group: 'Amber — check', name: 'Rear fog light', description: 'Rear fog lamp on. Use only in visibility below about 50 m; switch off afterwards.', tags: ['fog', 'amber'] },
  { id: 'DB-dipped', kind: 'dash', render: 'dipped', group: 'Information', name: 'Dipped beam', description: 'Dipped headlights are on.', tags: ['lights', 'green'] },
  { id: 'DB-frontfog', kind: 'dash', render: 'frontfog', group: 'Information', name: 'Front fog lights', description: 'Front fog lights are on.', tags: ['fog', 'green'] },
  { id: 'DB-highbeam', kind: 'dash', render: 'highbeam', group: 'Information', name: 'High beam', description: 'High beam on. Dip at least 150 m before oncoming traffic.', tags: ['lights', 'blue'] },
]
