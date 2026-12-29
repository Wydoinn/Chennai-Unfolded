# Chennai suburban rail, MRTS and MTC

Open **Discover → Rail** or **Discover → Bus**. Select a corridor, train number, station, bus route or stop. Choose **Find a connection** for a pair of stops. A stop page preselects the origin. For duplicate names, choose the stop with its code. The map opens the selected direction. The Rail tab also offers a combined overview.

| Example | Local path |
| --- | --- |
| Chennai Central suburban station | `?view=atlas&section=rail&stop=MAS` |
| Train with recorded call times | `?view=atlas&section=rail&line=40001_T1` |
| Beach to Tambaram | `?view=atlas&section=rail&from=MSB&to=TBM` |
| Suburban network | `?view=map&layer=rail` |
| MRTS stop sequence | `?view=map&layer=rail&line=mrts` |
| CMBT | `?view=atlas&section=bus&stop=S00473` |
| 21G directions and shorter runs | `?view=atlas&section=bus&q=21G` |
| Island Ground to Kilambakkam | `?view=map&layer=bus&line=21G-335d6901d` |

## Coverage and interpretation

- The [Reclaim Chennai feed notes](https://github.com/reclaimchennai/ChennaiGTFS/tree/chennai-one-feeds-v2/data/chennai-one) describe the upstream snapshots, calendar reconciliation and limitations. Local review date was 29 December 2026. Recheck the operators before travelling. There is no live vehicle position, cancellation or delay feed.
- **Rail** covers 105 suburban and MRTS stations with eight editorial corridor diagrams. The 17 October 2026 Chennai One snapshot plus CUMTA contains 756 services under 753 numbers. Sunday-only services use older CUMTA timings. Unconfirmed operating days are marked for checking. The [Southern Railway notice](https://sr.indianrailways.gov.in/sr-view/HQ/Head%20Quarter/1773409244655-No.PUB-MAS-2026-03-11.pdf#page=3) informs the MRTS extension and PZV code. Check [Southern Railway](https://sr.indianrailways.gov.in/offerings/schemes-and-services/preview/757) for updates. Intercity and reserved services are outside this directory.
- Rail maps connect reported points with straight segments. Corridor diagrams show connectivity. Only an ordered pair of recorded calls qualifies a train for the station-pair list. A headsign can extend past the last recorded call. For example, 40001_T1 is labelled MSB–TBM and the final time supplied is for TBMS. Station departure boards exclude the last observed call. Times use IST, with (+1) for the next calendar day. Available adult single fares cover 3,906 ordered pairs, including 1,041 with only second class. Entrance points are available for 104 stations. Entrance data alone cannot establish step-free access.
- **Bus** uses the 27 December 2026 MTC snapshot with 5,438 boarding points and 49,953 trips grouped into 3,922 ordered sequences under 1,117 route numbers. Stops on opposite sides of a road retain their separate codes. Daily and Monday–Saturday departures are unique times at the origin. No intermediate ETA or bus fare is inferred. A route can have several directions, express patterns and short runs. The first geometry for each pattern is simplified for display. Some services report very few stops. Check [MTC timings](https://mtcbus.tn.gov.in/Home/bustimingsearch) and [route information](https://mtcbus.tn.gov.in/Home/routewiseinfo).
- Connection results use the same mode and either a direct path or one change at the same stop. Results are ordered by listed stop count. Check operating days and actual transfer times independently. If no path is found, the finder checks for direct alternatives near either endpoint within 500 m. Walking gaps are straight-line estimates. Nearby panels use 2 km for rail and 750 m for MTC. The older OpenStreetMap lookup remains available separately.
- The 194 editorial places remain distinct from the transport index. Twenty-five rail places and six bus places link both ways. The station and terminus galleries use the existing [licensed images](IMAGERY.md). Other stop pages identify the location of the network photograph. All rail stops have Tamil labels. Bus names use the source English where a Tamil label is unavailable. Access and local name review remain ongoing.
- Stop and service favourites stay on this device under `scape:transit-rail` and `scape:transit-bus`. They are separate from place backups. Curated places can be added to a day. For other stops, save the transport entry or share its link.

## Data and maintenance

Credit Reclaim Chennai, Chennai One, Southern Railway, Metropolitan Transport Corporation, CUMTA (Chennai Unified Metropolitan Transport Authority, Government Open Data Licence – India) and © OpenStreetMap contributors. The derived databases are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep [the download notice and schema](../public/routes/README.txt) and the links on the transport pages with distributions.

1. Obtain the matching `chennai-one-suburban-gtfs.zip` and `chennai-one-mtc-gtfs.zip` from [ChennaiGTFS data](https://github.com/reclaimchennai/ChennaiGTFS/tree/chennai-one-feeds-v2/data). The [converter](../scripts/data/transit.py) pins both SHA-256 values. Before changing a pin, review attribution, service calendars, stops, endpoint labels, timetable gaps, shapes and fare fields. Review corridor codes, Tamil labels and place links in [src/transit](../src/transit/).
2. Run `python3 scripts/data/transit.py /path/to/staging` with the ZIPs in that directory. Compare the outputs with the reviewed release and move the two approved files to `public/routes/`. Update snapshot dates, notices and test expectations for an intentional feed change.
3. Run `node scripts/manifest.mjs`, `npm run check` and `node tests/transit.mjs`. The browser tests use an isolated production server unless BASE is supplied. The service worker caches both indexes. The client decompresses a mode only when requested, batches long lists and builds station departure boards on demand.
