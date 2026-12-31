# LiveTown: the themes of the simulation

Made from the code by `node docs/themes.js`; do not edit by hand. Variables can be changed for each town under **Simulation settings**. Their values were chosen by hand, not estimated from data.

| Theme | About |
|---|---|
| [Weather, fire and events](#weather-fire-and-events) | What happens to the town without anybody deciding it. |
| [Plants and animals](#plants-and-animals) | Everything alive that is not a person. |
| [Buildings and inventions](#buildings-and-inventions) | What stands in town, how it is built, used, repaired and thrown away. |
| [Getting around](#getting-around) | Walking, vehicles, traffic and water. |
| [Electricity](#electricity) | Power from outside town or from the roof, and its bills. |
| [Needs and life course](#needs-and-life-course) | Who lives here, what they need, and how a life runs from birth to death. |
| [Mind](#mind) | Personality, memories, feelings, goals, stress and fear. |
| [Relationships](#relationships) | Affection, trust and attraction between two people, and between groups. |
| [Health](#health) | Illness, fitness, doctors and recovery. |
| [Economy](#economy) | Who owns what, prices, work, wages, taxes and the town’s money. |
| [Law and customs](#law-and-customs) | Unwritten rules, gossip, laws, meetings, reports and penalties. |
| [Conflict](#conflict) | Theft, threats, fights and killings. |
| [Art and festivals](#art-and-festivals) | What people make and celebrate together. |
| [Rules](#rules) | New behaviour written as data: when something happens, if something holds, then ask for changes. |
| [Items](#items) | Things that give whoever has them a power, and take it back when they let go. |

## Weather, fire and events
What happens to the town without anybody deciding it. Folder: `engine/environment/`.

| Assets | What they are |
|---|---|
| climates | six kinds of place, each with its own temperatures and odds of weather |
| weather | eight kinds of sky |
| events | twelve looks, from tornado to eclipse |
| fire | in buildings and trees |

| Properties | What they hold |
|---|---|
| town: s.sky | weather, temperature, snow, wetness, ice |
| town: s.events, s.recur | what is happening, and what comes back |
| building: o.fire, o.hp | how strongly it burns, and its condition |
| person: c.wear | clothes |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Warmer or colder | 0 | -15 to 15 | Degrees added to every season |
| Length of weather | 1 | 0.3 to 3 | How long one kind of weather lasts, compared with usual |
| Spread of fire | 1 | 0 to 3 | How easily fire jumps to the next building or tree |

| Dynamics | When |
|---|---|
| weather changes, snow settles and melts (`stepSky`) | every step |
| water freezes and thaws (`stepIce`) | every step |
| events move, damage and affect people (`stepEvents`) | every step |
| fire grows, spreads and is fought (`stepFire`) | every step |
| people take shelter, or enjoy the weather (`weatherChoices`) | when choosing |
| people run for cover (`eventChoices`) | when choosing |
| people help to put out a fire (`fireChoices`) | when choosing |

**Works with:** economy (harvest depends on season, storms and drought; cold burns firewood); health (cold and wet make illness likelier); plants and animals (plants grow with the season; trees burn); electricity (sun and wind make electricity); mind (fire and storms frighten people).

## Plants and animals
Everything alive that is not a person. Folder: `engine/nature/`.

| Assets | What they are |
|---|---|
| soils | seven kinds of ground |
| plants | nine small plants and the trees of each climate |
| animals | dogs, cats, chickens and cattle |
| wild | birds, fish, squirrels, lizards, and visits by fox, wolf or bear |

| Properties | What they hold |
|---|---|
| town: s.flora | small plants with their age |
| town: s.decor | trees, rocks and stumps |
| town: s.pets, s.wild, s.eggs | every animal, its needs, age and family |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Spread of plants | 1 | 0 to 3 | How readily small plants seed |
| New trees | 1 | 0 to 4 | How often trees seed a sapling |

| Dynamics | When |
|---|---|
| plants age, seed and die; saplings grow (`stepNature`) | every two hours |
| animals eat, sleep, play and quarrel (`stepPets`) | every step |
| wild animals come, hide and leave (`stepWild`) | every step |
| eggs, births and deaths of animals (`petDay`) | at midnight |
| people feed, milk and stroke animals (`animalChoices`) | when choosing |
| people cut trees when wood is short (`natureOptions`) | when choosing |

**Works with:** economy (wood from trees; milk and eggs count as food); weather, fire and events (burnt trees, frozen water); relationships (pets are company, and are mourned).

## Buildings and inventions
What stands in town, how it is built, used, repaired and thrown away. Folder: `engine/town/`.

| Assets | What they are |
|---|---|
| parts | 49 building parts |
| uses | 25 things a building can be used for |
| traits | 20 properties, such as warm, loud or fragile |
| buildings | homes, kitchen, market, shrine, well and workshop |

| Properties | What they hold |
|---|---|
| town: s.objs | everything that stands or is being built |
| town: s.res | the common store |
| building: o.known, o.uses, o.last | who knows it, who uses it, and when it was last used |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Inventiveness | 0.75 | 0 to 1 | Chance that somebody has an idea on a given day |
| Patience with useless things | 2 | 1 to 10 | Days without use before people take something apart |

| Dynamics | When |
|---|---|
| somebody has an idea and starts to build (`inspire`) | once a day |
| building work, fire damage and wear (`tickObj`) | every step |
| a missing kitchen, market or home is replaced (`rebuild`) | at midnight |
| people use what they know (`thingChoices`) | when choosing |
| people repair what is damaged (`repairChoices`) | when choosing |
| people take apart what nobody needs (`disposeOptions`) | when choosing |
| what a use does to a person (`usedThing`) | after an action |

**Works with:** needs and life course (each use fills certain needs); economy (building takes materials; some uses cost coins); weather, fire and events (storms and fire damage buildings).

## Getting around
Walking, vehicles, traffic and water. Folder: `engine/movement/`.

| Assets | What they are |
|---|---|
| vehicles | horse, wagon, car and bike |
| ways | roads, kerb places and open ground |

| Properties | What they hold |
|---|---|
| person: c.x, c.y, c.path | where somebody is and goes |
| town: s.rides | vehicles, their owners and riders |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Walking speed | 1 | 0.6 to 1.6 | Compared with usual |

| Dynamics | When |
|---|---|
| vehicles keep right, brake and park (`stepRides`) | every step |
| people never stand inside each other (`spread`) | every step |
| swimming and skating (`waterChoices`) | when choosing |

**Works with:** weather, fire and events (weather slows people; ice carries them); conflict (cars can be stolen, and can hit people); buildings and inventions (paths go around buildings).

## Electricity
Power from outside town or from the roof, and its bills. Folder: `engine/energy/`.

| Assets | What they are |
|---|---|
| sources | the outside line, solar panels, wind turbines and batteries |
| poles | the line through town |

| Properties | What they hold |
|---|---|
| town: s.power | price, poles and load |
| home: o.pw | panels, battery, use and unpaid bills |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Price for surplus | 0.5 | 0 to 1 | What a home gets for a unit it sells, as a share of the price |
| Days before cutting off | 3 | 1 to 10 | How long a bill may stay unpaid |

| Dynamics | When |
|---|---|
| homes use, make and store electricity (`stepPower`) | every step |
| bills are read, and unpaid homes cut off (`powerDay`) | at midnight |
| people pay, repair poles and buy panels (`powerOptions`) | when choosing |

**Works with:** economy (bills go to the town; panels cost coins and metal); weather, fire and events (output follows sun and wind); mind (a cut-off home is stressful).

## Needs and life course
Who lives here, what they need, and how a life runs from birth to death. Folder: `engine/life/`.

| Assets | What they are |
|---|---|
| needs | food, rest, safety, belonging, status and meaning |
| stages | baby, child, apprentice, adult and retired |

| Properties | What they hold |
|---|---|
| person: c.needs | six needs from 0 to 100 |
| person: c.b0 | time of birth |
| person: c.parents, c.home, c.partner | household |
| person: c.loss, c.sorrow | grief |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Hunger | 1 | 0.3 to 2 | How fast food runs down |
| Tiredness | 1 | 0.3 to 2 | How fast rest runs down |
| Loneliness | 1 | 0.3 to 2 | How fast belonging runs down |
| Restlessness | 1 | 0.3 to 2 | How fast meaning runs down |
| Days per adult year | 4 | 2 to 8 | How many days in town make one year of a grown-up life |
| Births | 1 | 0 to 3 | Chance of a pregnancy, compared with usual |
| Newcomers | 0.72 | 0 to 1 | People move in when working adults fall below this share of the founders |

| Dynamics | When |
|---|---|
| needs fall, and health recovers (`tick`) | every step |
| people grow up, retire and die of old age; newcomers arrive (`birthdays`) | at midnight |
| babies, pregnancies and care (`stepFamily`) | every step |
| looking after children, and learning a trade (`childChoices`) | when choosing |
| people go to funerals (`funeralChoices`) | when choosing |

**Works with:** economy (apprentices learn a trade; the retired get a pension); relationships (couples, families and grief); health (age makes illness more dangerous).

## Mind
Personality, memories, feelings, goals, stress and fear. Folder: `engine/mind/`.

| Assets | What they are |
|---|---|
| traits | 15 traits, and five personality scores |
| marks | nine kinds of memory that change choices |
| goals | 11 life goals with their steps |
| illnesses | five, for adults only |

| Properties | What they hold |
|---|---|
| person: c.pers | five scores from 0 to 100 |
| person: c.marks, c.mem | what somebody remembers |
| person: c.feel | anger, sadness, joy and fear |
| person: c.stress, c.load, c.trauma, c.ill | strain and its traces |
| person: c.goal | life goal and step |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Stress | 1 | 0 to 2 | How strongly troubles weigh on people |
| Slowness of recovery | 30 | 10 to 90 | Days until half of a trauma has faded, before resilience is counted |
| Fear | 1 | 0 to 2 | How strongly people take fright |

| Dynamics | When |
|---|---|
| stress, trauma, illness and passing thoughts (`mindHour`) | every hour |
| needs that change suddenly become feelings (`feelings`) | every step |
| fire, storms and violence frighten people (`stepFear`) | every six steps |
| memories steer choices (`memBias`) | when choosing |
| goals steer choices (`goalBias`) | when choosing |

**Works with:** needs and life course (unmet needs are stressful); relationships (trust and betrayal leave marks); health (stress makes illness likelier); conflict (anger leads to fights).

## Relationships
Affection, trust and attraction between two people, and between groups. Folder: `engine/relations/`.

| Assets | What they are |
|---|---|
| ties | family, partner, lover and friend |
| groups | two or three groups per town |

| Properties | What they hold |
|---|---|
| person: c.rel | affection for each other person, from −100 to 100 |
| person: c.bond | trust and attraction |
| person: c.emo | jealousy, envy, compassion and joy for others |
| person: c.bias | prejudice against the other groups |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| How long affection lasts | 9 | 2 to 40 | Days until extra affection has halved without contact |
| How long grudges last | 24 | 2 to 90 | Days until a dislike has halved |
| Prejudice at the start | 1 | 0 to 2 | How much hostility between groups becomes prejudice |

| Dynamics | When |
|---|---|
| what the truth well showed is acted on (`stepTruth`) | every step |
| those under a love potion trail after somebody (`stepSmitten`) | every step |
| everything drifts back to its own baseline (`drift`) | every hour |
| talking, arguing and giving (`talkChoices`) | when choosing |
| courtship, couples, jealousy (`loveChoices`) | when choosing |
| what a talk changes (`chatted`) | after an action |
| falling in love, blame and the town’s mood (`stepSociety`) | every step |
| exercise, blame and buying from a vendor (`societyOptions`) | when choosing |

**Works with:** law and customs (people protect those they love from the law); mind (others’ deeds leave memories); conflict (hatred leads to violence).

## Health
Illness, fitness, doctors and recovery. Folder: `engine/health/`.

| Assets | What they are |
|---|---|
| illnesses | cold, flu, stomach illness, infected wound and pneumonia |

| Properties | What they hold |
|---|---|
| person: c.health | from 0 to 100 |
| person: c.sick | which illness, how bad, since when |
| person: c.immune | what they have recovered from |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| New illness | 1 | 0 to 4 | How often people fall ill by themselves |
| Contagion | 1 | 0 to 4 | How easily illness passes between people |
| Deadliness | 1 | 0 to 3 | Risk of dying when very ill |

| Dynamics | When |
|---|---|
| illness starts, spreads, worsens or passes (`stepHealth`) | every hour |
| people rest, see a doctor and care for the sick (`healthOptions`) | when choosing |

**Works with:** needs and life course (age, food and rest decide the course); economy (hunger and cold homes weaken people); relationships (family brings soup).

## Economy
Who owns what, prices, work, wages, taxes and the town’s money. Folder: `engine/economy/`.

| Assets | What they are |
|---|---|
| goods | food and wood are traded; stone, metal and cloth are shared |
| trades | 18 trades |
| coins | never created or destroyed |

| Properties | What they hold |
|---|---|
| person: c.money, c.debt, c.sack, c.job, c.skill | coins, unpaid fines, goods carried, work |
| home: o.pan | pantry and woodpile |
| town: s.mk | prices, stock, demand and supply |
| town: s.treasury, s.books | the town’s coins, and where they came from and went |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Speed of prices | 0.2 | 0 to 0.6 | How strongly a shortage or surplus moves the price in a day |
| Market fee | 0.08 | 0 to 0.4 | Share of a sale the market keeps |
| Tax rate | 0.25 | 0 to 0.8 | Daily tax on coins above the tax-free amount |
| Tax-free amount | 15 | 0 to 60 | Coins nobody pays tax on |
| Wage | 5 | 1 to 12 | Coins for a round of work paid by the town |
| Pension | 2 | 0 to 8 | Coins a day for the retired |
| Yield of work | 1 | 0.3 to 2 | Food and wood per round of work |
| Food going off | 0.1 | 0 to 0.5 | Share of the food for sale lost each day |
| Attachment to a trade | 1.3 | 1 to 3 | How much better another trade must pay before people change |

| Dynamics | When |
|---|---|
| stoves burn wood, hunger and cold are felt, the town buys (`stepEconomy`) | every step |
| prices move and food goes off (`marketDay`) | at midnight |
| people compare earnings and may change trade (`changeTrades`) | at midnight |
| people sell, buy, beg or steal food (`economyOptions`) | when choosing |
| people go to work (`workChoices`) | when choosing |
| what a round of work brings in (`worked`) | after an action |
| travelling vendors sell and buy (`stepVendor`) | every step |

**Works with:** law and customs (fines go to the town or the victim, and unpaid ones become debt); electricity (bills); weather, fire and events (season and drought change the harvest); needs and life course (hunger and pensions); health (illness keeps people from work).

## Law and customs
Unwritten rules, gossip, laws, meetings, reports and penalties. Folder: `engine/law/`.

| Assets | What they are |
|---|---|
| norms | ten unwritten rules |
| laws | who, must or must not, what, when, and the penalty |
| offices | a clerk and a guard |

| Properties | What they hold |
|---|---|
| town: s.laws, s.proposal, s.cases | laws, what is to be voted on, and open cases |
| town: s.norms, s.talk | strength of each unwritten rule, and rumours |
| person: c.shame, c.confined | what breaking a rule leaves behind |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Attendance needed | 0.3 | 0.05 to 0.9 | Share of adults who must come for a vote to count |
| Share for the victim | 0.5 | 0 to 1 | Part of a fine that goes to whoever was harmed |
| Paying off fines | 0.5 | 0 to 1 | Share of earnings that goes to an unpaid fine |

| Dynamics | When |
|---|---|
| whoever wears the crown gives orders, or loses it (`stepCrown`) | every step |
| the town meets and votes at the hour it was called (`stepLaw`) | every step |
| norms gain or lose strength; old cases lapse (`civicDay`) | at midnight |
| people propose laws out of their grievances (`politics`) | at 18:00 |
| people do what a law asks for (`dutyChoices`) | when choosing |
| people attend, report and enforce (`civicOptions`) | when choosing |
| an expected fine makes people think twice (`fineRisk`) | when choosing |
| fines, shaming, confinement and banishment (`punish`) | after an action |

**Works with:** economy (fines, compensation and debt); relationships (friends look away; reporting costs trust); mind (shame and anger).

## Conflict
Theft, threats, fights and killings. Folder: `engine/conflict/`.

| Assets | What they are |
|---|---|
| weapons | fists, knife and gun |

| Properties | What they hold |
|---|---|
| person: c.weapon, c.hurt | what somebody carries, and wounds |
| person: c.sorry | whom they have wronged |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Fights | 1 | 0 to 3 | How easily hatred turns into a fight |
| Killings | 1 | 0 to 3 | How often deep hatred leads to an attack on a life |
| Theft | 1 | 0 to 3 | How tempting it is to steal coins |

| Dynamics | When |
|---|---|
| hatred turns to violence (`violenceChoices`) | when choosing |
| need or greed leads to theft (`theftChoices`) | when choosing |
| frightened people arm themselves (`weaponChoices`) | when choosing |
| blow by blow (`round`) | during a fight |
| wounds, fear and grudges (`settle`) | after a fight |

**Works with:** law and customs (most of it is against a law or an unwritten rule); mind (fear, trauma and guilt); economy (stolen coins; weapons cost metal).

## Art and festivals
What people make and celebrate together. Folder: `engine/culture/`.

| Assets | What they are |
|---|---|
| arts | music, painting, dance and sculpture |
| festival | decorations, a party, and clearing up |

| Properties | What they hold |
|---|---|
| town: s.fest | the festival and its decorations |
| town: s.art | paintings and who made them |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Love of art | 1 | 0 to 1.4 | How often people think of making art |

| Dynamics | When |
|---|---|
| those who heard the cursed drum dance (`stepDrum`) | every step |
| a festival is prepared, held and cleared away (`stepFest`) | every step |
| people make art or join a festival (`artOptions`) | when choosing |
| what art gives the maker and those nearby (`artFinish`) | after an action |

**Works with:** needs and life course (art fills meaning and belonging); law and customs (a law can demand a festival or forbid performing); buildings and inventions (sculptures stand in town).

## Rules
New behaviour written as data: when something happens, if something holds, then ask for changes. Folder: `engine/rules/`.

| Assets | What they are |
|---|---|
| rules | up to 20 a town |

| Properties | What they hold |
|---|---|
| town: s.rules | the rules, and how often each acted today |

| Variable | Usual | Range | Meaning |
|---|---|---|---|
| Rule strength | 1 | 0 to 2 | How strongly rules act, compared with what they say |

| Dynamics | When |
|---|---|
| rules that wait for the morning act (`stepRules`) | in the morning |

**Works with:** needs and life course (reads and asks to change needs); mind (reads and asks to change feelings and memories); relationships (reads and asks to change trust and affection); economy (asks to move coins between a person and the town); buildings and inventions (acts when a thing is used).

## Items
Things that give whoever has them a power, and take it back when they let go. Folder: `engine/items/`.

| Assets | What they are |
|---|---|
| items | up to 20 a town |

| Properties | What they hold |
|---|---|
| town: s.items | each item: its thing, who has it, and what its power has done |

| Variable | Usual | Range | Meaning |
|---|---|---|---|


| Dynamics | When |
|---|---|
| whoever has an item uses its power (`stepItems`) | every step |

**Works with:** buildings and inventions (an item is put on by using its thing); relationships (offers the power to read thoughts).
