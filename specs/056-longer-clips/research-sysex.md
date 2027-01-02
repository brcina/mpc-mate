# 056: Recherche zu verfälschten Bytes in langen SysEx (2027-01-02)

Nur Web und Kernel-Quelltext, nichts auf der MPC probiert. Frage: [T10 in decisions.md](decisions.md#t10-are-todays-writes-hit-too-device-2027-01-02).

## Ergebnis

**Wahrscheinliche Ursache: ein Wettlauf in ALSA `rawmidi` auf dem Rechner (Sender), nicht auf der MPC oder im Kabel.**
Die Reihenfolge im Code ist belegt. **Nachtrag:** [T11](decisions.md#t11-is-it-the-speed-or-the-ring-device-2027-01-02) hat sie gemessen: mit Häppchen ≤ 4096 Byte und
`DRAIN` 0 Fehler in 10 000, ungebremst 11 in 2500, jedes verfälschte Byte gleich dem an `p - 4096`. Offen: eine Nachricht, der genau 4096 Byte fehlten.

```mermaid
sequenceDiagram
    participant P as Tool (write)
    participant R as rawmidi-Ring, 4096 Byte
    participant U as snd-usb-audio
    P->>R: Platz als „gefüllt“ markieren (unter Lock)
    Note over P,R: Lock frei
    U->>R: liest diesen Platz (noch die alten Bytes)
    P->>R: copy_from_user (zu spät)
    U->>U: sendet alte Bytes an die MPC
```

## Belegt

- `snd_rawmidi_kernel_write1` schiebt `appl_ptr` vor und zieht `avail` ab, gibt **dann** den Lock frei und kopiert erst danach. So in
  [v7.0](https://raw.githubusercontent.com/torvalds/linux/v7.0/sound/core/rawmidi.c) und
  [master](https://raw.githubusercontent.com/torvalds/linux/master/sound/core/rawmidi.c) (heute selbst gelesen).
- Der Treiber liest alles bis `buffer_size - avail` (`__snd_rawmidi_transmit_peek`, ebenda), also auch markierte, noch nicht kopierte Bytes.
- Der Ring ist standardmäßig eine Seite groß (`PAGE_SIZE`, 4096; ebenda).
- Die Reihenfolge stammt offenbar aus dem Fix
  [„Fix race at copying & updating the position“](https://lkml.iu.edu/hypermail/linux/kernel/1603.0/06362.html) (2016).
- Ein Kernel-Fork beschreibt genau diesen Fehler und behebt ihn (erst kopieren, dann markieren):
  [PR 192](https://github.com/labestiaroot/newkernel/pull/192), Dezember 2026. Dort mit DIN-MIDI in QEMU: 4 von 18 000 kurzen Nachrichten falsch,
  mit Fix 0; der Treiber „sent whatever was there before“. **Einschränkung:** privater Fork, Commit mit KI-Beteiligung, nicht auf echter Hardware, USB nicht
  geprüft. In Mainline laut PR (Stand 2026-12-24) nicht behoben.
- `src/midi.ts` schreibt mit `O_NONBLOCK` in einer Schleife, also genau während der Treiber sendet.

## Vermutet (Schluss von mir)

Der Mechanismus passt zu allem in T10:

| T10                            | Erklärung                                                                                    |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| nie vor Byte 5000              | Die ersten 4096 Byte gehen in den leeren Ring, der Treiber startet erst nach dem Kopieren.   |
| gehäuft modulo 4096            | Danach wird der Ring in festem Takt nachgefüllt; das alte Byte ist das von 4096 Byte vorher. |
| 1 bis 2 Byte, Länge gleich     | Der Treiber holt in dem Moment wenige Byte, die noch nicht kopiert sind.                     |
| 3,9 KB: 0 Fehler in 20 000     | Die Nachricht passt ganz in den Ring, kein Nachfüllen während des Sendens.                   |
| Pausen zwischen Teilen nutzlos | Der Wettlauf passiert **innerhalb** einer Nachricht.                                         |

Damit wäre auch `amidi -s` betroffen (derselbe Kernel-Pfad).

## Gegenmittel

1. **Häppchen ≤ 4096 Byte, und das nächste erst schreiben, wenn der Ring leer ist.** Dann liest der Treiber nie, während kopiert wird (aus dem Code
   abgeleitet). Entscheidend ist „leer“, nicht die Pausenlänge.
   - T11 ([t11.py](tools/probe/t11.py)) wartet dafür mit dem ioctl `DRAIN`. Node hat kein ioctl.
   - Ohne ioctl: `/proc/asound/card<n>/midi<m>` zeigt für den offenen Ausgang `Buffer size` und `Avail` (im Quelltext gesehen, nicht ausprobiert).
     Eine feste Pause von einigen ms ginge auch, garantiert aber nichts.
   - Kleinere Nachrichten (je ≤ 4 KB, mit Warten auf Antwort) erfüllen die Bedingung von selbst; so lief T10 `small`.
2. **Ring größer als die Nachricht** (`SNDRV_RAWMIDI_IOCTL_PARAMS`): braucht ebenfalls ioctl.
3. **Kernel-Fix:** nicht in unserer Hand, Nutzer des Tools haben ihren eigenen Kernel.
4. **Prüfsumme (D36) bleibt.** Sie schützt auch, falls die Vermutung falsch ist.

## So lässt es sich prüfen

- T11: `free` gegen `4096:0` (nur `DRAIN`, keine Pause). Fehler nur bei `free` stützt die Ursache. Häppchen **über** 4096 mit `DRAIN` müssten weiter Fehler
  haben (ab dem zweiten Füllen innerhalb des Häppchens).
- Schärfer: Bei einem verfälschten Byte an Stelle `p` muss der empfangene Wert gleich dem gesendeten Byte an `p - 4096` sein (Zählung ab Anfang der
  SysEx-Nachricht). Dafür muss der Versuch den **empfangenen** Wert festhalten. Trifft das nicht zu, ist die Erklärung falsch.

## Sonst gefunden: nichts Passendes

- **Akai MPC / MPC 3 / Live III:** kein Bericht über verfälschte SysEx über USB. Nur: der Weg von SysEx ins Lua-Skript stolpert über manche Bytes
  ([open-mpc PR 12](https://github.com/open-mpc/mpc-controllers/pull/12)), ein anderes Thema. Die Live III nutzt als Gadget `f_midi`, Kernel 6.18
  ([live-os Issue 5](https://github.com/simonflore/live-os/issues/5), ein einzelner Nutzerbericht).
- **`f_midi` / USB-Gadget (Empfänger):** kein Bericht über ersetzte Bytes. Nur ein Use-after-free
  ([CVE-2026-64584](https://notcve.org/cve/CVE-2026-64584)), ein anderes Problem.
- **Andere Geräte unter Linux:** abgeschnittene oder verlorene lange SysEx, Abhilfe 128 bis 256 Byte mit 30 bis 60 ms Pause, unbestätigt
  ([Dexed Issue 157](https://github.com/asb2m10/dexed/issues/157)); `amidi --sysex-interval` bei Firmware-Updates
  ([Elektronauts](https://www.elektronauts.com/t/fw-upgrade-from-linux/538)), wirkt nur **zwischen** Nachrichten. Fehler im USB-Chip
  [CH345](https://lists.ubuntu.com/archives/kernel-team/2015-December/067029.html): Empfangsrichtung, bei uns nicht im Spiel.
- Foren (Gearspace, Reddit) und die ALSA-Mailinglisten: kein Treffer zu unserem Muster. Die Suche war eine Websuche, keine vollständige Durchsicht der
  Archive und Bugtracker.

Nicht geprüft: ob der Ubuntu-Kernel 7.0.0-44 an dieser Stelle von v7.0 abweicht.
