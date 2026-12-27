# Rail Tooltip

Komponen tooltip bersama tanpa dependensi tambahan untuk bilah ikon vertikal (*vertical icon rail*).

Demo: https://gi-ann.github.io/rail-tooltip/

## Isi Repositori

- `index.html` — Demo interaktif dan tab kode React (`RailTooltip.tsx`) dengan kontrol `openDelay`, `gracePeriod`, dan `duration`.
- `RailTooltip.tsx` — Komponen React + TypeScript siap pakai.
- `LICENSE` — Lisensi MIT.

## Props (`RailTooltip.tsx`)

| Prop | Tipe | Default | Keterangan |
| --- | --- | --- | --- |
| `items` | `RailAction[]` | — | Daftar item (`id`, `label`, `shortcut?`, `icon`) |
| `activeId` | `string` | — | ID item yang sedang aktif |
| `onSelect` | `(id: string) => void` | — | Callback saat item dipilih |
| `openDelay` | `number` | `280` | Jeda buka tooltip pertama kali (ms) |
| `gracePeriod` | `number` | `350` | Masa tenggang perpindahan instan antar item (ms) |
| `duration` | `number` | `220` | Durasi transisi posisi dan lebar tooltip (ms) |

## Lisensi

MIT
