# Chennai suburban rail, MRTS and MTC

Open **Discover → Rail** or **Discover → Bus**. Select a corridor, train number, station, bus route or stop. Choose **Find a connection** for a pair of stops. A stop page preselects the origin. For duplicate names, choose the stop with its code. **Show on map** opens the selected stop on its network. **Route map** opens a specific direction when one has been chosen.

**City map** opens with an overview. Switch between Places, Metro, Rail and Bus using the layer buttons or the selector on small screens. Choose a Metro line from its map or search the rail map for a station or corridor. On the bus map, enter a route number to choose a direction, or search for a stop name or boarding code.

Numbered circles count nearby bus boarding points. The counts change as you pan or zoom. Tap a large group to zoom in or a small group to choose a specific boarding code. A bus icon marks an individual boarding point. **All stops** returns to the network. A selected route shows just its own stops. Expand shared names and directions to see the individual choices. Map links preserve the current selection. Sharing a network overview leaves the stop and route unset.

| Example | Local path |
| --- | --- |
| Chennai Central suburban station | `?view=atlas&section=rail&stop=MAS` |
| Train with recorded call times | `?view=atlas&section=rail&line=40001_T1` |
| Beach to Tambaram | `?view=atlas&section=rail&from=MSB&to=TBM` |
| Metro Green Line | `?view=map&layer=metro&line=green` |
| All bus boarding points | `?view=map&layer=bus` |
| Tambaram West on the bus network | `?view=map&layer=bus&place=S00216` |
| Suburban network | `?view=map&layer=rail` |
| MRTS stop sequence | `?view=map&layer=rail&line=mrts` |
| Verified railway station photos | `?view=atlas&section=rail&tab=stops&photos=site` |
| All bus timetable codes | `?view=atlas&section=bus&tab=routes&codes=all` |
| Bus stop directory | `?view=atlas&section=bus&tab=stops` |
| CMBT | `?view=atlas&section=bus&stop=S00473` |
| 21G directions and shorter runs | `?view=atlas&section=bus&q=21G` |
| Island Ground to Kilambakkam | `?view=map&layer=bus&line=21G-335d6901d` |

## Coverage and interpretation

- The [Reclaim Chennai feed notes](https://github.com/reclaimchennai/ChennaiGTFS/tree/chennai-one-feeds-v2/data/chennai-one) describe the upstream snapshots, calendar reconciliation and limitations. Local review date was 29 December 2026. Recheck the operators before travelling. There is no live vehicle position, cancellation or delay feed.
- **Rail** covers 105 suburban and MRTS stations with eight editorial corridor diagrams. The 17 October 2026 Chennai One snapshot plus CUMTA contains 756 services under 753 numbers. Sunday-only services use older CUMTA timings. Unconfirmed operating days are marked for checking. The [Southern Railway notice](https://sr.indianrailways.gov.in/sr-view/HQ/Head%20Quarter/1773409244655-No.PUB-MAS-2026-03-11.pdf#page=3) informs the MRTS extension and PZV code. Check [Southern Railway](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) for updates. Intercity and reserved services are outside this directory.
- Rail maps connect reported points with straight segments. Corridor diagrams show connectivity. Only an ordered pair of recorded calls qualifies a train for the station-pair list. A headsign can extend past the last recorded call. For example, 40001_T1 is labelled MSB–TBM and the final time supplied is for TBMS. Station departure boards exclude the last observed call. Times use IST, with (+1) for the next calendar day. Available adult single fares cover 3,906 ordered pairs, including 1,041 with only second class. Entrance points are available for 104 stations. Entrance data alone cannot establish step-free access.
- **Bus** uses the 27 December 2026 MTC snapshot with 5,438 boarding points and 49,953 trips grouped into 3,922 ordered sequences under 1,117 route numbers. Stops on opposite sides of a road retain their separate codes. Daily and Monday–Saturday departures are unique times at the origin. No intermediate ETA or bus fare is inferred. A route can have several directions, express patterns and short runs. The first geometry for each pattern is simplified for display. Some services report very few stops. Check [MTC timings](https://mtcbus.tn.gov.in/Home/bustimingsearch) and [route information](https://mtcbus.tn.gov.in/Home/routewiseinfo).
- Connection results use the same mode and either a direct path or one change at the same stop. Results are ordered by listed stop count. Check operating days and actual transfer times independently. If no path is found, the finder checks for direct alternatives near either endpoint within 500 m. Walking gaps are straight-line estimates. Nearby panels use 2 km for rail and 750 m for MTC. The older OpenStreetMap lookup remains available separately.
- The 194 editorial places remain distinct from the transport index. Twenty-five rail places and six bus places link both ways. The [rail gallery](IMAGERY.md#transport-photographs--30-december-2026) distinguishes station photographs from satellite and construction views. Each corridor has a separate cover. The bus directory groups directions by route number and omits photography from the route and stop listings, details and map. All rail stops have Tamil labels. Bus names use the source English where a Tamil label is unavailable. Access and local name review remain ongoing.
- Stop and service favourites stay on this device under `scape:transit-rail` and `scape:transit-bus`. They are separate from place backups. Curated places can be added to a day. For other stops, save the transport entry or share its link.

## Bus directory review · 30 December 2026

[MTC](https://mtcbus.tn.gov.in/Home/about) covers the metropolitan area. Its November 2026 summary reports 705 routes, 3,988 services and a fleet of 4,304. A route number can cover multiple destinations, directions and stop sequences. A vehicle can run multiple trips.

| Directory measure | Count | Display rule |
| --- | ---: | --- |
| MTC route selector | 705 | 696 exact matches with the timetable and nine without a local schedule |
| Timetable codes | 1,117 | Show 696 matched numbers by default. Use **Include extra timetable codes** or search a specific code for the other 421 |
| Ordered patterns | 3,922 | Preserve every sequence. Group the 3,881 distinct combinations of number, start name and end name, with expandable stop variants |
| Stop names | 3,146 | One heading per name, linked to the original 5,438 boarding codes |

Two pairs share both name and coordinates. Seemapuram uses `S01161` and `SM7978`. Perambur Don Bosco School uses `SM11502` and `SM7029`. Each code has its own services. Codes at the same coordinates stay separate for routing. Two directions on the same road may use different pins. Namesakes can be many kilometres apart. Check the code and map when choosing a boarding point.

The index was checked against all 49,953 GTFS trips and 1,475,118 calls. No two patterns for a given number have the same ordered boarding codes. Across the patterns there are 1,410 consecutive name repeats. The route page groups adjacent repeats, shows the straight-line distance between pins and keeps a link for every code. Results for a journey combine identical legs only when route numbers and ordered boarding codes within the requested segments match.

The [route review](../data/mtc-route-review.json) records exact matches by exclusion, nine MTC-only numbers and hashes of the reviewed sources. The selector and timetable have different purposes and dates. Absence from the selector cannot establish that a service has stopped. Do not strip suffixes or assume a matching number proves matching service days. The older OpenStreetMap finder groups matching names separately and contributes no records to these totals.

## Data and maintenance

Credit Reclaim Chennai, Chennai One, Southern Railway, Metropolitan Transport Corporation, CUMTA (Chennai Unified Metropolitan Transport Authority, Government Open Data Licence – India) and © OpenStreetMap contributors. The derived databases are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep [the download notice and schema](../public/routes/README.txt) and the links on the transport pages with distributions.

1. Obtain the matching `chennai-one-suburban-gtfs.zip` and `chennai-one-mtc-gtfs.zip` from [ChennaiGTFS data](https://github.com/reclaimchennai/ChennaiGTFS/tree/chennai-one-feeds-v2/data). The [converter](../scripts/data/transit.py) pins both SHA-256 values. Before changing a pin, review attribution, service calendars, stops, endpoint labels, timetable gaps, shapes and fare fields. Review corridor codes, Tamil labels and place links in [src/transit](../src/transit/).
2. Run `python3 scripts/data/transit.py /path/to/staging` with the ZIPs in that directory. Compare the outputs with the reviewed release and move the two approved files to `public/routes/`. Update snapshot dates, notices and test expectations for an intentional feed change.
3. Save the public [MTC route selector](https://mtcbus.tn.gov.in/Home/routewiseinfo) locally and run `node scripts/data/mtc-review.mjs /path/to/routewiseinfo.html YYYY-MM-DD` with the review date. Check changes to matched, additional and missing numbers against the source. The selector prompt uses value 1 and is excluded. Keep genuine number 1 searchable from the timetable.
4. Run `node scripts/manifest.mjs`, `npm run check` and `node tests/transit.mjs`. The browser tests use an isolated production server unless BASE is supplied. The service worker caches both indexes. The client decompresses a mode only when requested, batches long lists and builds station departure boards on demand.
