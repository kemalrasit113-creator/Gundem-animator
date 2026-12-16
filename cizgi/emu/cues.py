"""Sound cues for "Orduyu Yenen Kuşlar" (28.41 s, 852 frames). Stems only: music.wav + sfx.wav."""
from sfx import *

TOTAL = 852
A = Stems(TOTAL / 30)
TWIST = F(780)                       # "Tarlada kalan tek ordu..." -> music stops, sting
bed(A, "march", 0, F(486), bpm=112)
bed(A, "playful", F(486), F(701), bpm=128)
bed(A, "mystery", F(701), TWIST, bpm=90)
A.music_drone(TWIST, A.dur)

A.hit(boing(0.4), F(46), 0.45)                 # the emu turns smug
A.hit(whoosh(0.7), F(30), 0.5)                 # pull back to the soldiers
A.hit(whoosh(0.4), F(119), 0.5)
A.hit(pop(), F(124), 0.7)                      # "kaybetti": hat pops off
A.hit(boing(0.5), F(131), 0.5)
A.hit(wind(4.0), F(156), 0.25)                 # open field
for k in range(7): A.hit(knock(2, 0.12), F(175) + k * 0.55, 0.18)   # pecking
A.hit(rumble(2.4), F(300), 0.45)               # truck arrives
A.hit(scrape(0.6), F(345), 0.4)                # brakes
for a in (372, 408, 448): A.hit(ting(), F(a), 0.5)                  # three counts
A.hit(coin(), F(452), 0.35)
for k in range(10): A.hit(thunk(150, 0.08), F(492) + k * 0.11, 0.55)  # machine-gun burst
for k in range(8): A.hit(thunk(140, 0.08), F(526) + k * 0.12, 0.45)
A.hit(whoosh(0.6), F(500), 0.5)                # the flock splits
A.hit(crowd(1.5), F(505), 0.15)
A.hit(rumble(4.0), F(579), 0.55)               # chase engine
A.hit(whoosh(0.5), F(660), 0.5)                # emu overtakes
A.hit(boing(0.4), F(668), 0.5)
A.hit(whoosh(0.4), F(700), 0.6)                # flash: a week later
A.hit(rumble(2.5), F(712), 0.3)                # truck leaves
A.hit(wind(2.6), F(740), 0.25)
A.hit(sting(), TWIST, 0.85)
A.hit(thunk(70, 0.4), F(832), 0.8)             # "emulardı."
A.hit(pop(), F(834), 0.4)
A.write()
