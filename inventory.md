# Inventory

## 1. Hacker Fab spin coater: bill of materials (cheapest first)

Source: https://docs.hackerfab.org/home/fab-toolkit/spincoater (no update date shown; one of each item; no quantities given)

| # | Part | Cost (USD) | Supplier |
|---|------|-----------:|----------|
| 0 | Perfboard + hookup wire | n/a | anywhere |
| 1 | 10 kΩ resistors | 4.49 | Amazon B0B4JFPHTW |
| 2 | Raspberry Pi Pico | 5.00 | Adafruit /pico |
| 3 | Rocker switch (KCD1, 5-pack) | 6.39 | Amazon B07S1MV462 |
| 4 | I2C/SPI character LCD backpack | 9.95 | Adafruit 292 |
| 5 | 16×2 character LCD | 9.95 | Adafruit 181 |
| 6 | Mini DC-DC 3V3 buck converter | 9.99 | Amazon B0DJSXLSJV |
| 7 | Pushbuttons | 11.49 | Amazon B08SKJ6V7Z |
| 8 | Brushless DC outrunner motor | 12.95 | Amazon B08KRRWM7F |
| 9 | 12 V 5 A wall adapter, barrel jack | 12.99 | Amazon B01GEA8PQA |
| 10 | BLHeli_32 ESC with telemetry | 25.99 | Amazon B07D9V5FYS |
| | **Total** | **109.19** (page says ~$110) | |

Notes from the page: the motor is untested but should be suitable. The resistors may not be needed, because the Pico's internal pull-ups should work.

## 2. Equipment to build an NVIDIA GPU

The work has three stages. Each stage is done at a different company.

**A. Die fabrication (foundry, e.g. TSMC 4N/3N)**
- EUV and DUV immersion lithography scanners (ASML), plus coater/developer tracks
- Plasma etch, ALD, CVD and PVD deposition tools
- Ion implanters and anneal/RTP furnaces
- CMP polishers and wet-clean benches
- Metrology and inspection tools (CD-SEM, overlay, defect inspection; KLA)
- Wafer probers and testers (Advantest)
- Cleanroom with ultrapure water, specialty-gas and abatement systems

**B. Advanced packaging (CoWoS: chip-on-wafer-on-substrate)**
- Wafer thinning/grinding and dicing saws, or laser dicing
- TSV etch and fill tools for the silicon interposer
- Micro-bump plating, and thermocompression or hybrid bonders for the die, interposer and HBM
- Flip-chip bonder, underfill dispense and cure ovens
- X-ray/CSAM inspection and final test handlers with burn-in

**C. Board assembly (Foxconn, Wistron, or AIB partners)**
- Solder-paste stencil printer and solder paste inspection (SPI)
- Pick-and-place SMT lines
- Reflow ovens (nitrogen) and wave or selective solder for through-hole parts
- AOI, 3D X-ray (to inspect BGA joints), ICT and functional/burn-in test
- Thermal-interface dispensing, cooler mounting with torque-controlled drivers, and labeling

## 3. Source materials

| Use | Materials |
|-----|-----------|
| Wafer | quartz → polysilicon → 300 mm Si wafers |
| Lithography | photoresists, developers, pellicles, neon/argon/fluorine/krypton gases |
| Etch/deposition | NF₃, WF₆, SiH₄, NH₃, HF, H₂SO₄, H₂O₂, CMP slurries (silica, ceria) |
| Transistors/interconnect | copper, cobalt, tungsten, tantalum, titanium, hafnium (high-k), ruthenium |
| Package | Ajinomoto build-up film (ABF), BT resin, glass-fiber substrate, Si interposer, underfill epoxy |
| Memory | HBM3e/GDDR7 DRAM stacks (SK hynix, Samsung, Micron) |
| Solder/bumps | Sn-Ag-Cu, gold, nickel |
| PCB | FR-4 or high-Tg laminate (glass fiber + epoxy), copper foil |
| Passives/power | MLCCs (BaTiO₃ dielectric with Ni electrodes), tantalum capacitors, ferrite/metal-powder inductors, power MOSFETs (Si or GaN) |
| Thermal/mechanical | copper vapor chamber, aluminum fins, thermal paste or phase-change pads, steel/aluminum bracket, NdFeB fan magnets, plastics |
