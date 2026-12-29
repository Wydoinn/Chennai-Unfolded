Chennai Unfolded • local transport data • 29 December 2026

walk.bin, cycle.bin, drive.bin and stops.json are derived databases available
in this directory under ODbL 1.0. © OpenStreetMap contributors via Geofabrik.
https://opendatacommons.org/licenses/odbl/1-0/
https://www.openstreetmap.org/copyright
https://download.geofabrik.de/asia/india/southern-zone/southern-zone-261228.osm.pbf

The 28 December 2026 extract is sampled around [80.02,12.58,80.35,13.26].
stops.json contains [OSM ID, name, Tamil name where present, longitude, latitude]
and [relation ID, reference, partial stop list]. Stop names and routes can change.
Check MTC. A mapped stop is not proof that a bus currently serves it.

The three street graphs are gzip-compressed UTF-8 JSON. Coordinates use
0.00001-degree offsets from 80 E and 13 N. Each directed edge starts with
two node indices, metres and seconds, followed by intermediate coordinate
pairs. Anchors store a node index and approximate gap from the pin in metres.
Walk at 4.5 km/h, cycle at 12 km/h and drive with static road-class estimates.
These estimates omit turn rules, traffic, access changes and crossings. Mixed
traffic is possible on cycling routes. Check signs and entrances locally.

The historical database madras.bin is the modern comparison layer for Time Travel.
It uses Overture Maps transportation release 2026-11-18.0, © OpenStreetMap
contributors and TomTom, under ODbL 1.0. https://docs.overturemaps.org/attribution/
It also uses the supplied OpenStreetMap
coast and rivers. Selected lines are simplified to SVG paths, located in
pixel coordinates of the 1432 by 2380 historical scan. The nine reference
points have an approximate fit and should not be used for navigation.
The 1914 print by Wagner & Debes is public domain and is available separately.
https://commons.wikimedia.org/wiki/File:Madras_1914.jpg

Chennai suburban rail, MRTS and MTC • reviewed 29 December 2026

rail.bin and bus.bin are derived databases distributed under ODbL 1.0.
Download either file directly from this directory. Each is gzip-compressed
UTF-8 JSON. The application code and photographs have separate licences.
https://opendatacommons.org/licenses/odbl/1-0/

Reclaim Chennai / ChennaiGTFS, Chennai One, Southern Railway and MTC.
Source CUMTA (Chennai Unified Metropolitan Transport Authority), under the
Government Open Data Licence – India. © OpenStreetMap contributors.
https://github.com/reclaimchennai/ChennaiGTFS/tree/chennai-one-feeds-v2/data/chennai-one
https://www.openstreetmap.org/copyright

Derived by Chennai Unfolded. See scripts/data/transit.py and docs/TRANSIT.md
for the transformation and checks. Each JSON object contains a version,
source URL, input SHA-256, licence and credits. Times are minutes from service
day midnight in India. Each stops row gives code, source name, longitude,
latitude. Stop indices are zero-based offsets into that file's stops array.

rail.bin (Chennai One 17 October 2026 plus CUMTA) contains train rows of trip
ID, number, endpoint text, day group and an array of [stop index, minute].
entrances maps station codes to [label, longitude, latitude] rows. fares maps
origin-destination codes to supplied class prices in INR. Some calls, fares
and service days are missing or uncertain.

bus.bin (MTC 27 December 2026) contains variants with a generated ID, route
number, stop indices in order, daily and Monday–Saturday origin minutes
and simplified [longitude, latitude] points in units of 0.00001 degrees.
Opposite boarding points may have different codes. Verify before travel.
