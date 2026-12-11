// ENGINE chars/cast_history: protagonist outfit per Short, oldest first (outfits.ts reads it; the CAST gate compares against it).
// When a Short ships, append its cast.ts OUTFIT_ID here. Legacy 02-05 used hand-made looks (ids "legacy_*").
// Short #13+ also records noodleTop (cast.ts NOODLE_TOP) and support (cast.ts SUPPORT_COLOURS).
export const CAST_HISTORY: {order: {video: string; outfit: string; noodleTop?: string; support?: string[]}[]} = {order: [
  {video: '02_pudding_guy', outfit: 'legacy_baker'},
  {video: '03_dollar_coin', outfit: 'legacy_banker'},
  {video: '04_atm_glitch', outfit: 'legacy_04'},
  {video: '05_fake_suburb', outfit: 'legacy_engineer1940'},
  {video: '06_infinite_ticket', outfit: 'teal_blazer'},
]};
