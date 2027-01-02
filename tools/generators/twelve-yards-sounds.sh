#!/bin/bash
# Once pasos' recordings, cut from Freesound sounds released as CC0 (public domain; each one's page says so):
#
#   tools/generators/twelve-yards-sounds.sh <folder with <id>.mp3 of each>     writes public/labs/twelve-yards/sounds/
#
#   528799 D.jones, «Football Crowd - Reaction To Goal»   the murmur and the goal     397434 FoolBoyMedia, «Crowd Cheer»     the great goal
#   264499 noah0189, «Crowd Ooohs and Ahhhs»              the groans                  555042 bittermelonheart, 515908 padpad  the boot
#   218318 SpliceSound, «Referee whistle blow»            the whistle                 518048 Hann90, «Net Swish»              the net
#   371353 Mrthenoronha, «Iron Hits»                      the post                    164536 martinimeniscus, «Glove Catch»   the gloves
#   249716 daandraait, «SLOW HEARTBEAT»                   the heart before a kick
set -e
S="$1"; O="$(dirname "$0")/../../public/labs/twelve-yards/sounds"; mkdir -p "$O"
cut() { ffmpeg -loglevel error -y -ss "$3" -t "$4" -i "$S/$1.mp3" -af "$5" -ar 44100 -ac "$6" -b:a "$7" "$O/$2.mp3"; }
LOUD='loudnorm=I=-16:TP=-1.5:LRA=11'
# The murmur goes round: its end is laid over its beginning
ffmpeg -loglevel error -y -ss 9 -t 12 -i "$S/528799.mp3" -filter_complex "[0:a]asplit[a][b];[a]atrim=0:2,asetpts=PTS-STARTPTS[h];[b]atrim=2:12,asetpts=PTS-STARTPTS[t];[t][h]acrossfade=d=2:c1=qsin:c2=qsin,$LOUD" -ar 44100 -ac 2 -b:a 80k "$O/murmur.mp3"
cut 528799 goal 2.9 7.2 "$LOUD,afade=t=in:d=0.05,afade=t=out:st=4.4:d=2.8" 2 96k
cut 397434 great 1.6 7.5 "$LOUD,afade=t=in:d=0.2,afade=t=out:st=4.8:d=2.7" 2 96k
cut 264499 groan-1 5.9 1.9 "$LOUD,afade=t=out:st=1.1:d=0.8" 2 80k
cut 264499 groan-2 11.4 1.7 "$LOUD,afade=t=out:st=0.9:d=0.8" 2 80k
cut 555042 boot-1 0.02 0.3 "volume=6dB,alimiter=limit=0.95" 1 80k
cut 515908 boot-2 18.99 0.3 "volume=3dB,alimiter=limit=0.95,afade=t=out:st=0.2:d=0.1" 1 80k
cut 515908 boot-3 20.53 0.3 "volume=3dB,alimiter=limit=0.95,afade=t=out:st=0.2:d=0.1" 1 80k
cut 218318 whistle 0.07 0.75 "volume=-2dB,afade=t=out:st=0.5:d=0.25" 1 80k
cut 518048 net-1 4.98 0.75 "volume=6dB,alimiter=limit=0.95,afade=t=out:st=0.4:d=0.35" 1 80k
cut 518048 net-2 4.08 0.6 "volume=12dB,alimiter=limit=0.95,afade=t=out:st=0.3:d=0.3" 1 80k
cut 371353 post 0.53 0.55 "volume=14dB,alimiter=limit=0.95,afade=t=out:st=0.2:d=0.35" 1 80k
cut 164536 gloves 0.22 0.35 "volume=10dB,alimiter=limit=0.95" 1 80k
cut 249716 heart 2.47 0.85 "lowpass=f=220,volume=6dB,alimiter=limit=0.95,afade=t=out:st=0.6:d=0.25" 1 64k
ls -la "$O" | awk '{print $5,$9}'; du -sk "$O"
