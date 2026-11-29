/*
 * Bands and groups for "Guess as many singers as possible".
 * One per line: Name|alias|alias  (roughly most famous first; a leading "The" is optional when typing).
 */
window.SS = window.SS || {};

SS.BANDS_RAW = `
The Beatles
Queen
The Rolling Stones|Rolling Stones|The Stones
ABBA
Coldplay
Imagine Dragons
Maroon 5|Maroon Five
One Direction|1D
BTS|Bangtan Boys
Blackpink
Fleetwood Mac
Oasis
Nirvana
Linkin Park
Red Hot Chili Peppers|RHCP|Chili Peppers
Arctic Monkeys
AC/DC|ACDC
Led Zeppelin
Pink Floyd
Green Day
Metallica
Guns N' Roses|Guns and Roses|GNR
Bon Jovi
Aerosmith
The Killers
OneRepublic|One Republic
Twenty One Pilots|21 Pilots
Backstreet Boys
Spice Girls
Little Mix
Destiny's Child
*NSYNC|NSYNC|N Sync
Eagles|The Eagles
The Who
The Doors
Foo Fighters
Pearl Jam
U2
Radiohead
The Police
R.E.M.|REM
Bee Gees
The Beach Boys
The Jackson 5|Jackson Five
Black Eyed Peas
Gorillaz
Daft Punk
The Chainsmokers|Chainsmokers
The Script
Tame Impala
Glass Animals
Paramore
Fall Out Boy
My Chemical Romance|MCR
Panic! at the Disco|Panic at the Disco
Blink-182|Blink 182
The 1975
Bastille
Florence + the Machine|Florence and the Machine
Mumford & Sons|Mumford and Sons
The Lumineers
Kings of Leon
The Strokes
Muse
The White Stripes
Blur
Pulp
The Cure
The Smiths
Depeche Mode
Duran Duran
Tears for Fears
Pet Shop Boys
New Order
Joy Division
Eurythmics
Wham!|Wham
Culture Club
Spandau Ballet
Simple Minds
Roxette
a-ha|aha
Europe
Bananarama
Erasure
Soft Cell
Talking Heads
Blondie
The Clash
Sex Pistols
Ramones
The Cranberries
The Corrs
Snow Patrol
Keane
Travis
Stereophonics
Manic Street Preachers
Kaiser Chiefs
The Verve
Elbow
Bloc Party
Franz Ferdinand
Kasabian
Two Door Cinema Club
Vampire Weekend
MGMT
Foster the People
Fun.|Fun
Neon Trees
Walk the Moon
Portugal. The Man|Portugal the Man
Cage the Elephant
The Black Keys
Arcade Fire
Bon Iver
Fleet Foxes
The National
Death Cab for Cutie
Modest Mouse
The Shins
Interpol
Yeah Yeah Yeahs
AJR
Wallows
The Neighbourhood|The Neighborhood
Cigarettes After Sex
Måneskin|Maneskin
Wet Leg
Fontaines D.C.|Fontaines DC
Idles
Royal Blood
Nothing But Thieves
Sleep Token
Bring Me the Horizon|BMTH
Architects
Ghost
Rammstein
Scorpions
Dire Straits
Genesis
Yes
Rush
Kansas
Boston
Foreigner
Styx
REO Speedwagon
Heart
The Pretenders
The Cars
The Go-Go's|Go Gos
The Bangles
Hall & Oates|Hall and Oates
Simon & Garfunkel|Simon and Garfunkel
Carpenters|The Carpenters
The Mamas & the Papas|The Mamas and the Papas
The Monkees
The Kinks
The Animals
The Byrds
Creedence Clearwater Revival|CCR
Grateful Dead|The Grateful Dead
Jefferson Airplane
Santana
The Allman Brothers Band|Allman Brothers
The Band
Steely Dan
Journey
Def Leppard
Kiss
Van Halen
Black Sabbath
Iron Maiden
Deep Purple
Lynyrd Skynyrd
ZZ Top
Toto
Chicago
Earth, Wind & Fire|Earth Wind and Fire
The Supremes
The Temptations
Boyz II Men|Boyz 2 Men
Westlife
Boyzone
Take That
Twice
Stray Kids
Seventeen
NewJeans
Katseye
Girls Aloud
Sugababes
TLC
En Vogue
Fifth Harmony
The Pussycat Dolls|Pussycat Dolls
Fugees
OutKast
Wu-Tang Clan|Wu Tang Clan
Run-DMC|Run DMC
N.W.A|NWA
Beastie Boys
The Chemical Brothers
Swedish House Mafia
Disclosure
Clean Bandit
Rudimental
Rage Against the Machine|RATM
System of a Down|SOAD
Slipknot
Korn
Limp Bizkit
Evanescence
Three Days Grace
Breaking Benjamin
Nickelback
Creed
Train
Matchbox Twenty|Matchbox 20
Goo Goo Dolls
Third Eye Blind
Counting Crows
Hootie & the Blowfish|Hootie and the Blowfish
Gin Blossoms
The Offspring
Weezer
Sum 41
Good Charlotte
Simple Plan
Sublime
No Doubt
311
Incubus
Lifehouse
Switchfoot
Jimmy Eat World
Yellowcard
All Time Low
The Used
Taking Back Sunday
Dashboard Confessional
Bowling for Soup
Hanson
The Fray
The Wanted
McFly
Busted
JLS
Five|5ive
S Club 7|S Club
Steps
Atomic Kitten
All Saints
B*Witched|Bewitched
Jonas Brothers
Big Time Rush
Why Don't We
The Vamps
New Kids on the Block|NKOTB
98 Degrees
Boys Like Girls
LMFAO
The Ting Tings
Scissor Sisters
Sugar Ray
Smash Mouth
Semisonic
Vertical Horizon
Bush
Stone Temple Pilots
Soundgarden
Alice in Chains
Audioslave
Queens of the Stone Age|QOTSA
Tool
Deftones
Papa Roach
Disturbed
Godsmack
Shinedown
Staind
Hoobastank
3 Doors Down|Three Doors Down
Seether
Skillet
Thirty Seconds to Mars|30 Seconds to Mars
Avenged Sevenfold
Five Finger Death Punch
Pantera
Megadeth
Slayer
Motörhead|Motorhead
Judas Priest
Mötley Crüe|Motley Crue
Poison
Whitesnake
Cheap Trick
Thin Lizzy
The Pogues
UB40
Madness
The Specials
Bob Marley & the Wailers|The Wailers|Bob Marley and the Wailers
Electric Light Orchestra|ELO
Wings
T. Rex|T Rex
Roxy Music
Slade
Status Quo
Jethro Tull
Cream
The Yardbirds
The Moody Blues
The Hollies
The Zombies
The Shadows
The Platters
The Drifters
The Ronettes
Four Tops|The Four Tops
Frankie Valli and the Four Seasons|The Four Seasons
The Isley Brothers
Sly and the Family Stone
Kool & the Gang|Kool and the Gang
Chic
Village People
Sister Sledge
The Pointer Sisters
Commodores|The Commodores
Boney M.|Boney M
KC and the Sunshine Band
Haim
Boygenius
The Marías|The Marias
Beach House
Khruangbin
Lord Huron
Bleachers
X Ambassadors
Years & Years|Years and Years
London Grammar
Alt-J
Hot Chip
LCD Soundsystem
The xx
Rascal Flatts
Lady A|Lady Antebellum
Florida Georgia Line
Dan + Shay|Dan and Shay
Old Dominion
Zac Brown Band
The Chicks|Dixie Chicks
Little Big Town
Alabama
Brooks & Dunn|Brooks and Dunn
Sugarland
The Judds
The Band Perry
INXS
Midnight Oil
Cold Chisel
Crowded House
Men at Work
5 Seconds of Summer|5SOS|Five Seconds of Summer
The Wiggles
Savage Garden
Air Supply
Powderfinger
Silverchair
The Living End
Jet
Wolfmother
The Veronicas
Hunters & Collectors|Hunters and Collectors
Hilltop Hoods
Spiderbait
Grinspoon
You Am I
Divinyls
The Angels
Rose Tattoo
Icehouse
Mental As Anything
Australian Crawl
Noiseworks
The Church
The Seekers
Little River Band
Lime Cordiale
Ball Park Music
Spacey Jane
King Gizzard & the Lizard Wizard|King Gizzard
Gang of Youths
Sheppard
Rüfüs Du Sol|Rufus Du Sol|Rufus
Pnau
Empire of the Sun
The Avalanches
Angus & Julia Stone|Angus and Julia Stone
Boy & Bear|Boy and Bear
The Temper Trap
Middle Kids
DMA's|DMAs
San Cisco
The Jungle Giants
Peking Duk
Amyl and the Sniffers
Thirsty Merc
Eskimo Joe
The Whitlams
Something for Kate
The Cat Empire
John Butler Trio
Pendulum
Bachelor Girl
Killing Heidi
Human Nature
Justice Crew
Sneaky Sound System
The Presets
Cut Copy
Rogue Traders
Hoodoo Gurus
The Saints
Skyhooks
The Easybeats
Dragon
Regurgitator
`;
