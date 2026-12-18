# Working notes for the LAF STNO Hub

Read this before changing the site. Several working sessions edit this repo, so the decisions below are the reference. When one of them changes, update this file in the same commit.

This repository is **public**: never write a password, a share link, a key or any lab data here. Everything readable lives encrypted in the `*.enc.json` files and the `.bin` files.

## Decisions in force (owner: Nhat-Tan Phan)

| Topic | Decision | Since |
|---|---|---|
| Editing | **The hub is editable.** Add / Edit buttons, the editor, the device status form and photo upload stay on. Do not make it read-only again unless Tan asks. | 2026-12-06 (a read-only switch on 2026-12-05 was reverted) |
| Access | Two levels. **Team** (admin): Firebase accounts, allowlist = nhat-tan.phan@cnrs-thales.fr, vincent.cros@cnrs-thales.fr, romain.lebrun@cnrs.fr (in `ADMINS` in index.html and in the Firestore rules). The data key is a random AES key kept in Firestore `hub/key`, readable only by the team. **Guest**: no login, Learn and Papers only (`learn.pub.json` is public; PDFs and figures stay encrypted). Self sign-up is OFF in Firebase Auth: accounts are created only by Tan in the Firebase console (Authentication › Users › Add user). To add a team member: add the email to `ADMINS`, to the Firestore rules, and create the account in the console. | 2026-12-07 |
| Data location | Raw data, slides and code stay on CNRS sDrive (`Tan_STNO_LAF`). The hub stores only an encrypted index of file names, dates and links. Never copy measurement files into this repo. | 2026-11 |
| sDrive layout | `01_Samples/<die>/<device>/` (with `_info/` per die), `02_Projects/` (EP, Floquet, Spin-diode, PRB), `03_Meetings`, `04_Papers`, `05_Code/<Project>/<script>/`. | 2026-12-01 |
| Rescan | Manual (no schedule). Run when Tan asks; GitHub secrets for the automatic workflow are not set. | 2026-12-01 |
| Tabs | No Timeline tab. The Code tab shows only when sDrive `05_Code` has at least 3 files; before that, code is listed under Files. | 2026-12-04 / 12-06 |
| Learn | One topic open at a time, rendered when opened; 3D scenes open on click, one at a time. Vortex numbers are illustrative until STVO S1 is measured. | 2026-12-04 |
| Papers (new) | Since the team key lives only in Firestore, papers added from a session are encrypted **in the browser** with the team key and stored in Firestore `phist`: `pdf_<id>_<k>` (≤ 600 kB plaintext per chunk) and `fig_<id>_<nn>`. `getPdf` / `figSrc` fall back to these when `pdf/<id>.bin` or `figs/<id>/<nn>.bin` is missing. First used for xu2020 and yang2023. | 2026-12-17 |
| Papers | PDFs and extracted figures are encrypted (`pdf/*.bin`, `figs/<pdf>/*.bin`). Reader has a Sections / Figures sidebar floating on the left, faint until hovered. | 2026-12-06 |
| Paper cards | Collapsed by default on every screen: tag, year, title, authors and the buttons. Journal, summary and key points open with "Summary ▾". | 2026-12-07 |
| Papers source | `learn.pub.json` in git is the reference for the reference list and `FIGS`. On 2026-12-07 a rebuild from an older Learn source dropped 11 papers/theses (Hamadeh, Lebrun, Talatchian, Létang theses; Locatelli ×2, Talatchian 2020, Wittrock 2020/2021, Jotta Garcia 2021, Romera 2025), the PDF links of Wittrock 2024 and Lebrun 2017, and the collapsed cards. Before rebuilding the Learn module, merge `refs`, `FIGS` and the paper-card code from the current `learn.pub.json` into the source. | 2026-12-07 |
| Speed | Learn formulas are rendered with KaTeX at build time (prerender step), long card lists use `content-visibility`, the PDF viewer is warmed up while the Library is open. Keep these when editing. | 2026-12-07 |
| STVO die map | Tristan's `STVO_array_Tristan_die_map_2.xlsx` is merged into the S1–S3 device entries of `devices.enc.json` (Ø SEM, centre–centre, edge gap, expected R at RA 30 Ω·µm², magnetic state, priority). SEM images are encrypted in `figs/stvo-sem/<device>.bin` and shown in the device panel as a layout reference shared by S1–S3 (I9 has no image). Re-merge if Tristan sends a new version; keep `st`/notes untouched. | 2026-12-09 |
| R(H) curves | Device panels show the R(H) curves measured on the lab PC: one encrypted Firestore doc per sample, `pdoc/rh_<sampleId>` (curves downsampled from the `*_RH_*.nc` files, with R_min, R_max, TMR, θ). Now built for every sample with R(H) data under `D:\Tan` (S1, S2, VB01 DM/EN, AZ96-13 DI/HI/HM, RFL655, RFL693, RFHR1111, INL VPW32/41/43, SMW EH08); old `EXPN_*.nc` files count as R(H) when a sibling PNG says `RH_curve`; device = folder name. Non-STVO docs carry `any:1` (no IP/OOP angle convention, latest run of any angle). The write needs a server timestamp field `t`. Rebuild and re-upload from the lab-PC files when new runs are added; nothing of it goes into git. | 2026-12-15 |
| Wafer atlas | `#wafer` (button on Samples): VB01-23 whole-wafer Veeco data (163 dies, 20 910 junctions: classes, TMR, θ₀, wedges), 3D wafer, die inspector, and R(H) loops + candidate lists (tier A = all six criteria, B = misses one) for the dies at LAF (EN, DM, IO, IN, FN). Data = one gzip JSON bundle (`kind: "wafer-atlas"`) encrypted in the browser with the team key: `pdoc/wf_vb0123` (meta) + `phist/wf_vb0123_<i>` (≤600 kB chunks). Updated with the page's **Update data** button; the bundle is built outside git from `features.csv` and the Veeco PNGs. Code in the second `<script>` of index.html. | 2026-12-18 |
| VB01-23 dies as samples | EN, DM, IO, IN, FN appear as die cards on Samples, like STVO S1–S3: site A–I × column 1–6 × J1–J4 map, device facts (TMR, R_min, R–H class, θ₀) and the Veeco R(H) in each device panel, a SPINTEC summary in the side panel, and the spin-diode candidate cards (tier A/B) under the map. All derived in the browser from the wafer bundle (`pdoc/wf_vb0123`); dies with an existing sample record (matched by name: VB01 + die code) keep their LAF statuses and R(H), the others are virtual samples (`vb0123-<die>`) whose map colours come from the Veeco class until measured. Code: end of the second `<script>` (wraps `render`, `vDie`, `devPanel`, `samplePanel`, `distVals`). | 2026-12-18 |
| Language | Site text in English (shared with Vincent and Romain). | — |
| Email | Never send email on Tan's behalf from any tool connected to this work. | — |

## Where things are

- `index.html`: the whole app (views, styles, editor, PDF reader, die maps, photo album).
- `data.enc.json`: projects, samples, meetings, talks, config (sDrive links). Also holds the key-derivation salt.
- `devices.enc.json` / `scan.enc.json`: device maps and the sDrive file index from the last rescan.
- `learn.enc.json`: the Learn and Papers module (topics, 3D scenes, references, figure index).
- `pdf/`, `figs/`, `photos/`: encrypted binaries (12-byte IV followed by AES-GCM ciphertext).
- `drive.html`: emergency backup-folder page with its own password.
- Live edits (Edit button, device status, photos added on the site) are stored in Firestore, encrypted with the same key.

## Conventions

- Plaintext sources stay outside git (the Learn module source and the encryption scripts live in the working folder of the session that builds them).
- Commit messages say what changed for the user, in one line.
- Test on desktop and on a phone-sized viewport before pushing: no horizontal scroll, no console errors.
